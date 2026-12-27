// Captures a PayPal order and inserts paid participants/tickets server-side.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const PAYPAL_BASE = (Deno.env.get('PAYPAL_ENV') || 'sandbox').toLowerCase() === 'live'
  ? 'https://api-m.paypal.com'
  : 'https://api-m.sandbox.paypal.com';

async function getAccessToken() {
  const id = Deno.env.get('PAYPAL_CLIENT_ID')!;
  const secret = Deno.env.get('PAYPAL_SECRET')!;
  const auth = btoa(`${id}:${secret}`);
  const res = await fetch(`${PAYPAL_BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  const j = await res.json();
  return j.access_token as string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }
    const supabaseUser = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: claims } = await supabaseUser.auth.getClaims(authHeader.replace('Bearer ', ''));
    const userId = claims?.claims?.sub;
    if (!userId) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });

    const { order_id, raffle_id, ticket_numbers } = await req.json();
    if (!order_id || typeof order_id !== 'string' || !raffle_id || !Array.isArray(ticket_numbers) || ticket_numbers.length === 0) {
      return new Response(JSON.stringify({ error: 'Invalid input' }), { status: 400, headers: corsHeaders });
    }
    // Reject duplicated ticket numbers and non-integer values up front
    const tickets: number[] = [...new Set(ticket_numbers.map((n: unknown) => Number(n)))];
    if (tickets.length !== ticket_numbers.length || tickets.some((n) => !Number.isInteger(n) || n < 1) || tickets.length > 500) {
      return new Response(JSON.stringify({ error: 'Invalid ticket numbers' }), { status: 400, headers: corsHeaders });
    }

    const token = await getAccessToken();
    
    // Get order details to verify amount before capturing
    const orderRes = await fetch(`${PAYPAL_BASE}/v2/checkout/orders/${order_id}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
    const order = await orderRes.json();
    
    // Service-role client to insert participants regardless of RLS edge-cases
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // Get raffle details including ticket price
    const { data: raffle } = await admin
      .from('raffles')
      .select('id,business_user_id,title,currency,sold_tickets,ticket_price,status,end_date,total_tickets,max_tickets_per_user,raffle_type')
      .eq('id', raffle_id)
      .single();
    if (!raffle) {
      return new Response(JSON.stringify({ error: 'Raffle not found' }), { status: 404, headers: corsHeaders });
    }

    // Validate everything that could make the ticket insert fail BEFORE taking the money.
    if (raffle.status !== 'active' || (raffle.end_date && new Date(raffle.end_date).getTime() <= Date.now())) {
      return new Response(JSON.stringify({ error: 'Raffle is not open for sales' }), { status: 409, headers: corsHeaders });
    }
    if (!(Number(raffle.ticket_price) > 0) || raffle.raffle_type === 'points') {
      return new Response(JSON.stringify({ error: 'Raffle is not sold for money' }), { status: 400, headers: corsHeaders });
    }
    if (tickets.some((n) => n > Number(raffle.total_tickets || 0))) {
      return new Response(JSON.stringify({ error: 'Invalid ticket numbers' }), { status: 400, headers: corsHeaders });
    }
    const { data: taken } = await admin
      .from('participants')
      .select('ticket_number')
      .eq('raffle_id', raffle_id)
      .in('ticket_number', tickets);
    if (taken && taken.length > 0) {
      return new Response(JSON.stringify({ error: 'Tickets already taken', tickets: taken.map((t) => t.ticket_number) }), { status: 409, headers: corsHeaders });
    }
    if (raffle.max_tickets_per_user) {
      const { count: owned } = await admin
        .from('participants')
        .select('id', { count: 'exact', head: true })
        .eq('raffle_id', raffle_id)
        .eq('user_id', userId);
      if ((owned ?? 0) + tickets.length > Number(raffle.max_tickets_per_user)) {
        return new Response(JSON.stringify({ error: 'Ticket limit per user exceeded' }), { status: 409, headers: corsHeaders });
      }
    }
    const currency = (raffle?.currency || 'USD').toUpperCase();
    
    // Verify the amount paid matches the number of tickets
    // Replay protection: an order id can only ever be captured into tickets once
    const { count: alreadyUsed } = await admin
      .from('participants')
      .select('id', { count: 'exact', head: true })
      .eq('paypal_order_id', order_id);
    if ((alreadyUsed ?? 0) > 0) {
      return new Response(JSON.stringify({ error: 'Order already processed' }), { status: 409, headers: corsHeaders });
    }

    // The order must have been created by this user for this exact raffle.
    const purchaseUnits = order?.purchase_units;
    if (
      !orderRes.ok ||
      !Array.isArray(purchaseUnits) ||
      purchaseUnits.length !== 1 ||
      purchaseUnits[0].reference_id !== raffle_id ||
      purchaseUnits[0].custom_id !== userId
    ) {
      return new Response(JSON.stringify({ error: 'Order does not belong to this purchase' }), { status: 403, headers: corsHeaders });
    }

    // Server-authoritative: the amount PayPal approved must cover exactly this many tickets
    const expectedAmount = (Number(raffle.ticket_price) || 0) * tickets.length;
    const paidAmount = parseFloat(order?.purchase_units?.[0]?.amount?.value || '0');
    const paidCurrency = order?.purchase_units?.[0]?.amount?.currency_code?.toUpperCase() || 'USD';
    
    if (paidCurrency !== currency || Math.abs(paidAmount - expectedAmount) > 0.01) {
      return new Response(JSON.stringify({ error: 'Payment amount mismatch' }), { status: 400, headers: corsHeaders });
    }

    // Now capture the order
    const capRes = await fetch(`${PAYPAL_BASE}/v2/checkout/orders/${order_id}/capture`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
    const cap = await capRes.json();
    if (cap.status !== 'COMPLETED') {
      return new Response(JSON.stringify({ error: 'Capture failed', detail: cap }), { status: 400, headers: corsHeaders });
    }
    const captureId = cap?.purchase_units?.[0]?.payments?.captures?.[0]?.id ?? null;

    const rows = tickets.map((n: number) => ({
      raffle_id,
      user_id: userId,
      ticket_number: n,
      status: 'active',
      payment_status: 'paid',
      payment_method: 'paypal',
      currency,
      paypal_order_id: order_id,
      paypal_capture_id: captureId,
    }));

    const { error: insErr } = await admin.from('participants').insert(rows);
    // An error response does not prove the insert rolled back (e.g. a lost
    // response), so only refund after confirming no ticket of this order exists.
    let stored = 0;
    if (insErr) {
      const { count, error: checkErr } = await admin
        .from('participants')
        .select('id', { count: 'exact', head: true })
        .eq('raffle_id', raffle_id)
        .eq('paypal_order_id', order_id);
      if (checkErr) {
        console.error('Ticket insert outcome unknown; manual review needed', order_id, captureId, insErr.message, checkErr.message);
        return new Response(
          JSON.stringify({ error: 'Payment captured but ticket status is unknown. Contact support.', order_id }),
          { status: 500, headers: corsHeaders },
        );
      }
      stored = count ?? 0;
      if (stored > 0 && stored !== rows.length) {
        console.error('Partial ticket insert; manual review needed', order_id, captureId, stored, rows.length);
        return new Response(
          JSON.stringify({ error: 'Payment captured but tickets were partially saved. Contact support.', order_id }),
          { status: 500, headers: corsHeaders },
        );
      }
    }
    if (insErr && stored === 0) {
      // A concurrent buyer took one of the numbers between validation and capture
      // (UNIQUE raffle_id+ticket_number). Never keep money without tickets.
      let refunded = false;
      if (captureId) {
        const refundRes = await fetch(`${PAYPAL_BASE}/v2/payments/captures/${captureId}/refund`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: '{}',
        });
        refunded = refundRes.ok;
        if (!refunded) console.error('PayPal refund failed', captureId, await refundRes.text());
      }
      return new Response(
        JSON.stringify({ error: 'Tickets unavailable', refunded, detail: insErr.message }),
        { status: 409, headers: corsHeaders },
      );
    }

    const { count: soldNow } = await admin
      .from('participants')
      .select('id', { count: 'exact', head: true })
      .eq('raffle_id', raffle_id);
    await admin.from('raffles').update({ sold_tickets: soldNow ?? (raffle.sold_tickets ?? 0) + rows.length }).eq('id', raffle_id);

    // ═══ ECOSSISTEMA v14 — ganho do criador com comissão da plataforma ═══
    // gross = valor pago; fee = % configurada em platform_settings.commissions.raffle (default 5%)
    try {
      const gross = Number(raffle.ticket_price || 0) * rows.length;
      if (gross > 0 && raffle.business_user_id) {
        const { data: cfg } = await admin.from('platform_settings').select('value').eq('key', 'commissions').maybeSingle();
        const pct = Number(cfg?.value?.raffle ?? 5);
        const fee = Math.round(gross * (pct / 100) * 100) / 100;
        const net = Math.round((gross - fee) * 100) / 100;
        await admin.from('creator_earnings').insert({
          user_id: raffle.business_user_id,
          source_type: 'raffle',
          source_id: raffle.id,
          title: raffle.title ?? 'Sorteio',
          gross_amount: gross,
          platform_fee: fee,
          net_amount: net,
          currency: 'MZN',
          commission_percent: pct,
          status: 'available',
        });
      }
    } catch (e) {
      console.error('creator_earnings insert failed (non-fatal):', e);
    }

    // === Referral first-purchase bonus campaign ===
    // If this is the buyer's first ever paid participant AND they were referred,
    // award the referrer extra Luck Points (one-time per referred user).
    try {
      const FIRST_PURCHASE_BONUS = 100;
      const { count: priorPaid } = await admin
        .from('participants')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('payment_status', 'paid')
        .neq('paypal_capture_id', captureId);

      if ((priorPaid ?? 0) === 0) {
        const { data: ref } = await admin
          .from('referrals')
          .select('id, referrer_id, first_purchase_bonus_at')
          .eq('referred_id', userId)
          .maybeSingle();

        if (ref && !ref.first_purchase_bonus_at) {
          await admin.from('luck_points').insert({
            user_id: ref.referrer_id,
            points: FIRST_PURCHASE_BONUS,
            action: 'referral_first_purchase',
            description: 'Bonus: a friend you referred made their first PayPal purchase 🎉',
          });
          await admin.from('referrals').update({
            first_purchase_bonus_at: new Date().toISOString(),
            first_purchase_bonus_points: FIRST_PURCHASE_BONUS,
          }).eq('id', ref.id);
          await admin.from('notifications').insert({
            user_id: ref.referrer_id,
            type: 'success',
            title: `+${FIRST_PURCHASE_BONUS} Luck Points unlocked! 🎁`,
            message: 'A friend you referred just made their first PayPal purchase. Keep inviting to stack more bonuses!',
            metadata: { campaign: 'referral_first_purchase', points: FIRST_PURCHASE_BONUS },
          });
        }
      }
    } catch (bonusErr) {
      // Non-fatal: bonus failure must never break checkout
      console.error('Referral bonus error:', bonusErr);
    }

    return new Response(JSON.stringify({ ok: true, capture_id: captureId, count: rows.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: corsHeaders });
  }
});

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({} as any));
    const refCode = String(body?.refCode || "").trim();
    const liveCode = String(body?.liveCode || "").trim();
    const scheduledLiveId = (body?.scheduledLiveId ? String(body.scheduledLiveId).trim() : null) || null;
    const userAgent = req.headers.get("user-agent") || "";
    const referrer = String(body?.referrer || "");

    if (!refCode || refCode.length > 64) {
      return new Response(JSON.stringify({ error: "invalid refCode" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supa = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Resolve ambassador
    const { data: amb, error: ambErr } = await supa
      .from("live_ambassadors")
      .select("id, business_user_id, user_id, total_visits")
      .eq("ref_code", refCode)
      .eq("is_active", true)
      .maybeSingle();
    if (ambErr) throw ambErr;
    if (!amb) {
      return new Response(JSON.stringify({ error: "ambassador not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build visitor hash. For scheduled lives we deliberately drop the day
    // so the same device cannot be counted again across days within the same event.
    // For ad-hoc links we keep the day to allow legitimate re-engagement counting.
    const ip =
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "0.0.0.0";
    const scope = scheduledLiveId
      ? `sl:${scheduledLiveId}`
      : `day:${new Date().toISOString().slice(0, 10)}`;
    // Only infrastructure-derived identity is countable: caller visitor IDs and
    // user agents cannot be rotated to manufacture additional visits.
    const visitorHash = await sha256(`${ip}|${scope}`);

    // Anti self-referral at tracking time is best-effort; the strong check
    // happens at confirm_live_attendance via auth.uid(). Here we only block
    // the obvious case where the request is authenticated as the ambassador.
    const authHeader = req.headers.get("authorization") || "";
    let isSelf = false;
    if (authHeader.startsWith("Bearer ")) {
      const { data: u } = await supa.auth.getUser(authHeader.slice(7));
      if (u?.user?.id && u.user.id === amb.user_id) isSelf = true;
    }

    const { data: result, error: visitError } = await supa.rpc("record_ambassador_visit", {
      p_ref_code: refCode,
      p_live_code: liveCode,
      p_scheduled_live_id: scheduledLiveId,
      p_visitor_hash: visitorHash,
      p_user_agent: userAgent,
      p_referrer: referrer,
      p_is_self: isSelf,
    });
    if (visitError) throw visitError;

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("track-ambassador-visit error", e);
    return new Response(JSON.stringify({ error: String((e as Error).message || e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

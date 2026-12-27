import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function randomSeedHex(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacSha256Hex(key: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Verify JWT and check if user is admin or superadmin
async function isAuthorized(req: Request): Promise<boolean> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return false;
  }

  const token = authHeader.slice(7);
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (serviceKey && token === serviceKey) {
    return true;
  }
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  
  // Verify token
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
  
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) {
    return false;
  }
  
  // Check if user is superadmin or admin using is_superadmin function
  const adminSupabase = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: isSuperAdmin, error: funcError } = await adminSupabase.rpc("is_superadmin", { _user_id: user.id });
  
  if (funcError) {
    return false;
  }
  
  // Also check if user is an admin
  const { data: isAdmin } = await adminSupabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
  
  return Boolean(isSuperAdmin || isAdmin);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    // Check authorization first
    const authorized = await isAuthorized(req);
    if (!authorized) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // 1. Find raffles where auto_draw_scheduled_at has passed and status is still active
    const now = new Date().toISOString();
    const { data: raffles, error: fetchErr } = await supabase
      .from("raffles")
      .select("id, title, max_winners")
      .eq("status", "active")
      .eq("draw_mode", "auto_sold_out")
      .not("auto_draw_scheduled_at", "is", null)
      .lte("auto_draw_scheduled_at", now);

    if (fetchErr) throw fetchErr;
    if (!raffles || raffles.length === 0) {
      return new Response(JSON.stringify({ message: "No raffles to draw", count: 0 }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const results = [];
    for (const raffle of raffles) {
      // Bilhetes já vencedores entram no conjunto para que retomar um sorteio interrompido depois da
      // coroa reproduza exatamente o mesmo apuramento.
      const { data: participants } = await supabase
        .from("participants")
        .select("id, ticket_number, user_id, status")
        .eq("raffle_id", raffle.id)
        .in("status", ["active", "winner"])
        .in("payment_status", ["paid", "completed", "approved"])
        .order("ticket_number", { ascending: true });

      if (!participants || participants.length === 0) {
        results.push({ raffle_id: raffle.id, status: "no_participants" });
        continue;
      }

      // REA provably-fair: commit do seed → apuramento HMAC-SHA256 server-side.
      // O sufixo ":auto" marca o compromisso como automático: só o auto-draw o termina (o sorteio ao
      // vivo apura um único vencedor com outra fórmula e recusa revelá-lo). Um compromisso de outro
      // sorteio (ao vivo) bloqueia o automático; um compromisso automático interrompido é retomado.
      const clientSeed = `bateu:${raffle.id}:auto`;
      const { data: existingCommit, error: existingErr } = await supabase
        .from("raffle_draw_commits")
        .select("id, server_seed_hash, client_seed, nonce, status")
        .eq("raffle_id", raffle.id)
        .order("nonce", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (existingErr || (existingCommit && (existingCommit.client_seed !== clientSeed || existingCommit.status !== "committed"))) {
        results.push({ raffle_id: raffle.id, status: "draw_in_progress", error: existingErr?.message });
        continue;
      }

      let commit = existingCommit;
      let serverSeed: string;
      if (commit) {
        const { data: seedRow } = await supabase
          .from("raffle_draw_seeds")
          .select("server_seed")
          .eq("commit_hash", commit.server_seed_hash)
          .maybeSingle();
        if (!seedRow?.server_seed || (await sha256Hex(seedRow.server_seed)) !== commit.server_seed_hash) {
          results.push({ raffle_id: raffle.id, status: "seed_missing" });
          continue;
        }
        serverSeed = seedRow.server_seed;
      } else {
        serverSeed = randomSeedHex();
        const serverSeedHash = await sha256Hex(serverSeed);
        const { error: seedErr } = await supabase.from("raffle_draw_seeds").insert({ commit_hash: serverSeedHash, server_seed: serverSeed });
        if (seedErr) { results.push({ raffle_id: raffle.id, status: "commit_failed", error: seedErr.message }); continue; }
        const { data: inserted, error: commitErr } = await supabase
          .from("raffle_draw_commits")
          .insert({ raffle_id: raffle.id, server_seed_hash: serverSeedHash, client_seed: clientSeed, nonce: 0, status: "committed" })
          .select("id, server_seed_hash, client_seed, nonce, status")
          .single();
        if (commitErr) { results.push({ raffle_id: raffle.id, status: "commit_failed", error: commitErr.message }); continue; }
        commit = inserted;
      }
      const nonce = commit.nonce;

      const numWinners = Math.min(raffle.max_winners || 1, participants.length);
      const pool = [...participants];
      const winners = [];

      for (let i = 0; i < numWinners; i++) {
        const hmac = await hmacSha256Hex(serverSeed, `${clientSeed}:${nonce}:${i}`);
        const value = BigInt("0x" + hmac.slice(0, 13));
        const idx = Number(value % BigInt(pool.length));
        winners.push({ participant: pool.splice(idx, 1)[0], draw_index: idx, nonce: i });
      }

      const crowned = participants.filter((p) => p.status === "winner").map((p) => p.id).sort();
      const drawn = winners.map((w) => w.participant.id).sort();
      if (crowned.length === 0) {
        // Coroa todos numa só instrução: ou ficam todos vencedores ou nenhum. A base de dados recusa
        // vencedores acima de max_winners e bilhetes já vencedores (por exemplo, uma corrida
        // concorrente que coroou primeiro), e sem coroa não há resultado nem pontos.
        const { error: crownErr } = await supabase
          .from("participants")
          .update({ status: "winner" })
          .in("id", drawn);
        if (crownErr) {
          results.push({ raffle_id: raffle.id, status: "crown_failed", error: crownErr.message });
          continue;
        }
      } else if (crowned.join(",") !== drawn.join(",")) {
        results.push({ raffle_id: raffle.id, status: "winners_mismatch" });
        continue;
      }

      const { data: savedResults } = await supabase
        .from("raffle_draw_results")
        .select("winner_participant_id")
        .eq("commit_id", commit.id);
      const saved = new Set((savedResults ?? []).map((r: { winner_participant_id: string }) => r.winner_participant_id));
      const { data: paidPoints } = await supabase
        .from("luck_points")
        .select("user_id")
        .eq("raffle_id", raffle.id)
        .eq("action", "bonus");
      // Um bónus por bilhete vencedor; os já pagos numa corrida interrompida não se repetem.
      const paid = new Map<string, number>();
      for (const p of (paidPoints ?? []) as { user_id: string }[]) paid.set(p.user_id, (paid.get(p.user_id) ?? 0) + 1);
      for (const w of winners) {
        if (!saved.has(w.participant.id)) {
          await supabase.from("raffle_draw_results").insert({
            commit_id: commit.id,
            raffle_id: raffle.id,
            server_seed: serverSeed,
            winner_participant_id: w.participant.id,
            winner_ticket: w.participant.ticket_number,
            winner_user_id: w.participant.user_id,
            participants_count: participants.length,
            draw_index: w.draw_index,
            formula: `index = BigInt("0x" + HMAC-SHA256(server_seed, "${clientSeed}:${nonce}:${w.nonce}").slice(0, 13)) mod ${participants.length}`,
          });
        }
        const alreadyPaid = paid.get(w.participant.user_id) ?? 0;
        if (alreadyPaid > 0) {
          paid.set(w.participant.user_id, alreadyPaid - 1);
        } else {
          await supabase.from("luck_points").insert({
            user_id: w.participant.user_id,
            points: 500,
            action: "bonus",
            description: `Vencedor do sorteio automático (provably fair): ${raffle.title}`,
            raffle_id: raffle.id,
          });
        }
      }
      await supabase.from("raffle_draw_commits").update({ status: "revealed", revealed_at: new Date().toISOString() }).eq("id", commit.id);

      await supabase.from("raffles").update({ status: "completed" }).eq("id", raffle.id);
      results.push({ raffle_id: raffle.id, winners: winners.map(w => w.participant.ticket_number), status: existingCommit ? "resumed" : "drawn", method: "hmac_sha256_commit_reveal" });
    }

    return new Response(JSON.stringify({ results }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});

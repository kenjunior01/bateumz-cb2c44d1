import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DAILY_SPIN_LIMIT = Math.max(1, Number(Deno.env.get("SPIN_WHEEL_DAILY_LIMIT") ?? "3") || 3);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

function secureRandom(): number {
  const buf = new Uint32Array(2);
  crypto.getRandomValues(buf);
  // 53 random bits → uniform float in [0, 1)
  return ((buf[0] >>> 5) * 67108864 + (buf[1] >>> 6)) / 9007199254740992;
}

async function getUserIdFromRequest(req: Request): Promise<string | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.slice(7);
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return null;
  return user.id;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const userId = await getUserIdFromRequest(req);
    if (!userId) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { wheel_id, region_id } = await req.json().catch(() => ({}));

    if (!isUuid(wheel_id) || !isUuid(region_id)) {
      return new Response(JSON.stringify({ error: "wheel_id and region_id are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: game, error: gameError } = await supabase
      .from("spin_wheel_games")
      .select("id, spin_cost, is_active")
      .eq("id", wheel_id)
      .eq("is_published", true)
      .single();

    if (gameError || !game || game.is_active === false) {
      return new Response(JSON.stringify({ error: "Game not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const { count: spinsToday } = await supabase
      .from("spin_wheel_sessions")
      .select("id", { count: "exact", head: true })
      .eq("wheel_id", wheel_id)
      .eq("user_id", userId)
      .gte("created_at", startOfDay.toISOString());
    if ((spinsToday ?? 0) >= DAILY_SPIN_LIMIT) {
      return new Response(JSON.stringify({ error: "Daily spin limit reached" }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: segments, error: segmentsError } = await supabase
      .from("spin_wheel_segments")
      .select("*")
      .eq("wheel_id", wheel_id)
      .order("segment_number");

    if (segmentsError || !segments || segments.length === 0) {
      throw new Error("Segments not found or error fetching segments: " + segmentsError?.message);
    }

    const availableSegments = segments.filter((s) => {
      if (s.max_wins_per_day !== null && (s.current_wins_today || 0) >= s.max_wins_per_day) return false;
      if (s.max_wins_total !== null && (s.current_wins_total || 0) >= s.max_wins_total) return false;
      return true;
    });

    if (availableSegments.length === 0) {
      return new Response(JSON.stringify({ error: "No available prizes to win." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const totalWeight = availableSegments.reduce((acc, s) => acc + Math.max(s.weight || 1, 0), 0);
    let random = secureRandom() * totalWeight;
    let winningSegment = availableSegments[0];

    for (const segment of availableSegments) {
      random -= Math.max(segment.weight || 1, 0);
      if (random < 0) {
        winningSegment = segment;
        break;
      }
    }

    // Compare-and-swap on the counters so two simultaneous spins cannot both
    // take the last unit of a capped prize.
    const wonToday = winningSegment.current_wins_today || 0;
    const wonTotal = winningSegment.current_wins_total || 0;
    let claim = supabase
      .from("spin_wheel_segments")
      .update({ current_wins_today: wonToday + 1, current_wins_total: wonTotal + 1 })
      .eq("id", winningSegment.id);
    claim = winningSegment.current_wins_today === null
      ? claim.is("current_wins_today", null)
      : claim.eq("current_wins_today", wonToday);
    claim = winningSegment.current_wins_total === null
      ? claim.is("current_wins_total", null)
      : claim.eq("current_wins_total", wonTotal);
    const { data: claimed, error: claimError } = await claim.select("id");
    if (claimError) throw new Error("Error updating prize counters: " + claimError.message);
    if (!claimed || claimed.length === 0) {
      return new Response(JSON.stringify({ error: "Prize just ran out, please spin again." }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error: sessionError } = await supabase.from("spin_wheel_sessions").insert({
      wheel_id,
      user_id: userId,
      region_id,
      segment_id: winningSegment.id,
      reward_type: winningSegment.reward_type,
      reward_value: winningSegment.reward_value,
      status: "completed",
    });

    if (sessionError) {
      throw new Error("Error saving spin session: " + sessionError.message);
    }

    return new Response(JSON.stringify({
      success: true,
      winner: {
        ...winningSegment,
        segment_number: winningSegment.segment_number,
      },
      data: {
        winner: {
          ...winningSegment,
          segment_number: winningSegment.segment_number,
        },
      },
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Spin Wheel Edge Function Error:", err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

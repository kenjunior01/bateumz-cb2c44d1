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

async function swapCounters(supabase: any, segment: any, delta: number): Promise<boolean> {
  const today = segment.current_wins_today || 0;
  const total = segment.current_wins_total || 0;
  let update = supabase
    .from("spin_wheel_segments")
    .update({ current_wins_today: Math.max(today + delta, 0), current_wins_total: Math.max(total + delta, 0) })
    .eq("id", segment.id);
  update = segment.current_wins_today === null ? update.is("current_wins_today", null) : update.eq("current_wins_today", today);
  update = segment.current_wins_total === null ? update.is("current_wins_total", null) : update.eq("current_wins_total", total);
  const { data, error } = await update.select("id");
  if (error) throw new Error("Error updating prize counters: " + error.message);
  return Boolean(data && data.length > 0);
}

// Gives back the prize unit taken by a spin that was not saved or went over the daily limit.
async function releaseUnit(supabase: any, segmentId: string) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: segment } = await supabase
      .from("spin_wheel_segments")
      .select("id, current_wins_today, current_wins_total")
      .eq("id", segmentId)
      .single();
    if (!segment) return;
    if (await swapCounters(supabase, segment, -1)) return;
  }
  console.error("spin-wheel-spin: could not release prize unit", segmentId);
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
    const countSpinsToday = async () => {
      const { count, error } = await supabase
        .from("spin_wheel_sessions")
        .select("id", { count: "exact", head: true })
        .eq("wheel_id", wheel_id)
        .eq("user_id", userId)
        .gte("created_at", startOfDay.toISOString());
      if (error) throw new Error("Error counting spins: " + error.message);
      return count ?? 0;
    };
    const limitReached = () =>
      new Response(JSON.stringify({ error: "Daily spin limit reached" }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    if ((await countSpinsToday()) >= DAILY_SPIN_LIMIT) return limitReached();

    // Pick a prize and take one unit with a compare-and-swap on its counters.
    // Losing the swap only means another spin updated the row first, so re-read and retry.
    let winningSegment: any = null;
    for (let attempt = 0; attempt < 5 && !winningSegment; attempt++) {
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
      let picked = availableSegments[0];
      for (const segment of availableSegments) {
        random -= Math.max(segment.weight || 1, 0);
        if (random < 0) {
          picked = segment;
          break;
        }
      }

      if (await swapCounters(supabase, picked, 1)) winningSegment = picked;
    }
    if (!winningSegment) {
      return new Response(JSON.stringify({ error: "The wheel is busy, please spin again." }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const sessionId = crypto.randomUUID();
    const { error: sessionError } = await supabase
      .from("spin_wheel_sessions")
      .insert({
        id: sessionId,
        wheel_id,
        user_id: userId,
        region_id,
        segment_id: winningSegment.id,
        reward_type: winningSegment.reward_type,
        reward_value: winningSegment.reward_value,
        status: "completed",
      });
    if (sessionError) {
      // The insert may have committed even though an error came back: only give the prize
      // unit back once the session is confirmed absent.
      const { data: saved, error: checkError } = await supabase
        .from("spin_wheel_sessions")
        .select("id")
        .eq("id", sessionId)
        .maybeSingle();
      if (checkError || !saved) {
        if (!checkError) await releaseUnit(supabase, winningSegment.id);
        throw new Error("Error saving spin session: " + sessionError.message);
      }
    }

    // Count again after saving: of several simultaneous spins, any that land above the limit are undone.
    if ((await countSpinsToday()) > DAILY_SPIN_LIMIT) {
      const { data: removed, error: removeError } = await supabase
        .from("spin_wheel_sessions")
        .delete()
        .eq("id", sessionId)
        .select("id");
      if (!removeError && removed && removed.length > 0) await releaseUnit(supabase, winningSegment.id);
      return limitReached();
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

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PointsRequest {
  regionId: string;
  reason: "raffle_participation" | "prediction_made" | "friend_invite" | "social_share" | "contest_entry" | "daily_login" | "achievement";
  relatedId?: string;
}

const POINTS_MAP: Record<string, number> = {
  raffle_participation: 10,
  prediction_made: 5,
  prediction_correct: 25,
  friend_invite: 50,
  social_share: 15,
  contest_entry: 20,
  daily_login: 2,
  achievement: 100,
};

// Verify JWT and get user ID
async function getUserIdFromRequest(req: Request): Promise<string | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  
  const token = authHeader.slice(7);
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
  
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) {
    return null;
  }
  
  return user.id;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    if (req.method !== "POST") {
      return new Response("Method not allowed", { status: 405, headers: corsHeaders });
    }

    // Authenticate user
    const userId = await getUserIdFromRequest(req);
    if (!userId) {
      return new Response("Unauthorized", { status: 401, headers: corsHeaders });
    }

    const { regionId, reason, relatedId }: PointsRequest = await req.json();

    if (!regionId || !reason) {
      return new Response("Missing required fields", { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const pointsToAdd = POINTS_MAP[reason];
    if (!pointsToAdd) {
      return new Response("Invalid reason", { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: req.headers.get("Authorization")! } },
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: award, error: awardError } = await supabase.rpc(
      "award_engagement_points_verified",
      {
        p_region_id: regionId,
        p_reason: reason,
        p_related_id: relatedId || null,
      },
    );
    if (awardError) {
      return new Response(JSON.stringify({ error: awardError.message }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify(award), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

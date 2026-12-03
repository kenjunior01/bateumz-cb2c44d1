CREATE TABLE public.engagement_points (
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  region_id uuid NOT NULL REFERENCES public.regions(id) ON DELETE CASCADE,
  points integer NOT NULL DEFAULT 0,
  total_lifetime_points integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, region_id)
);
GRANT SELECT ON public.engagement_points TO authenticated;
GRANT ALL ON public.engagement_points TO service_role;
ALTER TABLE public.engagement_points ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own engagement points" ON public.engagement_points
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.points_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  region_id uuid NOT NULL REFERENCES public.regions(id) ON DELETE CASCADE,
  reason text NOT NULL,
  points integer NOT NULL,
  related_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, reason, related_id)
);
GRANT SELECT ON public.points_log TO authenticated;
GRANT ALL ON public.points_log TO service_role;
ALTER TABLE public.points_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own points log" ON public.points_log
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.award_engagement_points_verified(
  p_region_id uuid,
  p_reason text,
  p_related_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user uuid := (select auth.uid());
  v_event text;
  v_points integer;
  v_log_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.regions r WHERE r.id = p_region_id AND r.is_active = true) THEN
    RAISE EXCEPTION 'Invalid region';
  END IF;

  CASE p_reason
    WHEN 'daily_login' THEN
      v_event := 'daily:' || current_date::text;
      v_points := 2;
    WHEN 'raffle_participation' THEN
      SELECT p.id::text INTO v_event FROM public.participants p
      WHERE p_related_id IS NOT NULL AND p.id = p_related_id AND p.user_id = v_user
        AND p.payment_status IN ('paid','completed','approved');
      v_points := 10;
    WHEN 'prediction_made' THEN
      SELECT wp.match_id::text INTO v_event FROM public.world_cup_predictions wp
      WHERE p_related_id IS NOT NULL AND wp.match_id = p_related_id AND wp.user_id = v_user;
      v_points := 5;
    WHEN 'friend_invite' THEN
      SELECT r.id::text INTO v_event FROM public.referrals r
      WHERE p_related_id IS NOT NULL AND r.id = p_related_id AND r.referrer_id = v_user;
      v_points := 50;
    WHEN 'social_share' THEN
      SELECT se.id::text INTO v_event FROM public.social_raffle_entries se
      WHERE p_related_id IS NOT NULL AND se.id = p_related_id AND se.user_id = v_user AND se.status = 'approved';
      v_points := 15;
    WHEN 'contest_entry' THEN
      SELECT cs.id::text INTO v_event FROM public.contest_submissions cs
      WHERE p_related_id IS NOT NULL AND cs.id = p_related_id AND cs.user_id = v_user;
      v_points := 20;
    ELSE
      RAISE EXCEPTION 'Unsupported or unverifiable reason';
  END CASE;

  IF v_event IS NULL THEN RAISE EXCEPTION 'Qualifying event not found' USING ERRCODE = '42501'; END IF;

  INSERT INTO public.points_log (user_id, region_id, reason, points, related_id)
  VALUES (v_user, p_region_id, p_reason, v_points, v_event)
  ON CONFLICT (user_id, reason, related_id) DO NOTHING
  RETURNING id INTO v_log_id;

  IF v_log_id IS NULL THEN
    RETURN jsonb_build_object('success', true, 'pointsAwarded', 0, 'alreadyAwarded', true);
  END IF;

  INSERT INTO public.engagement_points (user_id, region_id, points, total_lifetime_points)
  VALUES (v_user, p_region_id, v_points, v_points)
  ON CONFLICT (user_id, region_id) DO UPDATE SET
    points = public.engagement_points.points + EXCLUDED.points,
    total_lifetime_points = public.engagement_points.total_lifetime_points + EXCLUDED.total_lifetime_points,
    updated_at = now();

  RETURN jsonb_build_object('success', true, 'pointsAwarded', v_points, 'alreadyAwarded', false);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.award_engagement_points_verified(uuid,text,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_engagement_points_verified(uuid,text,uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.record_ambassador_visit(
  p_ref_code text,
  p_live_code text,
  p_scheduled_live_id uuid,
  p_visitor_hash text,
  p_user_agent text,
  p_referrer text,
  p_is_self boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_amb public.live_ambassadors%ROWTYPE;
  v_visit_id uuid;
  v_counted boolean := false;
BEGIN
  SELECT * INTO v_amb FROM public.live_ambassadors
  WHERE ref_code = p_ref_code AND is_active = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ambassador not found'; END IF;

  IF p_scheduled_live_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.scheduled_lives sl
    WHERE sl.id = p_scheduled_live_id AND sl.business_user_id = v_amb.business_user_id
  ) THEN
    RAISE EXCEPTION 'Invalid live association';
  END IF;

  IF NOT COALESCE(p_is_self, false) THEN
    INSERT INTO public.live_ambassador_visits (
      ambassador_id, business_user_id, live_code, scheduled_live_id,
      visitor_hash, user_agent, referrer
    ) VALUES (
      v_amb.id, v_amb.business_user_id, left(COALESCE(p_live_code,''), 200), p_scheduled_live_id,
      p_visitor_hash, left(COALESCE(p_user_agent,''),500), left(COALESCE(p_referrer,''),500)
    )
    ON CONFLICT DO NOTHING
    RETURNING id INTO v_visit_id;

    IF v_visit_id IS NOT NULL THEN
      v_counted := true;
      UPDATE public.live_ambassadors
      SET total_visits = COALESCE(total_visits,0) + 1, updated_at = now()
      WHERE id = v_amb.id;
    ELSE
      SELECT v.id INTO v_visit_id FROM public.live_ambassador_visits v
      WHERE v.visitor_hash = p_visitor_hash AND v.ambassador_id = v_amb.id
        AND (p_scheduled_live_id IS NULL OR v.scheduled_live_id = p_scheduled_live_id)
      ORDER BY v.created_at DESC LIMIT 1;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'counted', v_counted,
    'visitId', v_visit_id,
    'selfReferral', COALESCE(p_is_self,false),
    'businessUserId', v_amb.business_user_id,
    'ambassadorId', v_amb.id
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.record_ambassador_visit(text,text,uuid,text,text,text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_ambassador_visit(text,text,uuid,text,text,text,boolean) TO service_role;
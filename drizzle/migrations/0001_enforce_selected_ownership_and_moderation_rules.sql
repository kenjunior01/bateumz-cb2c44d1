-- Signup role allowlist: never trust arbitrary administrator role metadata.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.email));

  INSERT INTO public.user_roles (user_id, role)
  VALUES (
    NEW.id,
    CASE
      WHEN NEW.raw_user_meta_data->>'role' = 'business' THEN 'business'::public.app_role
      ELSE 'user'::public.app_role
    END
  );
  RETURN NEW;
END;
$$;

-- Regional administrator assignments are visible only to the subject or a superadmin.
CREATE OR REPLACE FUNCTION public.admin_country(_user_id uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT ar.country_code
  FROM public.admin_regions ar
  WHERE ar.user_id = _user_id
    AND (
      _user_id = (select auth.uid())
      OR public.is_superadmin((select auth.uid()))
      OR auth.role() = 'service_role'
    )
  LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.admin_countries(_user_id uuid)
RETURNS SETOF text
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT ar.country_code
  FROM public.admin_regions ar
  WHERE ar.user_id = _user_id
    AND (
      _user_id = (select auth.uid())
      OR public.is_superadmin((select auth.uid()))
      OR auth.role() = 'service_role'
    )
$$;

CREATE OR REPLACE FUNCTION public.can_admin_country(_user_id uuid, _country text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN _user_id IS NULL THEN false
    WHEN NOT (
      _user_id = (select auth.uid())
      OR public.is_superadmin((select auth.uid()))
      OR auth.role() = 'service_role'
    ) THEN false
    ELSE
      public.is_superadmin(_user_id)
      OR (
        public.has_role(_user_id, 'admin')
        AND EXISTS (
          SELECT 1 FROM public.admin_regions ar
          WHERE ar.user_id = _user_id AND ar.country_code = _country
        )
      )
  END
$$;

REVOKE EXECUTE ON FUNCTION public.admin_country(uuid), public.admin_countries(uuid), public.can_admin_country(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_country(uuid), public.admin_countries(uuid), public.can_admin_country(uuid,text) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Regional managers can update own record" ON public.regional_managers;
DROP POLICY IF EXISTS "rm_manager_update_own" ON public.regional_managers;

-- Only the live owner or an administrator can read studio totals.
CREATE OR REPLACE FUNCTION public.get_live_studio_summary(p_scheduled_live_id uuid)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_visits_total bigint;
  v_attendance_total bigint;
  v_polls_count bigint;
  v_announcements_count bigint;
  v_prizes_total bigint;
  v_prizes_awarded bigint;
BEGIN
  IF (select auth.uid()) IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.scheduled_lives sl
    WHERE sl.id = p_scheduled_live_id
      AND (sl.business_user_id = (select auth.uid()) OR public.has_role((select auth.uid()), 'admin'))
  ) THEN
    RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
  END IF;

  SELECT count(*) INTO v_visits_total FROM public.live_ambassador_visits WHERE scheduled_live_id = p_scheduled_live_id;
  SELECT count(*) INTO v_attendance_total FROM public.scheduled_live_attendance WHERE scheduled_live_id = p_scheduled_live_id;
  SELECT count(*) INTO v_polls_count FROM public.live_polls WHERE scheduled_live_id = p_scheduled_live_id;
  SELECT count(*) INTO v_announcements_count FROM public.live_announcements WHERE scheduled_live_id = p_scheduled_live_id;
  SELECT count(*), count(*) FILTER (WHERE winner_user_id IS NOT NULL)
    INTO v_prizes_total, v_prizes_awarded
    FROM public.live_ambassador_prizes WHERE scheduled_live_id = p_scheduled_live_id;
  RETURN jsonb_build_object(
    'visits_total', v_visits_total,
    'attendance_total', v_attendance_total,
    'polls_count', v_polls_count,
    'announcements_count', v_announcements_count,
    'prizes_total', v_prizes_total,
    'prizes_awarded', v_prizes_awarded
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.get_live_studio_summary(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_live_studio_summary(uuid) TO authenticated, service_role;

-- Entrants submit for moderation; only existing admin/owner review policies approve.
ALTER POLICY "Auth users can submit" ON public.contest_submissions
WITH CHECK (
  auth.uid() = user_id
  AND status = 'pending'
  AND is_winner = false
  AND votes_count = 0
  AND views_count = 0
);

ALTER POLICY "Users can update own pending submissions" ON public.contest_submissions
USING (auth.uid() = user_id AND status = 'pending')
WITH CHECK (
  auth.uid() = user_id
  AND status = 'pending'
  AND is_winner = false
  AND votes_count = 0
  AND views_count = 0
);

ALTER POLICY "Users can insert own entries" ON public.social_raffle_entries
WITH CHECK (
  auth.uid() = user_id
  AND status = 'pending'
  AND reviewed_by IS NULL
  AND reviewed_at IS NULL
  AND rejection_reason IS NULL
);

ALTER POLICY "Users can update own pending entries" ON public.social_raffle_entries
USING (auth.uid() = user_id AND status IN ('pending', 'rejected'))
WITH CHECK (
  auth.uid() = user_id
  AND status = 'pending'
  AND reviewed_by IS NULL
  AND reviewed_at IS NULL
  AND rejection_reason IS NULL
);

-- Public verification claims can only be written by trusted server code.
DROP POLICY IF EXISTS "System can insert verifications" ON public.blockchain_verifications;
REVOKE INSERT, UPDATE, DELETE ON public.blockchain_verifications FROM PUBLIC, anon, authenticated;
GRANT INSERT ON public.blockchain_verifications TO service_role;

-- Ambassador totals and attribution are server-managed.
CREATE OR REPLACE FUNCTION public.guard_ambassador_visits()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.role() = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.total_visits IS DISTINCT FROM 0 THEN
      RAISE EXCEPTION 'Visit totals are server-managed' USING ERRCODE = '42501';
    END IF;
  ELSIF NEW.total_visits IS DISTINCT FROM OLD.total_visits
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.business_user_id IS DISTINCT FROM OLD.business_user_id THEN
    RAISE EXCEPTION 'Visit totals and attribution are server-managed' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.guard_ambassador_visits() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_ambassador_visits ON public.live_ambassadors;
CREATE TRIGGER guard_ambassador_visits
BEFORE INSERT OR UPDATE ON public.live_ambassadors
FOR EACH ROW EXECUTE FUNCTION public.guard_ambassador_visits();

ALTER POLICY "Authenticated users can join boloes" ON public.bolao_members
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (
    SELECT 1 FROM public.boloes b
    WHERE b.id = bolao_members.bolao_id AND b.status = 'open'
  )
);
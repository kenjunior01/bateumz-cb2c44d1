CREATE TABLE public.community_memberships (
  user_id uuid PRIMARY KEY,
  joined_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, DELETE ON public.community_memberships TO authenticated;
GRANT ALL ON public.community_memberships TO service_role;

ALTER TABLE public.community_memberships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view own membership"
ON public.community_memberships FOR SELECT TO authenticated
USING (user_id = (select auth.uid()));

CREATE POLICY "Users can join community"
ON public.community_memberships FOR INSERT TO authenticated
WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "Members can leave community"
ON public.community_memberships FOR DELETE TO authenticated
USING (user_id = (select auth.uid()));

DROP POLICY "Anyone can view messages" ON public.community_messages;

CREATE POLICY "Members can view community messages"
ON public.community_messages FOR SELECT TO authenticated
USING (
  user_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR (select public.has_role((select auth.uid()), 'superadmin'))
  OR EXISTS (
    SELECT 1 FROM public.community_memberships cm
    WHERE cm.user_id = (select auth.uid())
  )
);

DROP POLICY "Authenticated users can insert messages" ON public.community_messages;

CREATE POLICY "Members can insert community messages"
ON public.community_messages FOR INSERT TO authenticated
WITH CHECK (
  user_id = (select auth.uid())
  AND (
    (select public.has_role((select auth.uid()), 'admin'))
    OR (select public.has_role((select auth.uid()), 'superadmin'))
    OR EXISTS (
      SELECT 1 FROM public.community_memberships cm
      WHERE cm.user_id = (select auth.uid())
    )
  )
);
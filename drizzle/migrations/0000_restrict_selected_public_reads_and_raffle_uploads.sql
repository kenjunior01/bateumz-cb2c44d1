-- Selected public-read policies: replace unrestricted predicates with real visibility rules.
DROP POLICY IF EXISTS "branding_select_public" ON public.company_branding;
CREATE POLICY "branding_select_public" ON public.company_branding
  FOR SELECT TO public USING (COALESCE(enabled, false) = true);

DROP POLICY IF EXISTS "rtrans_public_read" ON public.regional_translations;
CREATE POLICY "rtrans_public_read" ON public.regional_translations
  FOR SELECT TO public USING (
    EXISTS (SELECT 1 FROM public.regions r WHERE r.id = region_id AND r.is_active = true)
  );

DROP POLICY IF EXISTS "blog_likes_select" ON public.blog_likes;
CREATE POLICY "blog_likes_select" ON public.blog_likes
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Anyone can view announcements" ON public.live_announcements;
CREATE POLICY "Anyone can view announcements" ON public.live_announcements
  FOR SELECT TO public USING (
    EXISTS (
      SELECT 1 FROM public.scheduled_lives sl
      WHERE sl.id = scheduled_live_id
        AND (sl.status IN ('scheduled','live','ended') OR sl.business_user_id = (select auth.uid()))
    )
  );

DROP POLICY IF EXISTS "ng_public_read" ON public.native_games;
CREATE POLICY "ng_public_read" ON public.native_games
  FOR SELECT TO public USING (
    is_active = true
    AND EXISTS (SELECT 1 FROM public.regions r WHERE r.id = region_id AND r.is_active = true)
  );

DROP POLICY IF EXISTS "blog_categories_select" ON public.blog_categories;
CREATE POLICY "blog_categories_select" ON public.blog_categories
  FOR SELECT TO public USING (
    EXISTS (SELECT 1 FROM public.blog_posts bp WHERE bp.category_id = id AND bp.published = true)
  );

DROP POLICY IF EXISTS "rsettings_public_read" ON public.regional_settings;
CREATE POLICY "rsettings_public_read" ON public.regional_settings
  FOR SELECT TO public USING (
    EXISTS (SELECT 1 FROM public.regions r WHERE r.id = region_id AND r.is_active = true)
  );

DROP POLICY IF EXISTS "Anyone can view votes" ON public.contest_votes;
CREATE POLICY "Anyone can view votes" ON public.contest_votes
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "rbranding_public_read" ON public.regional_branding;
CREATE POLICY "rbranding_public_read" ON public.regional_branding
  FOR SELECT TO public USING (
    EXISTS (SELECT 1 FROM public.regions r WHERE r.id = region_id AND r.is_active = true)
  );

DROP POLICY IF EXISTS "Anyone can view polls" ON public.live_polls;
CREATE POLICY "Anyone can view polls" ON public.live_polls
  FOR SELECT TO public USING (
    EXISTS (
      SELECT 1 FROM public.scheduled_lives sl
      WHERE sl.id = scheduled_live_id
        AND (sl.status IN ('scheduled','live','ended') OR sl.business_user_id = (select auth.uid()))
    )
  );

DROP POLICY IF EXISTS "Anyone can view likes" ON public.message_likes;
CREATE POLICY "Anyone can view likes" ON public.message_likes
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Anyone can read translations" ON public.translations;
CREATE POLICY "Anyone can read translations" ON public.translations
  FOR SELECT TO public USING (
    region_id IS NULL
    OR EXISTS (SELECT 1 FROM public.regions r WHERE r.id = region_id AND r.is_active = true)
  );

DROP POLICY IF EXISTS "Anyone can view live links" ON public.scheduled_live_links;
CREATE POLICY "Anyone can view live links" ON public.scheduled_live_links
  FOR SELECT TO public USING (
    EXISTS (
      SELECT 1 FROM public.scheduled_lives sl
      WHERE sl.id = scheduled_live_id
        AND (sl.status IN ('scheduled','live','ended') OR sl.business_user_id = (select auth.uid()))
    )
  );

DROP POLICY IF EXISTS "Leaderboard is public" ON public.millionaire_leaderboard;
CREATE POLICY "Leaderboard is public" ON public.millionaire_leaderboard
  FOR SELECT TO public USING (
    EXISTS (
      SELECT 1 FROM public.millionaire_games mg
      WHERE mg.id = game_id AND mg.is_published = true AND mg.is_active = true
    )
  );

DROP POLICY IF EXISTS "Anyone can view messages" ON public.community_messages;
CREATE POLICY "Anyone can view messages" ON public.community_messages
  FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "ra_public_read" ON public.regional_announcements;
CREATE POLICY "ra_public_read" ON public.regional_announcements
  FOR SELECT TO public USING (
    enabled = true
    AND EXISTS (SELECT 1 FROM public.regions r WHERE r.id = region_id AND r.is_active = true)
  );

DROP POLICY IF EXISTS "Anyone can view verifications" ON public.blockchain_verifications;
CREATE POLICY "Anyone can view verifications" ON public.blockchain_verifications
  FOR SELECT TO public USING (
    EXISTS (SELECT 1 FROM public.raffles r WHERE r.id = raffle_id AND r.status = 'completed')
  );

DROP POLICY IF EXISTS "Authenticated users can upload raffle images" ON storage.objects;
CREATE POLICY "Authenticated users can upload raffle images" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'raffle-images'
    AND (storage.foldername(name))[1] = (select auth.uid()::text)
  );
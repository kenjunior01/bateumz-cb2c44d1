DROP POLICY IF EXISTS "rm_update_own" ON public.regional_managers;

DROP POLICY IF EXISTS "blog_categories_select" ON public.blog_categories;
CREATE POLICY "blog_categories_select" ON public.blog_categories
  FOR SELECT TO public USING (
    EXISTS (
      SELECT 1 FROM public.blog_posts bp
      WHERE bp.category_id = blog_categories.id AND bp.published = true
    )
  );
-- O catálogo público de prestações lê a view prestacao_products_public
-- (security_invoker). A política de 2026-06-17 ficou só para authenticated,
-- e o SELECT da tabela base foi revogado a anon — a view passou a devolver 401.
-- Esta migração devolve a leitura anónima das linhas activas, sem a coluna whatsapp.

DROP POLICY IF EXISTS "Anon can read active prestacao catalog" ON public.prestacao_products;
CREATE POLICY "Anon can read active prestacao catalog"
  ON public.prestacao_products
  FOR SELECT
  TO anon
  USING (status = 'active');

REVOKE SELECT ON public.prestacao_products FROM anon;
GRANT SELECT (
  id, business_user_id, title, description, category, brand, model, year,
  total_price, min_down_payment, max_months, annual_rate, currency,
  province, city, images, stock, status, featured, views_count,
  created_at, updated_at
) ON public.prestacao_products TO anon;

GRANT SELECT ON public.prestacao_products_public TO anon, authenticated;

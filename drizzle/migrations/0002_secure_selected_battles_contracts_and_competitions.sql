-- Battle ownership and refund authorization (only where the battle module exists).
DO $migration$
BEGIN
  IF to_regclass('public.user_battles') IS NOT NULL AND to_regclass('public.wallet_transactions') IS NOT NULL THEN
    CREATE OR REPLACE FUNCTION public.create_battle(
      p_creator_id UUID, p_game_id TEXT, p_game_label TEXT, p_wager_amount NUMERIC, p_best_of INTEGER DEFAULT 1
    ) RETURNS TABLE(id UUID, room_code TEXT, status TEXT)
    LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $func$
    DECLARE
      v_battle_id UUID;
      v_room_code TEXT;
      v_wtx_id UUID;
    BEGIN
      IF (select auth.uid()) IS NULL OR p_creator_id IS DISTINCT FROM (select auth.uid()) THEN
        RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
      END IF;
      IF p_wager_amount IS NULL OR p_wager_amount <= 0 THEN RAISE EXCEPTION 'Invalid wager'; END IF;
      INSERT INTO public.wallet_transactions (wallet_id, user_id, type, amount, direction, balance_after, status, description)
      SELECT w.id, p_creator_id, 'battle_wager', p_wager_amount, 'debit', w.balance - p_wager_amount, 'completed', 'Aposta de batalha: ' || p_game_label
      FROM public.wallets w WHERE w.user_id = p_creator_id AND w.balance >= p_wager_amount
      RETURNING id INTO v_wtx_id;
      IF v_wtx_id IS NULL THEN RAISE EXCEPTION 'Saldo insuficiente'; END IF;
      v_room_code := UPPER(SUBSTRING(MD5(RANDOM()::TEXT), 1, 6));
      INSERT INTO public.user_battles (creator_id, game_id, game_label, wager_amount, room_code, best_of, creator_wtx_id)
      VALUES (p_creator_id, p_game_id, p_game_label, p_wager_amount, v_room_code, p_best_of, v_wtx_id)
      RETURNING id INTO v_battle_id;
      RETURN QUERY SELECT v_battle_id, v_room_code, 'open'::TEXT;
    END;
    $func$;

    CREATE OR REPLACE FUNCTION public.accept_battle(p_battle_id UUID, p_challenger_id UUID)
    RETURNS TABLE(id UUID, status TEXT)
    LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $func$
    DECLARE
      v_battle RECORD;
      v_wtx_id UUID;
    BEGIN
      IF (select auth.uid()) IS NULL OR p_challenger_id IS DISTINCT FROM (select auth.uid()) THEN
        RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
      END IF;
      SELECT * INTO v_battle FROM public.user_battles WHERE id = p_battle_id AND status = 'open' FOR UPDATE;
      IF NOT FOUND THEN RAISE EXCEPTION 'Batalha nao encontrada ou ja iniciada'; END IF;
      IF v_battle.creator_id = p_challenger_id THEN RAISE EXCEPTION 'Nao podes aceitar a tua propria batalha'; END IF;
      INSERT INTO public.wallet_transactions (wallet_id, user_id, type, amount, direction, balance_after, status, description)
      SELECT w.id, p_challenger_id, 'battle_wager', v_battle.wager_amount, 'debit', w.balance - v_battle.wager_amount, 'completed', 'Aposta de batalha: ' || v_battle.game_label
      FROM public.wallets w WHERE w.user_id = p_challenger_id AND w.balance >= v_battle.wager_amount
      RETURNING id INTO v_wtx_id;
      IF v_wtx_id IS NULL THEN RAISE EXCEPTION 'Saldo insuficiente'; END IF;
      UPDATE public.user_battles SET challenger_id = p_challenger_id, challenger_wtx_id = v_wtx_id, status = 'accepted', updated_at = NOW() WHERE id = p_battle_id;
      RETURN QUERY SELECT p_battle_id, 'accepted'::TEXT;
    END;
    $func$;

    CREATE OR REPLACE FUNCTION public.cancel_battle(p_battle_id UUID)
    RETURNS TABLE(id UUID, status TEXT)
    LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $func$
    DECLARE
      v_battle RECORD;
    BEGIN
      SELECT * INTO v_battle FROM public.user_battles WHERE id = p_battle_id FOR UPDATE;
      IF NOT FOUND THEN RAISE EXCEPTION 'Batalha nao encontrada'; END IF;
      IF (select auth.uid()) IS NULL OR v_battle.creator_id IS DISTINCT FROM (select auth.uid()) THEN
        RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501';
      END IF;
      IF v_battle.status IS DISTINCT FROM 'open' THEN RAISE EXCEPTION 'Only an open battle can be cancelled'; END IF;
      IF v_battle.creator_wtx_id IS NOT NULL THEN
        INSERT INTO public.wallet_transactions (wallet_id, user_id, type, amount, direction, balance_after, status, description)
        SELECT w.id, v_battle.creator_id, 'bet_refunded', v_battle.wager_amount, 'credit', w.balance + v_battle.wager_amount, 'completed', 'Reembolso: batalha cancelada'
        FROM public.wallets w WHERE w.user_id = v_battle.creator_id;
      END IF;
      IF v_battle.challenger_wtx_id IS NOT NULL THEN
        INSERT INTO public.wallet_transactions (wallet_id, user_id, type, amount, direction, balance_after, status, description)
        SELECT w.id, v_battle.challenger_id, 'bet_refunded', v_battle.wager_amount, 'credit', w.balance + v_battle.wager_amount, 'completed', 'Reembolso: batalha cancelada'
        FROM public.wallets w WHERE w.user_id = v_battle.challenger_id;
      END IF;
      UPDATE public.user_battles SET status = 'cancelled', updated_at = NOW() WHERE id = p_battle_id;
      RETURN QUERY SELECT p_battle_id, 'cancelled'::TEXT;
    END;
    $func$;

    REVOKE EXECUTE ON FUNCTION public.create_battle(uuid,text,text,numeric,integer), public.accept_battle(uuid,uuid), public.cancel_battle(uuid) FROM PUBLIC, anon;
    GRANT EXECUTE ON FUNCTION public.create_battle(uuid,text,text,numeric,integer), public.accept_battle(uuid,uuid), public.cancel_battle(uuid) TO authenticated;
  END IF;
END
$migration$;

-- Property featured flag and contract authority (only where the module exists).
DO $migration$
BEGIN
  IF to_regclass('public.alienacao_assets') IS NOT NULL THEN
    CREATE OR REPLACE FUNCTION public.guard_alienacao_featured()
    RETURNS trigger LANGUAGE plpgsql SET search_path = public, pg_temp AS $func$
    BEGIN
      IF auth.role() = 'service_role' OR public.is_admin() THEN RETURN NEW; END IF;
      IF TG_OP = 'INSERT' THEN
        IF NEW.featured IS DISTINCT FROM false THEN RAISE EXCEPTION 'Only administrators can feature assets' USING ERRCODE = '42501'; END IF;
      ELSIF NEW.featured IS DISTINCT FROM OLD.featured THEN
        RAISE EXCEPTION 'Only administrators can feature assets' USING ERRCODE = '42501';
      END IF;
      RETURN NEW;
    END;
    $func$;
    REVOKE EXECUTE ON FUNCTION public.guard_alienacao_featured() FROM PUBLIC, anon, authenticated;
    DROP TRIGGER IF EXISTS guard_alienacao_featured ON public.alienacao_assets;
    CREATE TRIGGER guard_alienacao_featured BEFORE INSERT OR UPDATE ON public.alienacao_assets FOR EACH ROW EXECUTE FUNCTION public.guard_alienacao_featured();
  END IF;

  IF to_regclass('public.alienacao_assets') IS NOT NULL AND to_regclass('public.alienacao_offers') IS NOT NULL AND to_regclass('public.alienacao_leases') IS NOT NULL THEN
    CREATE OR REPLACE FUNCTION public.alienacao_create_lease(
      p_asset_id uuid, p_offer_id uuid, p_modality text, p_asset_value numeric,
      p_down_payment numeric, p_monthly numeric, p_months integer, p_annual_rate numeric, p_residual numeric
    ) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $func$
    DECLARE
      v_lease_id uuid;
      v_start date := current_date;
      i integer;
      v_asset public.alienacao_assets%ROWTYPE;
      v_offer public.alienacao_offers%ROWTYPE;
    BEGIN
      IF (select auth.uid()) IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
      SELECT a.* INTO v_asset FROM public.alienacao_assets a WHERE a.id = p_asset_id FOR UPDATE;
      IF NOT FOUND THEN RAISE EXCEPTION 'Asset not found'; END IF;
      IF v_asset.business_user_id IS DISTINCT FROM (select auth.uid()) AND NOT public.is_admin() THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE = '42501'; END IF;
      SELECT o.* INTO v_offer FROM public.alienacao_offers o WHERE o.id = p_offer_id AND o.asset_id = p_asset_id FOR UPDATE;
      IF NOT FOUND OR v_offer.user_id IS NULL THEN RAISE EXCEPTION 'Invalid offer'; END IF;
      IF v_asset.status NOT IN ('disponivel','reservado') OR v_offer.status NOT IN ('pendente','aceite','contraproposta') THEN RAISE EXCEPTION 'Asset or offer is not contractable'; END IF;
      IF EXISTS (SELECT 1 FROM public.alienacao_leases l WHERE l.asset_id = p_asset_id AND l.status = 'ativo') THEN RAISE EXCEPTION 'Asset already has an active lease'; END IF;
      IF p_modality IS NULL OR p_modality NOT IN ('compra','venda_direta','leasing','rent_to_own','leilao')
         OR p_asset_value IS NULL OR p_asset_value <= 0
         OR p_down_payment IS NULL OR p_down_payment < 0 OR p_down_payment > p_asset_value
         OR p_monthly IS NULL OR p_monthly < 0
         OR p_months IS NULL OR p_months < 1 OR p_months > v_asset.max_months
         OR p_annual_rate IS NULL OR p_annual_rate < 0
         OR p_residual IS NULL OR p_residual < 0 THEN RAISE EXCEPTION 'Invalid contract terms'; END IF;
      INSERT INTO public.alienacao_leases (asset_id, offer_id, tenant_user_id, modality, asset_value, down_payment, monthly_payment, months, annual_rate, residual_value, start_date, end_date)
      VALUES (p_asset_id, p_offer_id, v_offer.user_id, p_modality, p_asset_value, p_down_payment, p_monthly, p_months, p_annual_rate, p_residual, v_start, v_start + (p_months || ' months')::interval)
      RETURNING id INTO v_lease_id;
      FOR i IN 1..p_months LOOP
        INSERT INTO public.alienacao_payments (lease_id, installment_no, due_date, amount) VALUES (v_lease_id, i, v_start + (i || ' months')::interval, p_monthly);
      END LOOP;
      UPDATE public.alienacao_assets SET status = 'em_contrato' WHERE id = p_asset_id;
      UPDATE public.alienacao_offers SET status = 'aceite' WHERE id = p_offer_id;
      RETURN v_lease_id;
    END;
    $func$;
    REVOKE EXECUTE ON FUNCTION public.alienacao_create_lease(uuid,uuid,text,numeric,numeric,numeric,integer,numeric,numeric) FROM PUBLIC, anon;
    GRANT EXECUTE ON FUNCTION public.alienacao_create_lease(uuid,uuid,text,numeric,numeric,numeric,integer,numeric,numeric) TO authenticated;
  END IF;
END
$migration$;

-- Public view increments require a trusted, rate-limited server path.
DO $$
BEGIN
  IF to_regprocedure('public.alienacao_increment_view(uuid)') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.alienacao_increment_view(uuid) FROM PUBLIC, anon, authenticated;
    GRANT EXECUTE ON FUNCTION public.alienacao_increment_view(uuid) TO service_role;
  END IF;
END $$;

-- Client-authored challenge results are not authoritative.
DO $migration$
BEGIN
  IF to_regclass('public.p2p_challenges') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Users can create challenges" ON public.p2p_challenges;
    CREATE POLICY "Users can create challenges" ON public.p2p_challenges FOR INSERT TO authenticated WITH CHECK (
      creator_id = auth.uid() AND status <> 'completed' AND winner_id IS NULL AND winner_display_name IS NULL AND completed_at IS NULL AND creator_score = 0 AND opponent_score = 0
    );
    DROP POLICY IF EXISTS "Creator and opponent can update challenges" ON public.p2p_challenges;
    CREATE POLICY "Creator and opponent can update challenges" ON public.p2p_challenges FOR UPDATE TO authenticated
    USING ((creator_id = auth.uid() OR opponent_id = auth.uid()) AND status <> 'completed')
    WITH CHECK ((creator_id = auth.uid() OR opponent_id = auth.uid()) AND status <> 'completed' AND winner_id IS NULL AND winner_display_name IS NULL AND completed_at IS NULL AND creator_score = 0 AND opponent_score = 0);
  END IF;
END
$migration$;

-- Tournament points and creator XP are server-only awards.
DO $$
BEGIN
  IF to_regprocedure('public.add_tournament_points(uuid,uuid,integer,integer)') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.add_tournament_points(uuid,uuid,integer,integer) FROM PUBLIC, anon, authenticated;
    GRANT EXECUTE ON FUNCTION public.add_tournament_points(uuid,uuid,integer,integer) TO service_role;
    ALTER FUNCTION public.add_tournament_points(uuid,uuid,integer,integer) SET search_path = public, pg_temp;
  END IF;
  IF to_regprocedure('public.award_creator_xp(uuid,integer,text)') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.award_creator_xp(uuid,integer,text) FROM PUBLIC, anon, authenticated;
    GRANT EXECUTE ON FUNCTION public.award_creator_xp(uuid,integer,text) TO service_role;
    ALTER FUNCTION public.award_creator_xp(uuid,integer,text) SET search_path = public, pg_temp;
  END IF;
  IF to_regclass('public.tournament_standings') IS NOT NULL THEN
    DROP POLICY IF EXISTS ts_owner_write ON public.tournament_standings;
    REVOKE INSERT, UPDATE, DELETE ON public.tournament_standings FROM PUBLIC, anon, authenticated;
  END IF;
END $$;

-- League owners can schedule matches, but browser clients cannot publish results or statistics.
DO $migration$
BEGIN
  IF to_regclass('public.league_matches') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Matches: creator manage" ON public.league_matches;
    CREATE POLICY "Matches: creator manage" ON public.league_matches FOR INSERT TO authenticated WITH CHECK (
      league_id IN (SELECT id FROM public.leagues WHERE creator_id = auth.uid() OR business_id = auth.uid())
      AND status <> 'completed' AND winner_id IS NULL AND loser_id IS NULL AND completed_at IS NULL
    );
    DROP POLICY IF EXISTS "Matches: creator update" ON public.league_matches;
    CREATE POLICY "Matches: creator update" ON public.league_matches FOR UPDATE TO authenticated
    USING (status <> 'completed' AND league_id IN (SELECT id FROM public.leagues WHERE creator_id = auth.uid() OR business_id = auth.uid()))
    WITH CHECK (status <> 'completed' AND winner_id IS NULL AND loser_id IS NULL AND completed_at IS NULL AND league_id IN (SELECT id FROM public.leagues WHERE creator_id = auth.uid() OR business_id = auth.uid()));
  END IF;

  IF to_regclass('public.league_participants') IS NOT NULL THEN
    CREATE OR REPLACE FUNCTION public.guard_league_participant_stats()
    RETURNS trigger LANGUAGE plpgsql SET search_path = public, pg_temp AS $func$
    BEGIN
      IF auth.role() = 'service_role' THEN RETURN NEW; END IF;
      IF TG_OP = 'INSERT' THEN
        IF COALESCE(NEW.wins,0) <> 0 OR COALESCE(NEW.losses,0) <> 0 OR COALESCE(NEW.draws,0) <> 0 OR COALESCE(NEW.points,0) <> 0
           OR COALESCE(NEW.score_for,0) <> 0 OR COALESCE(NEW.score_against,0) <> 0 OR COALESCE(NEW.rpg_level,1) <> 1
           OR COALESCE(NEW.rpg_xp,0) <> 0 OR COALESCE(NEW.rpg_kills,0) <> 0 OR COALESCE(NEW.rpg_deaths,0) <> 0
           OR COALESCE(NEW.br_wins,0) <> 0 OR COALESCE(NEW.br_avg_placement,0) <> 0 OR COALESCE(NEW.br_total_kills,0) <> 0 THEN
          RAISE EXCEPTION 'League statistics are server-managed' USING ERRCODE = '42501';
        END IF;
      ELSIF NEW.league_id IS DISTINCT FROM OLD.league_id OR NEW.user_id IS DISTINCT FROM OLD.user_id
         OR NEW.wins IS DISTINCT FROM OLD.wins OR NEW.losses IS DISTINCT FROM OLD.losses OR NEW.draws IS DISTINCT FROM OLD.draws
         OR NEW.points IS DISTINCT FROM OLD.points OR NEW.score_for IS DISTINCT FROM OLD.score_for OR NEW.score_against IS DISTINCT FROM OLD.score_against
         OR NEW.rpg_level IS DISTINCT FROM OLD.rpg_level OR NEW.rpg_xp IS DISTINCT FROM OLD.rpg_xp OR NEW.rpg_kills IS DISTINCT FROM OLD.rpg_kills OR NEW.rpg_deaths IS DISTINCT FROM OLD.rpg_deaths
         OR NEW.br_wins IS DISTINCT FROM OLD.br_wins OR NEW.br_avg_placement IS DISTINCT FROM OLD.br_avg_placement OR NEW.br_total_kills IS DISTINCT FROM OLD.br_total_kills THEN
        RAISE EXCEPTION 'League statistics are server-managed' USING ERRCODE = '42501';
      END IF;
      RETURN NEW;
    END;
    $func$;
    REVOKE EXECUTE ON FUNCTION public.guard_league_participant_stats() FROM PUBLIC, anon, authenticated;
    DROP TRIGGER IF EXISTS guard_league_participant_stats ON public.league_participants;
    CREATE TRIGGER guard_league_participant_stats BEFORE INSERT OR UPDATE ON public.league_participants FOR EACH ROW EXECUTE FUNCTION public.guard_league_participant_stats();
  END IF;
END
$migration$;
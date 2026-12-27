-- ═══════════════════════════════════════════════════════════════════════
-- Endurecimento de segurança (auditoria 2026-12-28)
--
-- Idempotente e defensiva: cada bloco só actua se a tabela/função existir,
-- porque a base real não tem todas as migrações deste repositório aplicadas.
-- Correr DEPOIS de qualquer outra migração pendente — e voltar a correr se
-- uma migração antiga (carteiras, e-sports, batalhas, palpites…) for aplicada
-- mais tarde, porque algumas reintroduzem políticas que este ficheiro remove.
-- ═══════════════════════════════════════════════════════════════════════

-- ─── 1. Papel no registo: só 'user' ou 'business' ────────────────────────
-- raw_user_meta_data vem do cliente (supabase.auth.signUp options.data).
-- Copiá-lo para user_roles deixava qualquer pessoa registar-se como superadmin.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(btrim(NEW.raw_user_meta_data->>'display_name'), ''),
      split_part(NEW.email, '@', 1)
    )
  );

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
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- O display_name por omissão era o email completo, exposto em profiles_public.
UPDATE public.profiles
SET display_name = split_part(display_name, '@', 1)
WHERE display_name ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$';

-- Um perfil criado à mão (sem o trigger) não nasce verificado.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles'
             AND policyname = 'Users can insert their own profile') THEN
    ALTER POLICY "Users can insert their own profile" ON public.profiles
      WITH CHECK (auth.uid() = user_id AND COALESCE(is_verified, false) = false);
  END IF;
END $$;

-- ─── 2. Funções de papel: não revelam o papel de terceiros ───────────────
-- Estavam concedidas a anon, o que permitia perguntar "o utilizador X é
-- admin?" para qualquer user_id. Continuam a responder sobre o próprio
-- chamador, para o service_role e para administradores.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
    AND (
      _user_id = auth.uid()
      OR COALESCE(auth.role(), 'service_role') NOT IN ('anon', 'authenticated')
      OR EXISTS (SELECT 1 FROM public.user_roles me
                 WHERE me.user_id = auth.uid() AND me.role IN ('admin', 'superadmin'))
    )
$$;

CREATE OR REPLACE FUNCTION public.is_superadmin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'superadmin')
    AND (
      _user_id = auth.uid()
      OR COALESCE(auth.role(), 'service_role') NOT IN ('anon', 'authenticated')
      OR EXISTS (SELECT 1 FROM public.user_roles me
                 WHERE me.user_id = auth.uid() AND me.role IN ('admin', 'superadmin'))
    )
$$;

DO $$
BEGIN
  IF to_regprocedure('public.is_platform_admin(uuid)') IS NOT NULL THEN
    EXECUTE $f$
      CREATE OR REPLACE FUNCTION public.is_platform_admin(_user_id uuid)
      RETURNS boolean
      LANGUAGE sql
      STABLE
      SECURITY DEFINER
      SET search_path = public, pg_temp
      AS $b$
        SELECT EXISTS (SELECT 1 FROM public.user_roles ur
                       WHERE ur.user_id = _user_id AND ur.role IN ('admin', 'superadmin'))
          AND (
            _user_id = auth.uid()
            OR COALESCE(auth.role(), 'service_role') NOT IN ('anon', 'authenticated')
            OR EXISTS (SELECT 1 FROM public.user_roles me
                       WHERE me.user_id = auth.uid() AND me.role IN ('admin', 'superadmin'))
          )
      $b$;
    $f$;
  END IF;
END $$;

-- Gestores regionais não alargam o próprio âmbito (region_ids / is_active).
DO $$
BEGIN
  IF to_regclass('public.regional_managers') IS NOT NULL THEN
    DROP POLICY IF EXISTS "rm_update_own" ON public.regional_managers;
    DROP POLICY IF EXISTS "rm_manager_update_own" ON public.regional_managers;
    DROP POLICY IF EXISTS "Regional managers can update own record" ON public.regional_managers;
  END IF;
END $$;

-- Escritas "de confiança" dentro das funções SECURITY DEFINER abaixo.
-- set_config(..., true) vale só para a transacção corrente; o PostgREST não
-- expõe set_config, por isso o cliente não consegue ligar esta flag.
CREATE OR REPLACE FUNCTION public.bateu_trusted_write()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(auth.role(), 'service_role') NOT IN ('anon', 'authenticated')
      OR COALESCE(current_setting('bateu.trusted_write', true), '') = 'on'
$$;

CREATE OR REPLACE FUNCTION public.bateu_is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT _user_id IS NOT NULL
    AND (_user_id = auth.uid() OR COALESCE(auth.role(), 'service_role') NOT IN ('anon', 'authenticated'))
    AND EXISTS (
      SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin', 'superadmin')
    )
$$;
REVOKE EXECUTE ON FUNCTION public.bateu_is_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bateu_is_staff(uuid) TO authenticated, service_role;

-- ─── 3. Bilhetes (participants) ──────────────────────────────────────────
-- Qualquer utilizador inseria os próprios bilhetes já 'paid' ou 'winner'.
-- Os bilhetes nascem só no servidor (paypal-capture-order, service_role).
DROP POLICY IF EXISTS "Users can insert as participants" ON public.participants;
REVOKE INSERT ON public.participants FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.guard_participant_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.bateu_trusted_write() OR public.bateu_is_staff(auth.uid()) THEN
    RETURN NEW;
  END IF;
  IF NEW.raffle_id IS DISTINCT FROM OLD.raffle_id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.ticket_number IS DISTINCT FROM OLD.ticket_number
     OR NEW.paypal_order_id IS DISTINCT FROM OLD.paypal_order_id
     OR NEW.paypal_capture_id IS DISTINCT FROM OLD.paypal_capture_id
     OR NEW.currency IS DISTINCT FROM OLD.currency THEN
    RAISE EXCEPTION 'Os dados do bilhete só mudam no servidor' USING ERRCODE = '42501';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status
     AND (NEW.status = 'winner' OR OLD.status = 'winner') THEN
    RAISE EXCEPTION 'O vencedor só é escolhido pelo sorteio no servidor' USING ERRCODE = '42501';
  END IF;
  IF NEW.payment_status IS DISTINCT FROM OLD.payment_status
     AND OLD.payment_method = 'paypal' THEN
    RAISE EXCEPTION 'Pagamentos PayPal são confirmados só pelo PayPal' USING ERRCODE = '42501';
  END IF;
  -- Cancelar ou "despagar" bilhetes pagos de outros tirava-os do sorteio e
  -- deixava o dono escolher o vencedor. O dono só aprova pagamentos pendentes.
  IF OLD.payment_status IN ('paid', 'completed', 'approved')
     AND (NEW.status IS DISTINCT FROM OLD.status OR NEW.payment_status IS DISTINCT FROM OLD.payment_status) THEN
    RAISE EXCEPTION 'Um bilhete pago só muda pelo suporte' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.guard_participant_update() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_participant_update ON public.participants;
CREATE TRIGGER guard_participant_update
  BEFORE UPDATE ON public.participants
  FOR EACH ROW EXECUTE FUNCTION public.guard_participant_update();

CREATE OR REPLACE FUNCTION public.guard_participant_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.bateu_trusted_write() OR public.bateu_is_staff(auth.uid()) THEN
    RETURN OLD;
  END IF;
  IF OLD.payment_status IN ('paid', 'completed', 'approved') OR OLD.status = 'winner' THEN
    RAISE EXCEPTION 'Um bilhete pago só é removido pelo suporte' USING ERRCODE = '42501';
  END IF;
  RETURN OLD;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.guard_participant_delete() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_participant_delete ON public.participants;
CREATE TRIGGER guard_participant_delete
  BEFORE DELETE ON public.participants
  FOR EACH ROW EXECUTE FUNCTION public.guard_participant_delete();

-- O limite de bilhetes por pessoa era só verificado na edge function (ler e depois inserir),
-- e duas capturas em simultâneo passavam ambas. O lock por sorteio+utilizador serializa-as
-- até ao fim da transação; uma inserção acima do limite falha inteira (e a captura é reembolsada).
CREATE OR REPLACE FUNCTION public.enforce_ticket_cap()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_cap integer;
  v_owned integer;
BEGIN
  SELECT r.max_tickets_per_user INTO v_cap FROM public.raffles r WHERE r.id = NEW.raffle_id;
  IF v_cap IS NULL OR v_cap <= 0 OR NEW.user_id IS NULL THEN
    RETURN NEW;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.raffle_id::text || ':' || NEW.user_id::text, 0));
  SELECT count(*) INTO v_owned FROM public.participants p
   WHERE p.raffle_id = NEW.raffle_id AND p.user_id = NEW.user_id;
  IF v_owned >= v_cap THEN
    RAISE EXCEPTION 'Limite de % bilhetes por pessoa neste sorteio', v_cap USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.enforce_ticket_cap() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS enforce_ticket_cap ON public.participants;
CREATE TRIGGER enforce_ticket_cap
  BEFORE INSERT ON public.participants
  FOR EACH ROW EXECUTE FUNCTION public.enforce_ticket_cap();

-- Há vários caminhos que coroam vencedores (RPC do painel, raffle-draw, auto-draw). Em vez de
-- confiar que todos se coordenam, a base de dados nunca deixa um sorteio ter mais vencedores do
-- que max_winners, nem coroa duas vezes o mesmo bilhete: o lock por sorteio serializa as
-- coroações até ao fim de cada transação.
CREATE OR REPLACE FUNCTION public.enforce_winner_cap()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_max integer;
  v_winners integer;
BEGIN
  IF NEW.status IS DISTINCT FROM 'winner' THEN
    RETURN NEW;
  END IF;
  -- Coroar duas vezes o mesmo bilhete daria o prémio a dobrar a quem o coroou em segundo lugar.
  IF OLD.status = 'winner' THEN
    RAISE EXCEPTION 'Este bilhete já é vencedor' USING ERRCODE = '23505';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('winners:' || NEW.raffle_id::text, 0));
  SELECT GREATEST(COALESCE(r.max_winners, 1), 1) INTO v_max FROM public.raffles r WHERE r.id = NEW.raffle_id;
  SELECT count(*) INTO v_winners FROM public.participants p
   WHERE p.raffle_id = NEW.raffle_id AND p.status = 'winner';
  IF v_winners >= COALESCE(v_max, 1) THEN
    RAISE EXCEPTION 'Este sorteio já tem os % vencedores previstos', COALESCE(v_max, 1) USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.enforce_winner_cap() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS enforce_winner_cap ON public.participants;
CREATE TRIGGER enforce_winner_cap
  BEFORE UPDATE OF status ON public.participants
  FOR EACH ROW EXECUTE FUNCTION public.enforce_winner_cap();

-- ─── 4. Sorteios (raffles) ───────────────────────────────────────────────
-- O dono activava o próprio sorteio sem aprovação nem taxa, mexia em
-- sold_tickets e mudava preço/total depois de vender bilhetes.
CREATE OR REPLACE FUNCTION public.guard_raffle_write()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_has_tickets boolean;
  v_max_ticket integer;
BEGIN
  IF public.bateu_trusted_write() OR public.bateu_is_staff(v_uid) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = v_uid AND role = 'business') THEN
      RAISE EXCEPTION 'Só contas de empresa criam sorteios' USING ERRCODE = '42501';
    END IF;
    IF NEW.status IS DISTINCT FROM 'draft' THEN
      NEW.status := 'pending_activation';
    END IF;
    NEW.activation_fee_paid := false;
    NEW.sold_tickets := 0;
    NEW.auto_draw_scheduled_at := NULL;
    RETURN NEW;
  END IF;

  IF NEW.business_user_id IS DISTINCT FROM OLD.business_user_id
     OR NEW.activation_fee_paid IS DISTINCT FROM OLD.activation_fee_paid
     OR NEW.activation_fee_percentage IS DISTINCT FROM OLD.activation_fee_percentage
     OR NEW.sold_tickets IS DISTINCT FROM OLD.sold_tickets
     OR NEW.auto_draw_scheduled_at IS DISTINCT FROM OLD.auto_draw_scheduled_at THEN
    RAISE EXCEPTION 'Estes campos do sorteio só mudam no servidor' USING ERRCODE = '42501';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status = 'completed' THEN
      RAISE EXCEPTION 'Um sorteio concluído não pode ser reaberto' USING ERRCODE = '42501';
    END IF;
    IF NOT (
      (OLD.status = 'active' AND NEW.status = 'draft')
      OR (OLD.status = 'draft' AND NEW.status = 'active' AND COALESCE(OLD.activation_fee_paid, false))
      OR (OLD.status IN ('draft', 'rejected') AND NEW.status = 'pending_activation')
      OR (OLD.status = 'pending_activation' AND NEW.status = 'draft')
      OR NEW.status = 'cancelled'
    ) THEN
      RAISE EXCEPTION 'Mudança de estado não permitida (% → %)', OLD.status, NEW.status
        USING ERRCODE = '42501';
    END IF;
  END IF;

  SELECT EXISTS (SELECT 1 FROM public.participants p WHERE p.raffle_id = OLD.id),
         (SELECT MAX(p.ticket_number) FROM public.participants p WHERE p.raffle_id = OLD.id)
    INTO v_has_tickets, v_max_ticket;
  IF v_has_tickets THEN
    IF NEW.ticket_price IS DISTINCT FROM OLD.ticket_price
       OR NEW.points_cost IS DISTINCT FROM OLD.points_cost
       OR NEW.raffle_type IS DISTINCT FROM OLD.raffle_type
       OR NEW.currency IS DISTINCT FROM OLD.currency
       OR NEW.draw_mode IS DISTINCT FROM OLD.draw_mode
       OR NEW.max_winners IS DISTINCT FROM OLD.max_winners THEN
      RAISE EXCEPTION 'Preço, tipo e número de vencedores ficam fixos depois do primeiro bilhete' USING ERRCODE = '42501';
    END IF;
    IF NEW.total_tickets < COALESCE(v_max_ticket, 0) THEN
      RAISE EXCEPTION 'O total de bilhetes não pode ficar abaixo de um bilhete já vendido' USING ERRCODE = '42501';
    END IF;
  END IF;
  -- As missões valem pontos (award_social_entry_points): ficam fixas depois da primeira participação.
  IF NEW.social_actions IS DISTINCT FROM OLD.social_actions
     AND EXISTS (SELECT 1 FROM public.social_raffle_entries e WHERE e.raffle_id = OLD.id) THEN
    RAISE EXCEPTION 'As missões ficam fixas depois da primeira participação' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.guard_raffle_write() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_raffle_write ON public.raffles;
CREATE TRIGGER guard_raffle_write
  BEFORE INSERT OR UPDATE ON public.raffles
  FOR EACH ROW EXECUTE FUNCTION public.guard_raffle_write();

-- Vender bilhetes e apagar o sorteio fazia desaparecer o registo das compras.
CREATE OR REPLACE FUNCTION public.guard_raffle_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.bateu_trusted_write() OR public.bateu_is_staff(auth.uid()) THEN
    RETURN OLD;
  END IF;
  IF EXISTS (SELECT 1 FROM public.participants p
             WHERE p.raffle_id = OLD.id AND p.payment_status IN ('paid', 'completed', 'approved')) THEN
    RAISE EXCEPTION 'Um sorteio com bilhetes pagos não pode ser apagado — cancela-o ou contacta o suporte'
      USING ERRCODE = '42501';
  END IF;
  RETURN OLD;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.guard_raffle_delete() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_raffle_delete ON public.raffles;
CREATE TRIGGER guard_raffle_delete
  BEFORE DELETE ON public.raffles
  FOR EACH ROW EXECUTE FUNCTION public.guard_raffle_delete();

-- Sorteio no servidor: o dono já não escolhe o vencedor no browser
-- (Math.random + UPDATE status='winner'). Uma só vez por sorteio, só entre
-- bilhetes pagos, com aleatoriedade do servidor (gen_random_uuid usa
-- pg_strong_random).
CREATE OR REPLACE FUNCTION public.draw_raffle_winners(p_raffle_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_raffle public.raffles%ROWTYPE;
  v_pool integer;
  v_target integer;
  v_offset integer;
  v_winner record;
  v_winners jsonb := '[]'::jsonb;
  i integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sessão necessária' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_raffle FROM public.raffles WHERE id = p_raffle_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sorteio não encontrado';
  END IF;
  IF v_raffle.business_user_id IS DISTINCT FROM v_uid AND NOT public.bateu_is_staff(v_uid) THEN
    RAISE EXCEPTION 'Sem permissão para sortear este sorteio' USING ERRCODE = '42501';
  END IF;
  IF v_raffle.status <> 'active' THEN
    RAISE EXCEPTION 'Só um sorteio activo pode ser sorteado (estado: %)', v_raffle.status;
  END IF;
  IF EXISTS (SELECT 1 FROM public.participants WHERE raffle_id = p_raffle_id AND status = 'winner') THEN
    RAISE EXCEPTION 'Este sorteio já tem vencedor';
  END IF;

  SELECT count(*) INTO v_pool FROM public.participants
  WHERE raffle_id = p_raffle_id AND status = 'active'
    AND payment_status IN ('paid', 'completed', 'approved');
  IF v_pool = 0 THEN
    RAISE EXCEPTION 'Nenhum bilhete pago para sortear';
  END IF;

  PERFORM set_config('bateu.trusted_write', 'on', true);
  v_target := LEAST(GREATEST(COALESCE(v_raffle.max_winners, 1), 1), v_pool);

  FOR i IN 1..v_target LOOP
    v_offset := (('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))::bit(48)::bigint
                 % (v_pool - i + 1))::integer;
    SELECT id, user_id, ticket_number INTO v_winner
    FROM public.participants
    WHERE raffle_id = p_raffle_id AND status = 'active'
      AND payment_status IN ('paid', 'completed', 'approved')
    ORDER BY ticket_number
    OFFSET v_offset LIMIT 1;

    UPDATE public.participants SET status = 'winner' WHERE id = v_winner.id;
    INSERT INTO public.luck_points (user_id, points, action, description, raffle_id)
    VALUES (v_winner.user_id, 500, 'bonus', 'Vencedor do sorteio: ' || v_raffle.title, p_raffle_id);
    INSERT INTO public.notifications (user_id, title, message, type, raffle_id)
    VALUES (v_winner.user_id, 'Parabéns, ganhaste!',
            'O teu bilhete #' || v_winner.ticket_number || ' ganhou o sorteio "' || v_raffle.title || '".',
            'winner', p_raffle_id);
    v_winners := v_winners || jsonb_build_object(
      'participant_id', v_winner.id,
      'user_id', v_winner.user_id,
      'ticket_number', v_winner.ticket_number
    );
  END LOOP;

  UPDATE public.raffles SET status = 'completed' WHERE id = p_raffle_id;
  PERFORM set_config('bateu.trusted_write', '', true);

  RETURN jsonb_build_object('ok', true, 'pool', v_pool, 'winners', v_winners);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.draw_raffle_winners(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.draw_raffle_winners(uuid) TO authenticated, service_role;

-- ─── 5. Pontos de sorte, recompensas e convites ──────────────────────────
-- luck_points/redeemed_rewards/referrals aceitavam INSERT directo com
-- qualquer valor. Agora só funções com regras fixas escrevem.
DROP POLICY IF EXISTS "Authenticated users insert own points" ON public.luck_points;
REVOKE INSERT, UPDATE, DELETE ON public.luck_points FROM anon, authenticated;

DROP POLICY IF EXISTS "Users can redeem rewards" ON public.redeemed_rewards;
REVOKE INSERT, UPDATE, DELETE ON public.redeemed_rewards FROM anon, authenticated;

DROP POLICY IF EXISTS "System can insert referrals" ON public.referrals;
REVOKE INSERT, UPDATE, DELETE ON public.referrals FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.redeem_reward(p_reward_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_reward public.rewards%ROWTYPE;
  v_balance bigint;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_authenticated');
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('luck_points:' || v_uid::text));

  SELECT * INTO v_reward FROM public.rewards WHERE id = p_reward_id AND is_active = true;
  IF NOT FOUND OR v_reward.points_cost <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'reward_unavailable');
  END IF;

  SELECT COALESCE(SUM(points), 0) INTO v_balance FROM public.luck_points WHERE user_id = v_uid;
  IF v_balance < v_reward.points_cost THEN
    RETURN jsonb_build_object('ok', false, 'error', 'insufficient_points',
                              'balance', v_balance, 'cost', v_reward.points_cost);
  END IF;

  INSERT INTO public.redeemed_rewards (user_id, reward_id, points_spent)
  VALUES (v_uid, v_reward.id, v_reward.points_cost);
  INSERT INTO public.luck_points (user_id, points, action, description)
  VALUES (v_uid, -v_reward.points_cost, 'redeem', 'Resgatou: ' || v_reward.title);

  RETURN jsonb_build_object('ok', true, 'cost', v_reward.points_cost,
                            'balance', v_balance - v_reward.points_cost);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.redeem_reward(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_reward(uuid) TO authenticated;

-- Um convite por conta nova (até 7 dias após o registo), 50 pontos a cada lado.
CREATE OR REPLACE FUNCTION public.claim_referral(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_referrer uuid;
  v_created timestamptz;
  v_code text := left(btrim(COALESCE(p_code, '')), 64);
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_authenticated');
  END IF;
  IF v_code = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_code');
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('referral:' || v_uid::text));

  SELECT created_at INTO v_created FROM auth.users WHERE id = v_uid;
  IF v_created IS NULL OR v_created < now() - interval '7 days' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'account_too_old');
  END IF;
  IF EXISTS (SELECT 1 FROM public.referrals WHERE referred_id = v_uid) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'already_referred');
  END IF;

  SELECT user_id INTO v_referrer FROM public.profiles WHERE referral_code = v_code LIMIT 1;
  IF v_referrer IS NULL OR v_referrer = v_uid THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_code');
  END IF;

  INSERT INTO public.referrals (referrer_id, referred_id, referral_code, points_awarded)
  VALUES (v_referrer, v_uid, v_code, 50);
  INSERT INTO public.luck_points (user_id, points, action, description) VALUES
    (v_referrer, 50, 'referral', 'Amigo convidado registou-se na plataforma'),
    (v_uid, 50, 'referral_bonus', 'Bónus de registo por convite de amigo');

  RETURN jsonb_build_object('ok', true, 'points', 50);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.claim_referral(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_referral(text) TO authenticated;

-- Pontos das missões sociais: uma vez por sorteio, calculados no servidor a
-- partir da participação gravada e limitados ao número de missões do sorteio.
CREATE OR REPLACE FUNCTION public.award_social_entry_points(p_entry_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_entry public.social_raffle_entries%ROWTYPE;
  v_raffle public.raffles%ROWTYPE;
  v_actions integer;
  v_done integer;
  v_proofs integer;
  v_points integer;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_authenticated');
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('luck_points:' || v_uid::text));

  SELECT * INTO v_entry FROM public.social_raffle_entries WHERE id = p_entry_id AND user_id = v_uid;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'entry_not_found');
  END IF;
  SELECT * INTO v_raffle FROM public.raffles WHERE id = v_entry.raffle_id;
  IF NOT FOUND OR v_raffle.status <> 'active' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_active');
  END IF;
  IF EXISTS (SELECT 1 FROM public.luck_points
             WHERE user_id = v_uid AND raffle_id = v_entry.raffle_id AND action = 'social_engagement') THEN
    RETURN jsonb_build_object('ok', true, 'points', 0, 'already_awarded', true);
  END IF;

  -- Missões e provas são declaradas pelo participante; o tecto por sorteio
  -- (uma vez, no máximo 10 missões = 150 pontos) limita o que se pode ganhar.
  v_actions := LEAST(CASE WHEN jsonb_typeof(v_raffle.social_actions) = 'array'
                          THEN jsonb_array_length(v_raffle.social_actions) ELSE 0 END, 10);
  v_done := CASE WHEN jsonb_typeof(v_entry.missions_completed) = 'array'
                 THEN jsonb_array_length(v_entry.missions_completed) ELSE 0 END;
  v_proofs := CASE WHEN jsonb_typeof(v_entry.proofs) = 'array'
                   THEN jsonb_array_length(v_entry.proofs) ELSE 0 END;
  IF v_actions = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'no_missions');
  END IF;

  v_points := CASE WHEN v_done >= v_actions THEN 50 ELSE 25 END
              + 10 * LEAST(v_proofs, v_actions);

  INSERT INTO public.luck_points (user_id, points, action, description, raffle_id)
  VALUES (v_uid, v_points, 'social_engagement',
          'Missões sociais do sorteio: ' || v_raffle.title, v_entry.raffle_id);

  RETURN jsonb_build_object('ok', true, 'points', v_points);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.award_social_entry_points(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_social_entry_points(uuid) TO authenticated;

-- ─── 6. Roda da sorte: as sessões (prémios) só nascem na edge function ───
DO $$
BEGIN
  IF to_regclass('public.spin_wheel_sessions') IS NOT NULL THEN
    DROP POLICY IF EXISTS "User insert own spin sessions" ON public.spin_wheel_sessions;
    DROP POLICY IF EXISTS "Users can create spin sessions" ON public.spin_wheel_sessions;
    REVOKE INSERT, UPDATE, DELETE ON public.spin_wheel_sessions FROM anon, authenticated;
  END IF;
END $$;

-- ─── 7. Storage ──────────────────────────────────────────────────────────
-- contest-media e white-label-logos aceitavam upload/overwrite em qualquer
-- caminho; alienacao-assets e user-stories-video deixavam apagar ficheiros
-- de outras pessoas.
DROP POLICY IF EXISTS "Allow authenticated uploads to contest-media" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated updates to contest-media" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads to white-label-logos" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated updates to white-label-logos" ON storage.objects;

-- Participações em <uid>/…; capas e patrocinadores em covers|sponsors|admin-covers/<uid>/….
DROP POLICY IF EXISTS "Users can upload own contest media" ON storage.objects;
CREATE POLICY "Users can upload own contest media" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'contest-media' AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR ((storage.foldername(name))[1] IN ('covers', 'sponsors')
        AND (storage.foldername(name))[2] = auth.uid()::text)
    OR ((storage.foldername(name))[1] = 'admin-covers'
        AND (storage.foldername(name))[2] = auth.uid()::text
        AND public.bateu_is_staff(auth.uid()))
  ));

-- O painel do CEO regional grava logótipos em <region_id>/…
DROP POLICY IF EXISTS "Staff manage white-label logos" ON storage.objects;
-- Admins em todo o bucket; um gestor regional só nas pastas das suas regiões ({region_id}/…, por
-- region_ids ou pela tabela region_managers, como em is_regional_manager_for_region) ou na própria.
CREATE POLICY "Staff manage white-label logos" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'white-label-logos' AND (
    EXISTS (SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid() AND ur.role IN ('admin', 'superadmin'))
    OR EXISTS (SELECT 1 FROM public.user_roles ur JOIN public.regional_managers rm ON rm.user_id = ur.user_id
               WHERE ur.user_id = auth.uid() AND ur.role = 'regional_manager' AND rm.is_active
                 AND ((storage.foldername(name))[1] = ANY (rm.region_ids::text[])
                      OR EXISTS (SELECT 1 FROM public.region_managers j
                                 WHERE j.manager_id = rm.id AND j.region_id::text = (storage.foldername(name))[1])
                      OR (storage.foldername(name))[1] = auth.uid()::text))))
  WITH CHECK (bucket_id = 'white-label-logos' AND (
    EXISTS (SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid() AND ur.role IN ('admin', 'superadmin'))
    OR EXISTS (SELECT 1 FROM public.user_roles ur JOIN public.regional_managers rm ON rm.user_id = ur.user_id
               WHERE ur.user_id = auth.uid() AND ur.role = 'regional_manager' AND rm.is_active
                 AND ((storage.foldername(name))[1] = ANY (rm.region_ids::text[])
                      OR EXISTS (SELECT 1 FROM public.region_managers j
                                 WHERE j.manager_id = rm.id AND j.region_id::text = (storage.foldername(name))[1])
                      OR (storage.foldername(name))[1] = auth.uid()::text))));

DROP POLICY IF EXISTS "alienacao_delete_storage" ON storage.objects;
CREATE POLICY "alienacao_delete_storage" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'alienacao-assets' AND (owner = auth.uid() OR public.bateu_is_staff(auth.uid())));

DROP POLICY IF EXISTS "stories_video_upload" ON storage.objects;
CREATE POLICY "stories_video_upload" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'user-stories-video' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "stories_video_delete" ON storage.objects;
CREATE POLICY "stories_video_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'user-stories-video'
         AND ((storage.foldername(name))[1] = auth.uid()::text OR public.bateu_is_staff(auth.uid())));

-- Comprovativos sociais são privados (o cliente já usa URLs assinados).
UPDATE storage.buckets SET public = false WHERE id = 'social-proofs';
DROP POLICY IF EXISTS "Business owners can view participant proofs" ON storage.objects;
CREATE POLICY "Business owners can view participant proofs" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'social-proofs' AND EXISTS (
    SELECT 1 FROM public.raffles r
    WHERE r.id::text = (storage.foldername(name))[2] AND r.business_user_id = auth.uid()));

-- ─── 8. Migrações pendentes (carteiras, e-sports, batalhas, palpites…) ───
-- Estas tabelas/funções não existem na base actual. Se uma migração antiga
-- for aplicada, voltar a correr este ficheiro neutraliza o que é perigoso.
DO $$
DECLARE
  r record;
BEGIN
  -- Políticas "qualquer sessão escreve tudo" (FOR ALL USING auth.uid() IS NOT NULL).
  FOR r IN
    SELECT schemaname, tablename, policyname FROM pg_policies
    WHERE schemaname = 'public' AND cmd = 'ALL'
      AND regexp_replace(COALESCE(qual, ''), '[\s()]', '', 'g') = 'auth.uidISNOTNULL'
  LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
  END LOOP;

  -- Saldo real e movimentos: só leitura do próprio; escrita por RPC/servidor.
  IF to_regclass('public.wallets') IS NOT NULL THEN
    DROP POLICY IF EXISTS wallets_user_insert ON public.wallets;
    DROP POLICY IF EXISTS wallets_user_update ON public.wallets;
    REVOKE INSERT, UPDATE, DELETE ON public.wallets FROM anon, authenticated;
  END IF;
  IF to_regclass('public.wallet_transactions') IS NOT NULL THEN
    DROP POLICY IF EXISTS wt_user_insert ON public.wallet_transactions;
    REVOKE INSERT, UPDATE, DELETE ON public.wallet_transactions FROM anon, authenticated;
    DROP POLICY IF EXISTS wt_owner_read ON public.wallet_transactions;
    CREATE POLICY wt_owner_read ON public.wallet_transactions
      FOR SELECT TO authenticated USING (user_id = auth.uid());
  END IF;
  IF to_regclass('public.user_wallets') IS NOT NULL THEN
    REVOKE INSERT, UPDATE, DELETE ON public.user_wallets FROM anon, authenticated;
    DROP POLICY IF EXISTS uw_owner_read ON public.user_wallets;
    CREATE POLICY uw_owner_read ON public.user_wallets
      FOR SELECT TO authenticated USING (user_id = auth.uid());
  END IF;
  IF to_regclass('public.deposit_requests') IS NOT NULL THEN
    DROP POLICY IF EXISTS dr_user_all ON public.deposit_requests;
    DROP POLICY IF EXISTS dr_owner_read ON public.deposit_requests;
    CREATE POLICY dr_owner_read ON public.deposit_requests
      FOR SELECT TO authenticated USING (user_id = auth.uid());
    DROP POLICY IF EXISTS dr_owner_insert_pending ON public.deposit_requests;
    CREATE POLICY dr_owner_insert_pending ON public.deposit_requests
      FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND status = 'pending');
    REVOKE UPDATE, DELETE ON public.deposit_requests FROM anon, authenticated;
  END IF;
  IF to_regclass('public.withdrawal_requests') IS NOT NULL THEN
    DROP POLICY IF EXISTS wr_user_all ON public.withdrawal_requests;
    DROP POLICY IF EXISTS wr_owner_read ON public.withdrawal_requests;
    CREATE POLICY wr_owner_read ON public.withdrawal_requests
      FOR SELECT TO authenticated USING (user_id = auth.uid());
    REVOKE INSERT, UPDATE, DELETE ON public.withdrawal_requests FROM anon, authenticated;
  END IF;
  IF to_regclass('public.stripe_payments') IS NOT NULL THEN
    DROP POLICY IF EXISTS sp_user_insert ON public.stripe_payments;
    DROP POLICY IF EXISTS sp_user_update ON public.stripe_payments;
    REVOKE INSERT, UPDATE, DELETE ON public.stripe_payments FROM anon, authenticated;
  END IF;
  IF to_regclass('public.user_battles') IS NOT NULL THEN
    DROP POLICY IF EXISTS ub_participant_update ON public.user_battles;
  END IF;
  IF to_regclass('public.company_subscriptions') IS NOT NULL THEN
    DROP POLICY IF EXISTS company_subscriptions_insert_own ON public.company_subscriptions;
    DROP POLICY IF EXISTS company_subscriptions_update_own ON public.company_subscriptions;
    REVOKE INSERT, UPDATE, DELETE ON public.company_subscriptions FROM anon, authenticated;
  END IF;
  IF to_regclass('public.tournament_standings') IS NOT NULL THEN
    DROP POLICY IF EXISTS ts_owner_write ON public.tournament_standings;
    REVOKE INSERT, UPDATE, DELETE ON public.tournament_standings FROM anon, authenticated;
  END IF;
  -- Palpites: o cliente escolhia kickoff_at e a aposta era opcional.
  -- Fica desligado até existir uma RPC que cobre a aposta no servidor.
  IF to_regclass('public.sport_predictions') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Users insert own sport predictions" ON public.sport_predictions;
    REVOKE INSERT, UPDATE, DELETE ON public.sport_predictions FROM anon, authenticated;
  END IF;
  IF to_regclass('public.esport_bets') IS NOT NULL THEN
    REVOKE UPDATE ON public.esport_bets FROM anon, authenticated;
  END IF;
  IF to_regclass('public.live_tips') IS NOT NULL THEN
    REVOKE UPDATE, DELETE ON public.live_tips FROM anon, authenticated;
  END IF;

  -- Tabelas criadas sem RLS.
  IF to_regclass('public.vouchers') IS NOT NULL THEN
    ALTER TABLE public.vouchers ENABLE ROW LEVEL SECURITY;
    REVOKE INSERT, UPDATE, DELETE ON public.vouchers FROM anon, authenticated;
  END IF;
  IF to_regclass('public.voucher_redemptions') IS NOT NULL THEN
    ALTER TABLE public.voucher_redemptions ENABLE ROW LEVEL SECURITY;
  END IF;
  IF to_regclass('public.spin_wheel_leaderboard') IS NOT NULL THEN
    ALTER TABLE public.spin_wheel_leaderboard ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Leaderboard is public" ON public.spin_wheel_leaderboard;
    CREATE POLICY "Leaderboard is public" ON public.spin_wheel_leaderboard FOR SELECT USING (true);
    REVOKE INSERT, UPDATE, DELETE ON public.spin_wheel_leaderboard FROM anon, authenticated;
  END IF;
  IF to_regclass('public.creator_levels') IS NOT NULL THEN
    ALTER TABLE public.creator_levels ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Creator levels are public" ON public.creator_levels;
    CREATE POLICY "Creator levels are public" ON public.creator_levels FOR SELECT USING (true);
    REVOKE INSERT, UPDATE, DELETE ON public.creator_levels FROM anon, authenticated;
  END IF;

  -- Funções SECURITY DEFINER que criam dinheiro/pontos ou agem em nome de
  -- qualquer user_id sem verificar o chamador. Ficam só para o servidor.
  FOR r IN
    SELECT p.oid::regprocedure AS sig FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname IN (
      'exchange_world_points', 'create_battle', 'accept_battle', 'settle_battle', 'cancel_battle',
      'add_tournament_points', 'award_creator_xp', 'alienacao_create_lease', 'increment_voucher_uses',
      'reset_daily_spin_wheel_wins', 'get_or_create_wallet', 'claim_daily_reward',
      'world_steal_voucher'
    )
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
  END LOOP;
END $$;

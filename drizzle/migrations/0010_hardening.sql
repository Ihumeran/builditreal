-- 0010_hardening.sql
-- Launch hardening: guarded free AI, idempotent refunds for failed charged
-- attempts, signup review enforcement, referral INSERT fix, stale video-job
-- expiry, community privacy fixes, Build Shorts kudos, ecosystem amounts.
--
-- PREREQUISITE before applying: Supabase Auth email confirmations must be
-- ON (Dashboard -> Authentication -> Providers -> Email -> "Confirm email"),
-- otherwise unconfirmed password accounts will be blocked from spending
-- trial credits by spend_builder_credit / begin_drop_job below. OAuth and
-- confirmed accounts are unaffected. Free tools, workspace and profiles
-- keep working for unconfirmed accounts.

-- ---------------------------------------------------------------------------
-- Signup anti-abuse: review status + browser-profile hash
-- ---------------------------------------------------------------------------
ALTER TABLE public.signup_checks
  ADD COLUMN IF NOT EXISTS signals_hash text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'clear'
    CHECK (status IN ('clear', 'review')),
  ADD COLUMN IF NOT EXISTS review_reason text;
CREATE INDEX IF NOT EXISTS signup_checks_network_hash_idx ON public.signup_checks (network_hash);
CREATE INDEX IF NOT EXISTS signup_checks_device_hash_idx ON public.signup_checks (device_hash);
CREATE INDEX IF NOT EXISTS signup_checks_signals_hash_idx ON public.signup_checks (signals_hash)
  WHERE signals_hash <> '';

-- ---------------------------------------------------------------------------
-- Guarded free AI: rate-limited ledger for Idea Giver / Researcher
-- ---------------------------------------------------------------------------
CREATE TABLE public.free_ai_calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  tool text NOT NULL CHECK (tool IN ('idea', 'research')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX free_ai_calls_user_created_idx ON public.free_ai_calls (user_id, created_at);
GRANT ALL ON public.free_ai_calls TO service_role;
ALTER TABLE public.free_ai_calls ENABLE ROW LEVEL SECURITY;
-- No authenticated policies: only the SECURITY DEFINER function below and
-- service_role can touch this table.

CREATE OR REPLACE FUNCTION public.begin_free_ai_call(tool_name text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF tool_name NOT IN ('idea', 'research') THEN RAISE EXCEPTION 'Unknown free AI tool'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(auth.uid()::text));
  DELETE FROM public.free_ai_calls
    WHERE user_id = auth.uid() AND created_at < now() - interval '48 hours';
  IF (SELECT count(*) FROM public.free_ai_calls
        WHERE user_id = auth.uid() AND created_at > now() - interval '24 hours') >= 15 THEN
    RAISE EXCEPTION 'Free AI limit reached for today';
  END IF;
  INSERT INTO public.free_ai_calls (user_id, tool) VALUES (auth.uid(), tool_name);
END $$;
REVOKE ALL ON FUNCTION public.begin_free_ai_call(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.begin_free_ai_call(text) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Credit refunds: idempotent, service_role only (clients cannot mint credit)
-- ---------------------------------------------------------------------------
ALTER TABLE public.credit_events ADD COLUMN IF NOT EXISTS refunded_at timestamptz;
ALTER TABLE public.drop_jobs ADD COLUMN IF NOT EXISTS refunded_at timestamptz;

CREATE OR REPLACE FUNCTION public.refund_credit_event(event_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ev public.credit_events;
BEGIN
  SELECT * INTO ev FROM public.credit_events WHERE id = event_id FOR UPDATE;
  IF ev.id IS NULL OR ev.refunded_at IS NOT NULL OR ev.amount >= 0 THEN
    RETURN false;
  END IF;
  IF ev.created_at < now() - interval '1 hour' THEN
    RETURN false;
  END IF;
  UPDATE public.credit_events SET refunded_at = now() WHERE id = event_id;
  UPDATE public.builder_wallets SET balance = balance - ev.amount WHERE user_id = ev.user_id;
  INSERT INTO public.credit_events (user_id, amount, reason)
    VALUES (ev.user_id, -ev.amount, 'Refund: ' || ev.reason);
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.refund_credit_event(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_credit_event(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.refund_drop_job(job_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE job public.drop_jobs; cost integer;
BEGIN
  SELECT * INTO job FROM public.drop_jobs WHERE id = job_id FOR UPDATE;
  IF job.id IS NULL OR job.refunded_at IS NOT NULL OR job.status = 'ready' THEN
    RETURN false;
  END IF;
  cost := CASE job.kind WHEN 'cad' THEN 5 WHEN 'video' THEN 5 ELSE 3 END;
  UPDATE public.drop_jobs SET refunded_at = now() WHERE id = job_id;
  UPDATE public.builder_wallets SET balance = balance + cost WHERE user_id = job.user_id;
  IF NOT FOUND THEN
    INSERT INTO public.builder_wallets (user_id, balance) VALUES (job.user_id, cost)
    ON CONFLICT (user_id) DO UPDATE SET balance = builder_wallets.balance + cost;
  END IF;
  INSERT INTO public.credit_events (user_id, amount, reason)
    VALUES (job.user_id, cost, 'Refund: Monthly Drop ' || job.kind);
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.refund_drop_job(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_drop_job(uuid) TO service_role;

-- ---------------------------------------------------------------------------
-- Paid AI credits: return the ledger event id, enforce confirmed email and
-- signup-review gates before debiting.
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.spend_builder_credit(text);
CREATE FUNCTION public.spend_builder_credit(tool_name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE event_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF tool_name NOT IN ('spec', 'coach', 'planner', 'jarvis') THEN RAISE EXCEPTION 'Unknown credit tool'; END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'Email not confirmed';
  END IF;
  IF EXISTS (SELECT 1 FROM public.signup_checks WHERE user_id = auth.uid() AND status = 'review') THEN
    RAISE EXCEPTION 'Account under review';
  END IF;
  UPDATE public.builder_wallets SET balance = balance - 1
    WHERE user_id = auth.uid() AND balance >= 1
      AND (plan <> 'Free' OR trial_started_at > now() - interval '7 days');
  IF NOT FOUND THEN RAISE EXCEPTION 'Trial expired or insufficient credits'; END IF;
  INSERT INTO public.credit_events (user_id, amount, reason)
    VALUES (auth.uid(), -1, tool_name) RETURNING id INTO event_id;
  RETURN event_id;
END $$;
REVOKE ALL ON FUNCTION public.spend_builder_credit(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.spend_builder_credit(text) TO authenticated;

-- ---------------------------------------------------------------------------
-- Drop jobs: same gates, plus stale video jobs expire instead of blocking
-- the user forever.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.begin_drop_job(job_kind text, job_prompt text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cost integer;
  new_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF job_kind NOT IN ('cad', 'video', 'science') THEN RAISE EXCEPTION 'Unknown Monthly Drop'; END IF;
  IF length(job_prompt) < 1 OR length(job_prompt) > 4000 THEN RAISE EXCEPTION 'Prompt must be between 1 and 4000 characters'; END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'Email not confirmed';
  END IF;
  IF EXISTS (SELECT 1 FROM public.signup_checks WHERE user_id = auth.uid() AND status = 'review') THEN
    RAISE EXCEPTION 'Account under review';
  END IF;
  cost := CASE job_kind WHEN 'cad' THEN 5 WHEN 'video' THEN 5 ELSE 3 END;
  PERFORM pg_advisory_xact_lock(hashtext(auth.uid()::text));
  INSERT INTO public.builder_wallets(user_id) VALUES(auth.uid()) ON CONFLICT DO NOTHING;
  -- Expire abandoned video jobs (never polled, or stuck in 'saving') so one
  -- dead job cannot block every future video attempt.
  UPDATE public.drop_jobs
    SET status = 'failed',
        error = 'Video job expired before completion. Start a new attempt when ready.',
        updated_at = now()
    WHERE user_id = auth.uid() AND kind = 'video'
      AND status IN ('queued', 'in_progress', 'saving')
      AND updated_at < now() - interval '30 minutes';
  IF job_kind = 'video' AND EXISTS (
    SELECT 1 FROM public.drop_jobs
    WHERE user_id = auth.uid() AND kind = 'video' AND status IN ('queued','in_progress','saving')
  ) THEN
    RAISE EXCEPTION 'Finish your active video before starting another';
  END IF;
  UPDATE public.builder_wallets
  SET balance = balance - cost
  WHERE user_id = auth.uid() AND balance >= cost
    AND (plan <> 'Free' OR trial_started_at > now() - interval '7 days');
  IF NOT FOUND THEN RAISE EXCEPTION 'Trial expired or insufficient credits'; END IF;
  INSERT INTO public.credit_events(user_id,amount,reason)
  VALUES(auth.uid(),-cost,'Monthly Drop: ' || job_kind);
  INSERT INTO public.drop_reservations(user_id,drop_id)
  VALUES(auth.uid(),CASE WHEN job_kind = 'science' THEN 'science' ELSE 'creation' END)
  ON CONFLICT DO NOTHING;
  INSERT INTO public.drop_jobs(user_id,kind,prompt)
  VALUES(auth.uid(),job_kind,job_prompt) RETURNING id INTO new_id;
  RETURN new_id;
END;
$$;
REVOKE ALL ON FUNCTION public.begin_drop_job(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.begin_drop_job(text,text) TO authenticated,service_role;

-- ---------------------------------------------------------------------------
-- Referrals: also verify when the invitee's first milestone is INSERTed
-- already done; skip unconfirmed / under-review invitees.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.verify_builder_referral()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inviter uuid; n integer;
BEGIN
  IF NEW.done THEN
    IF NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = NEW.user_id AND u.email_confirmed_at IS NOT NULL) THEN
      RETURN NEW;
    END IF;
    IF EXISTS (SELECT 1 FROM public.signup_checks WHERE user_id = NEW.user_id AND status = 'review') THEN
      RETURN NEW;
    END IF;
    SELECT inviter_id INTO inviter FROM builder_referrals WHERE invitee_id = NEW.user_id AND verified_at IS NULL FOR UPDATE;
    IF inviter IS NOT NULL THEN
      UPDATE builder_referrals SET verified_at = now() WHERE invitee_id = NEW.user_id;
      PERFORM 1 FROM builder_wallets WHERE user_id = inviter FOR UPDATE;
      SELECT count(*) INTO n FROM builder_referrals WHERE inviter_id = inviter AND verified_at IS NOT NULL;
      IF n % 4 = 0 THEN
        UPDATE builder_wallets SET balance = balance + 10 WHERE user_id = inviter;
        INSERT INTO credit_events(user_id,amount,reason) VALUES(inviter,10,'4 verified active invitees');
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS verify_active_referral ON public.milestones;
CREATE TRIGGER verify_active_referral AFTER INSERT OR UPDATE OF done ON public.milestones
  FOR EACH ROW EXECUTE FUNCTION public.verify_builder_referral();
REVOKE EXECUTE ON FUNCTION public.verify_builder_referral() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Milestone completion: certificate + automatic Build Shorts moment
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.after_milestone_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE remaining int; total int; inserted int;
BEGIN
  IF NEW.done AND (TG_OP = 'INSERT' OR NOT OLD.done) THEN
    INSERT INTO public.activity_days (user_id, day) VALUES (NEW.user_id, (now() AT TIME ZONE 'utc')::date)
      ON CONFLICT DO NOTHING;
  END IF;
  SELECT count(*), count(*) FILTER (WHERE NOT done) INTO total, remaining
    FROM public.milestones WHERE project_id = NEW.project_id;
  IF total > 0 AND remaining = 0 THEN
    INSERT INTO public.certificates (user_id, project_id, project_title, recipient_name)
      SELECT p.user_id, p.id, p.title, coalesce((SELECT display_name FROM public.profiles WHERE id = p.user_id), '')
      FROM public.projects p WHERE p.id = NEW.project_id
      ON CONFLICT (project_id) DO NOTHING;
    GET DIAGNOSTICS inserted = ROW_COUNT;
    IF inserted > 0 THEN
      INSERT INTO public.build_posts (user_id, author_name, title, body, channel, project_id)
      SELECT p.user_id,
             coalesce(nullif((SELECT display_name FROM public.profiles WHERE id = p.user_id), ''), 'Builder'),
             'Completed: ' || p.title,
             'Every milestone is done and a certificate has been issued. Proof over promises.',
             'Milestone moments', p.id
        FROM public.projects p WHERE p.id = NEW.project_id;
    END IF;
  END IF;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.after_milestone_change() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Privacy fixes
-- ---------------------------------------------------------------------------
-- Hibernated builders must leave the public directory too.
CREATE OR REPLACE FUNCTION public.builder_directory()
RETURNS TABLE(user_id uuid, display_name text, bio text, stack text, building text, helps text, looking_for text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.user_id, p.display_name, s.bio, s.stack, s.building, s.helps, s.looking_for
  FROM builder_settings s JOIN profiles p ON p.id = s.user_id
  WHERE s.public_profile = true AND NOT s.hibernate
$$;
REVOKE ALL ON FUNCTION public.builder_directory() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.builder_directory() TO anon, authenticated;

-- Post author names always come from the author's profile, never the client.
CREATE OR REPLACE FUNCTION public.force_post_author_name()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.author_name := coalesce(
    nullif((SELECT display_name FROM public.profiles WHERE id = NEW.user_id), ''), 'Builder');
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.force_post_author_name() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER force_build_post_author BEFORE INSERT ON public.build_posts
  FOR EACH ROW EXECUTE FUNCTION public.force_post_author_name();

-- Build Shorts media follows post visibility: author, public builders, or
-- teammates on the linked project.
DROP POLICY IF EXISTS "private evidence read" ON storage.objects;
CREATE POLICY "private evidence read" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'build-evidence' AND (
    (storage.foldername(name))[1] = (auth.uid())::text
    OR EXISTS (SELECT 1 FROM public.build_entries e WHERE e.file_path = objects.name AND public.can_access_build(e.project_id))
    OR EXISTS (SELECT 1 FROM public.build_posts bp WHERE bp.media_path = objects.name AND (
         bp.user_id = auth.uid()
         OR public.is_public_builder(bp.user_id)
         OR (bp.project_id IS NOT NULL AND public.can_access_build(bp.project_id))
       ))
  )
);

-- ---------------------------------------------------------------------------
-- Build Shorts kudos ("Sparks") feeding Creator Awards / Project of the Month
-- ---------------------------------------------------------------------------
CREATE TABLE public.post_votes (
  post_id uuid NOT NULL REFERENCES public.build_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.post_votes TO authenticated;
GRANT ALL ON public.post_votes TO service_role;
ALTER TABLE public.post_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own votes" ON public.post_votes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "cast own vote" ON public.post_votes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "remove own vote" ON public.post_votes FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE FUNCTION public.post_kudos()
RETURNS TABLE(post_id uuid, kudos bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT v.post_id, count(*)::bigint FROM public.post_votes v GROUP BY v.post_id
$$;
REVOKE ALL ON FUNCTION public.post_kudos() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.post_kudos() TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Ecosystem: sponsor amounts (10% platform fee tracked at review time) and
-- talent scouting inquiries
-- ---------------------------------------------------------------------------
ALTER TABLE public.ecosystem_requests
  ADD COLUMN IF NOT EXISTS amount_usd numeric(10,2)
  CHECK (amount_usd IS NULL OR (amount_usd >= 0 AND amount_usd <= 1000000));
ALTER TABLE public.ecosystem_requests DROP CONSTRAINT IF EXISTS ecosystem_requests_kind_check;
ALTER TABLE public.ecosystem_requests ADD CONSTRAINT ecosystem_requests_kind_check
  CHECK (kind IN ('sponsor', 'defense', 'template', 'parts', 'scouting'));

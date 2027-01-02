-- 0012_clerk_auth.sql
-- Migrate identity from Supabase Auth to Clerk.
--
-- Clerk session/JWT-template tokens carry the stable user id in `sub`
-- (text, e.g. "user_…"). Supabase is configured with Clerk as a
-- third-party auth provider, so `auth.jwt()` returns Clerk claims.
-- All user-id columns become text; policies/RPCs resolve the caller via
-- public.app_user_id() (JWT sub) instead of auth.uid().
--
-- Email verification: the Clerk JWT template named "supabase" MUST
-- include an `email_verified` boolean claim (and ideally `email`).
-- Gates fail closed ("Email not confirmed") when the claim is absent.
--
-- PREREQUISITE: configure Clerk as third-party auth in the Supabase
-- dashboard and the "supabase" JWT template in Clerk before sending
-- real user traffic. The app degrades cleanly until then.
--
-- This migration is safe because Mmaaz holds no user data yet
-- (seeded problems/hackathons only, which have no user references).

-- ---------------------------------------------------------------------------
-- Identity helpers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.app_user_id()
RETURNS text LANGUAGE sql STABLE AS $$
  SELECT auth.jwt() ->> 'sub'
$$;
REVOKE ALL ON FUNCTION public.app_user_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_user_id() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.app_email_verified()
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN auth.jwt() ->> 'email_verified' IN ('true', 't', '1') THEN true ELSE false END
$$;
REVOKE ALL ON FUNCTION public.app_email_verified() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_email_verified() TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Remove Supabase-Auth-coupled triggers/functions and FKs to auth.users
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS designated_owner_verified ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.assign_designated_owner();
ALTER TABLE public.profiles DROP CONSTRAINT profiles_id_fkey;
ALTER TABLE public.user_roles DROP CONSTRAINT user_roles_user_id_fkey;

-- ---------------------------------------------------------------------------
-- Drop every policy (public + storage); recreated below with text identity
-- ---------------------------------------------------------------------------
DO $$
DECLARE pol record;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname FROM pg_policies
    WHERE schemaname IN ('public', 'storage')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- Functions whose signatures change (uuid user id -> text user id)
DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role);
DROP FUNCTION IF EXISTS public.is_public_builder(uuid);
DROP FUNCTION IF EXISTS public.builder_directory();
DROP FUNCTION IF EXISTS public.build_team(uuid);

-- ---------------------------------------------------------------------------
-- Convert user-id columns uuid -> text (Clerk sub)
-- ---------------------------------------------------------------------------
ALTER TABLE public.projects ALTER COLUMN user_id DROP DEFAULT;
ALTER TABLE public.milestones ALTER COLUMN user_id DROP DEFAULT;
ALTER TABLE public.build_entries ALTER COLUMN user_id DROP DEFAULT;
ALTER TABLE public.build_posts ALTER COLUMN user_id DROP DEFAULT;
ALTER TABLE public.builder_follows ALTER COLUMN user_id DROP DEFAULT;
ALTER TABLE public.drop_jobs ALTER COLUMN user_id DROP DEFAULT;
ALTER TABLE public.ecosystem_requests ALTER COLUMN user_id DROP DEFAULT;
ALTER TABLE public.builder_challenges ALTER COLUMN user_id DROP DEFAULT;
ALTER TABLE public.post_votes ALTER COLUMN user_id DROP DEFAULT;
ALTER TABLE public.plan_waitlist ALTER COLUMN user_id DROP DEFAULT;
ALTER TABLE public.builder_follows DROP CONSTRAINT IF EXISTS builder_follows_check;
ALTER TABLE public.builder_referrals DROP CONSTRAINT IF EXISTS builder_referrals_check;

ALTER TABLE public.projects ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.milestones ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.activity_days ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.certificates ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.profiles ALTER COLUMN id TYPE text USING id::text;
ALTER TABLE public.builder_settings ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.project_members ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.build_entries ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.build_posts ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.builder_follows ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.builder_follows ALTER COLUMN following_id TYPE text USING following_id::text;
ALTER TABLE public.builder_wallets ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.credit_events ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.builder_referrals ALTER COLUMN invitee_id TYPE text USING invitee_id::text;
ALTER TABLE public.builder_referrals ALTER COLUMN inviter_id TYPE text USING inviter_id::text;
ALTER TABLE public.drop_reservations ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.signup_checks ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.user_roles ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.ecosystem_requests ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.builder_challenges ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.drop_jobs ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.free_ai_calls ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.post_votes ALTER COLUMN user_id TYPE text USING user_id::text;
ALTER TABLE public.plan_waitlist ALTER COLUMN user_id TYPE text USING user_id::text;

ALTER TABLE public.projects ALTER COLUMN user_id SET DEFAULT public.app_user_id();
ALTER TABLE public.milestones ALTER COLUMN user_id SET DEFAULT public.app_user_id();
ALTER TABLE public.build_entries ALTER COLUMN user_id SET DEFAULT public.app_user_id();
ALTER TABLE public.build_posts ALTER COLUMN user_id SET DEFAULT public.app_user_id();
ALTER TABLE public.builder_follows ALTER COLUMN user_id SET DEFAULT public.app_user_id();
ALTER TABLE public.drop_jobs ALTER COLUMN user_id SET DEFAULT public.app_user_id();
ALTER TABLE public.ecosystem_requests ALTER COLUMN user_id SET DEFAULT public.app_user_id();
ALTER TABLE public.builder_challenges ALTER COLUMN user_id SET DEFAULT public.app_user_id();
ALTER TABLE public.post_votes ALTER COLUMN user_id SET DEFAULT public.app_user_id();
ALTER TABLE public.plan_waitlist ALTER COLUMN user_id SET DEFAULT public.app_user_id();

-- has_role / is_public_builder must exist (text signatures) before policies
CREATE FUNCTION public.has_role(_user_id text, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id = _user_id AND role = _role) $$;
REVOKE ALL ON FUNCTION public.has_role(text, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(text, public.app_role) TO authenticated, service_role;

CREATE FUNCTION public.is_public_builder(_user_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.builder_settings WHERE user_id = _user_id AND public_profile AND NOT hibernate)
$$;
REVOKE EXECUTE ON FUNCTION public.is_public_builder(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_public_builder(text) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Recreate policies with Clerk-sub identity
-- ---------------------------------------------------------------------------
CREATE POLICY "read own activity" ON public.activity_days FOR SELECT TO authenticated USING (public.app_user_id() = user_id);
CREATE POLICY "authors delete entries" ON public.build_entries FOR DELETE TO authenticated USING ((public.app_user_id() = user_id) AND (kind <> ALL (ARRAY['evidence'::text, 'file'::text])));
CREATE POLICY "authors update entries" ON public.build_entries FOR UPDATE TO authenticated USING (public.app_user_id() = user_id) WITH CHECK ((public.app_user_id() = user_id) AND can_access_build(project_id));
CREATE POLICY "members add entries" ON public.build_entries FOR INSERT TO authenticated WITH CHECK ((public.app_user_id() = user_id) AND can_access_build(project_id));
CREATE POLICY "members read entries" ON public.build_entries FOR SELECT TO authenticated USING (can_access_build(project_id));
CREATE POLICY "owner invites" ON public.build_invites FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM projects WHERE ((projects.id = build_invites.project_id) AND (projects.user_id = public.app_user_id()))));
CREATE POLICY "owner reads invites" ON public.build_invites FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM projects WHERE ((projects.id = build_invites.project_id) AND (projects.user_id = public.app_user_id()))));
CREATE POLICY "delete own post" ON public.build_posts FOR DELETE TO authenticated USING (user_id = public.app_user_id());
CREATE POLICY "own build post" ON public.build_posts FOR INSERT TO authenticated WITH CHECK ((user_id = public.app_user_id()) AND ((project_id IS NULL) OR can_access_build(project_id)));
CREATE POLICY "read own team or public builder posts" ON public.build_posts FOR SELECT TO authenticated USING ((user_id = public.app_user_id()) OR ((project_id IS NOT NULL) AND can_access_build(project_id)) OR is_public_builder(user_id));
CREATE POLICY "create challenge" ON public.builder_challenges FOR INSERT TO authenticated WITH CHECK (((SELECT public.app_user_id()) = user_id) AND ((kind = 'passion'::text) OR has_role((SELECT public.app_user_id()), 'admin'::app_role)) AND ((project_id IS NULL) OR can_access_build(project_id)));
CREATE POLICY "delete own challenge" ON public.builder_challenges FOR DELETE TO authenticated USING (public.app_user_id() = user_id);
CREATE POLICY "read own official team or public builder challenges" ON public.builder_challenges FOR SELECT TO authenticated USING ((user_id = (SELECT public.app_user_id())) OR (kind <> 'passion'::text) OR ((project_id IS NOT NULL) AND can_access_build(project_id)) OR is_public_builder(user_id));
CREATE POLICY "own follows" ON public.builder_follows FOR ALL TO authenticated USING (user_id = public.app_user_id()) WITH CHECK (user_id = public.app_user_id());
CREATE POLICY "own referrals" ON public.builder_referrals FOR SELECT TO authenticated USING (inviter_id = public.app_user_id());
CREATE POLICY "own builder settings" ON public.builder_settings FOR ALL TO authenticated USING (public.app_user_id() = user_id) WITH CHECK (public.app_user_id() = user_id);
CREATE POLICY "read own wallet" ON public.builder_wallets FOR SELECT TO authenticated USING (user_id = public.app_user_id());
CREATE POLICY "read own certificates" ON public.certificates FOR SELECT TO authenticated USING (public.app_user_id() = user_id);
CREATE POLICY "own credit events" ON public.credit_events FOR SELECT TO authenticated USING (user_id = public.app_user_id());
CREATE POLICY "read own drop jobs" ON public.drop_jobs FOR SELECT TO authenticated USING (user_id = public.app_user_id());
CREATE POLICY "update own drop job progress" ON public.drop_jobs FOR UPDATE TO authenticated USING (user_id = public.app_user_id()) WITH CHECK (user_id = public.app_user_id());
CREATE POLICY "own drop reservations" ON public.drop_reservations FOR ALL TO authenticated USING (user_id = public.app_user_id()) WITH CHECK (user_id = public.app_user_id());
CREATE POLICY "own ecosystem requests" ON public.ecosystem_requests FOR SELECT TO authenticated USING ((public.app_user_id() = user_id) OR has_role(public.app_user_id(), 'admin'::app_role));
CREATE POLICY "owner reviews requests" ON public.ecosystem_requests FOR UPDATE TO authenticated USING (has_role(public.app_user_id(), 'admin'::app_role)) WITH CHECK (has_role(public.app_user_id(), 'admin'::app_role));
CREATE POLICY "submit ecosystem request" ON public.ecosystem_requests FOR INSERT TO authenticated WITH CHECK ((public.app_user_id() = user_id) AND (status = 'submitted'::text));
CREATE POLICY "anyone reads hackathons" ON public.hackathons FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "own milestones" ON public.milestones FOR ALL TO authenticated USING (public.app_user_id() = user_id) WITH CHECK ((public.app_user_id() = user_id) AND (EXISTS (SELECT 1 FROM projects p WHERE ((p.id = milestones.project_id) AND (p.user_id = public.app_user_id())))));
CREATE POLICY "team reads milestones" ON public.milestones FOR SELECT TO authenticated USING (can_access_build(project_id));
CREATE POLICY "join waitlist as yourself" ON public.plan_waitlist FOR INSERT TO authenticated WITH CHECK (public.app_user_id() = user_id);
CREATE POLICY "own waitlist rows" ON public.plan_waitlist FOR SELECT TO authenticated USING (public.app_user_id() = user_id);
CREATE POLICY "cast own vote" ON public.post_votes FOR INSERT TO authenticated WITH CHECK (public.app_user_id() = user_id);
CREATE POLICY "own votes" ON public.post_votes FOR SELECT TO authenticated USING (public.app_user_id() = user_id);
CREATE POLICY "remove own vote" ON public.post_votes FOR DELETE TO authenticated USING (public.app_user_id() = public.app_user_id());
CREATE POLICY "anyone reads problems" ON public.problems FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (public.app_user_id() = id);
CREATE POLICY "read own profile" ON public.profiles FOR SELECT TO authenticated USING (public.app_user_id() = id);
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated USING (public.app_user_id() = id) WITH CHECK (public.app_user_id() = id);
CREATE POLICY "read own membership" ON public.project_members FOR SELECT TO authenticated USING (user_id = public.app_user_id());
CREATE POLICY "own projects" ON public.projects FOR ALL TO authenticated USING (public.app_user_id() = user_id) WITH CHECK (public.app_user_id() = user_id);
CREATE POLICY "team reads project" ON public.projects FOR SELECT TO authenticated USING (can_access_build(id));
CREATE POLICY "read own role" ON public.user_roles FOR SELECT TO authenticated USING (user_id = public.app_user_id());

CREATE POLICY "private drop media delete" ON storage.objects FOR DELETE TO authenticated USING ((bucket_id = 'drop-media'::text) AND ((storage.foldername(name))[1] = public.app_user_id()));
CREATE POLICY "private drop media insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK ((bucket_id = 'drop-media'::text) AND ((storage.foldername(name))[1] = public.app_user_id()));
CREATE POLICY "private drop media read" ON storage.objects FOR SELECT TO authenticated USING ((bucket_id = 'drop-media'::text) AND ((storage.foldername(name))[1] = public.app_user_id()));
CREATE POLICY "private evidence delete" ON storage.objects FOR DELETE TO authenticated USING ((bucket_id = 'build-evidence'::text) AND ((storage.foldername(name))[1] = public.app_user_id()));
CREATE POLICY "private evidence insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK ((bucket_id = 'build-evidence'::text) AND ((storage.foldername(name))[1] = public.app_user_id()));
CREATE POLICY "private evidence read" ON storage.objects FOR SELECT TO authenticated USING ((bucket_id = 'build-evidence'::text) AND (((storage.foldername(name))[1] = public.app_user_id()) OR (EXISTS (SELECT 1 FROM build_entries e WHERE ((e.file_path = objects.name) AND can_access_build(e.project_id)))) OR (EXISTS (SELECT 1 FROM build_posts bp WHERE ((bp.media_path = objects.name) AND ((bp.user_id = public.app_user_id()) OR is_public_builder(bp.user_id) OR ((bp.project_id IS NOT NULL) AND can_access_build(bp.project_id))))))));

-- ---------------------------------------------------------------------------
-- Recreate identity-dependent functions with Clerk-sub semantics
-- ---------------------------------------------------------------------------
CREATE FUNCTION public.has_role(_user_id text, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id = _user_id AND role = _role) $$;
REVOKE ALL ON FUNCTION public.has_role(text, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(text, public.app_role) TO authenticated, service_role;

CREATE FUNCTION public.is_public_builder(_user_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.builder_settings WHERE user_id = _user_id AND public_profile AND NOT hibernate)
$$;
REVOKE EXECUTE ON FUNCTION public.is_public_builder(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_public_builder(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_access_build(build_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM projects WHERE id = build_id AND user_id = public.app_user_id()) OR EXISTS(SELECT 1 FROM project_members WHERE project_id = build_id AND user_id = public.app_user_id()) $$;
REVOKE ALL ON FUNCTION public.can_access_build(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_build(uuid) TO authenticated, service_role;

CREATE FUNCTION public.builder_directory()
RETURNS TABLE(user_id text, display_name text, bio text, stack text, building text, helps text, looking_for text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.user_id, p.display_name, s.bio, s.stack, s.building, s.helps, s.looking_for
  FROM builder_settings s JOIN profiles p ON p.id = s.user_id
  WHERE s.public_profile = true AND NOT s.hibernate
$$;
REVOKE ALL ON FUNCTION public.builder_directory() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.builder_directory() TO anon, authenticated;

CREATE FUNCTION public.build_team(build_id uuid) RETURNS TABLE(user_id text, display_name text, is_owner boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.user_id, COALESCE(NULLIF(pr.display_name, ''), 'Builder'), true FROM projects p LEFT JOIN profiles pr ON pr.id = p.user_id
   WHERE p.id = build_id AND public.can_access_build(build_id)
  UNION ALL
  SELECT m.user_id, COALESCE(NULLIF(pr.display_name, ''), 'Builder'), false FROM project_members m LEFT JOIN profiles pr ON pr.id = m.user_id
   WHERE m.project_id = build_id AND public.can_access_build(build_id)
$$;
REVOKE ALL ON FUNCTION public.build_team(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.build_team(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.initialize_builder(ref_code uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inviter text; uid text;
BEGIN
  uid := public.app_user_id();
  IF uid IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  INSERT INTO public.profiles (id, display_name) VALUES (
    uid,
    left(coalesce(nullif(auth.jwt() ->> 'name', ''), nullif(split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), ''), 'Builder'), 80)
  ) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.builder_wallets (user_id) VALUES (uid) ON CONFLICT DO NOTHING;
  INSERT INTO public.builder_settings (user_id) VALUES (uid) ON CONFLICT DO NOTHING;
  -- Owner bootstrap (replaces the old auth.users trigger): the verified
  -- designated-owner email claim grants the admin role exactly once.
  IF lower(coalesce(auth.jwt() ->> 'email', '')) = 'mohammedmaaz.quadri@gmail.com'
     AND public.app_email_verified() THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (uid, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  IF ref_code IS NOT NULL THEN
    SELECT user_id INTO inviter FROM public.builder_wallets WHERE referral_code = ref_code;
    IF inviter IS NOT NULL AND inviter <> uid THEN
      INSERT INTO public.builder_referrals (invitee_id, inviter_id) VALUES (uid, inviter) ON CONFLICT DO NOTHING;
    END IF;
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.initialize_builder(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.initialize_builder(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.spend_builder_credit(tool_name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE event_id uuid;
BEGIN
  IF public.app_user_id() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF tool_name NOT IN ('spec', 'coach', 'planner', 'jarvis') THEN RAISE EXCEPTION 'Unknown credit tool'; END IF;
  IF NOT public.app_email_verified() THEN
    RAISE EXCEPTION 'Email not confirmed';
  END IF;
  IF EXISTS (SELECT 1 FROM public.signup_checks WHERE user_id = public.app_user_id() AND status = 'review') THEN
    RAISE EXCEPTION 'Account under review';
  END IF;
  UPDATE public.builder_wallets SET balance = balance - 1
    WHERE user_id = public.app_user_id() AND balance >= 1
      AND (plan <> 'Free' OR trial_started_at > now() - interval '7 days');
  IF NOT FOUND THEN RAISE EXCEPTION 'Trial expired or insufficient credits'; END IF;
  INSERT INTO public.credit_events (user_id, amount, reason)
    VALUES (public.app_user_id(), -1, tool_name) RETURNING id INTO event_id;
  RETURN event_id;
END $$;
REVOKE ALL ON FUNCTION public.spend_builder_credit(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.spend_builder_credit(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.begin_free_ai_call(tool_name text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.app_user_id() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF tool_name NOT IN ('idea', 'research') THEN RAISE EXCEPTION 'Unknown free AI tool'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(public.app_user_id()));
  DELETE FROM public.free_ai_calls
    WHERE user_id = public.app_user_id() AND created_at < now() - interval '48 hours';
  IF (SELECT count(*) FROM public.free_ai_calls
        WHERE user_id = public.app_user_id() AND created_at > now() - interval '24 hours') >= 15 THEN
    RAISE EXCEPTION 'Free AI limit reached for today';
  END IF;
  INSERT INTO public.free_ai_calls (user_id, tool) VALUES (public.app_user_id(), tool_name);
END $$;
REVOKE ALL ON FUNCTION public.begin_free_ai_call(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.begin_free_ai_call(text) TO authenticated, service_role;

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
  IF public.app_user_id() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF job_kind NOT IN ('cad', 'video', 'science') THEN RAISE EXCEPTION 'Unknown Monthly Drop'; END IF;
  IF length(job_prompt) < 1 OR length(job_prompt) > 4000 THEN RAISE EXCEPTION 'Prompt must be between 1 and 4000 characters'; END IF;
  IF NOT public.app_email_verified() THEN
    RAISE EXCEPTION 'Email not confirmed';
  END IF;
  IF EXISTS (SELECT 1 FROM public.signup_checks WHERE user_id = public.app_user_id() AND status = 'review') THEN
    RAISE EXCEPTION 'Account under review';
  END IF;
  cost := CASE job_kind WHEN 'cad' THEN 5 WHEN 'video' THEN 5 ELSE 3 END;
  PERFORM pg_advisory_xact_lock(hashtext(public.app_user_id()));
  INSERT INTO public.builder_wallets (user_id) VALUES (public.app_user_id()) ON CONFLICT DO NOTHING;
  UPDATE public.drop_jobs
    SET status = 'failed',
        error = 'Video job expired before completion. Start a new attempt when ready.',
        updated_at = now()
    WHERE user_id = public.app_user_id() AND kind = 'video'
      AND status IN ('queued', 'in_progress', 'saving')
      AND updated_at < now() - interval '30 minutes';
  IF job_kind = 'video' AND EXISTS (
    SELECT 1 FROM public.drop_jobs
    WHERE user_id = public.app_user_id() AND kind = 'video' AND status IN ('queued','in_progress','saving')
  ) THEN
    RAISE EXCEPTION 'Finish your active video before starting another';
  END IF;
  UPDATE public.builder_wallets
  SET balance = balance - cost
  WHERE user_id = public.app_user_id() AND balance >= cost
    AND (plan <> 'Free' OR trial_started_at > now() - interval '7 days');
  IF NOT FOUND THEN RAISE EXCEPTION 'Trial expired or insufficient credits'; END IF;
  INSERT INTO public.credit_events (user_id, amount, reason)
  VALUES (public.app_user_id(), -cost, 'Monthly Drop: ' || job_kind);
  INSERT INTO public.drop_reservations (user_id, drop_id)
  VALUES (public.app_user_id(), CASE WHEN job_kind = 'science' THEN 'science' ELSE 'creation' END)
  ON CONFLICT DO NOTHING;
  INSERT INTO public.drop_jobs (user_id, kind, prompt)
  VALUES (public.app_user_id(), job_kind, job_prompt) RETURNING id INTO new_id;
  RETURN new_id;
END;
$$;
REVOKE ALL ON FUNCTION public.begin_drop_job(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.begin_drop_job(text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.verify_builder_referral()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inviter text; n integer;
BEGIN
  IF NEW.done THEN
    -- The actor is the invitee; their Clerk JWT carries verification.
    IF NOT public.app_email_verified() THEN
      RETURN NEW;
    END IF;
    IF EXISTS (SELECT 1 FROM public.signup_checks WHERE user_id = NEW.user_id AND status = 'review') THEN
      RETURN NEW;
    END IF;
    SELECT inviter_id INTO inviter FROM public.builder_referrals WHERE invitee_id = NEW.user_id AND verified_at IS NULL FOR UPDATE;
    IF inviter IS NOT NULL THEN
      UPDATE public.builder_referrals SET verified_at = now() WHERE invitee_id = NEW.user_id;
      PERFORM 1 FROM public.builder_wallets WHERE user_id = inviter FOR UPDATE;
      SELECT count(*) INTO n FROM public.builder_referrals WHERE inviter_id = inviter AND verified_at IS NOT NULL;
      IF n % 4 = 0 THEN
        UPDATE public.builder_wallets SET balance = balance + 10 WHERE user_id = inviter;
        INSERT INTO public.credit_events (user_id, amount, reason) VALUES (inviter, 10, '4 verified active invitees');
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.verify_builder_referral() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.accept_build_invite(invite_token uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.build_invites;
BEGIN
  IF public.app_user_id() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  SELECT * INTO r FROM public.build_invites
   WHERE token = invite_token AND lower(invited_email) = lower(coalesce(auth.jwt() ->> 'email', '')) AND created_at > now() - interval '7 days'
   FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'Invitation not found, expired, or intended for another email'; END IF;
  INSERT INTO public.project_members VALUES (r.project_id, public.app_user_id()) ON CONFLICT DO NOTHING;
  UPDATE public.build_invites SET accepted_at = now() WHERE id = r.id;
  RETURN r.project_id;
END $$;
REVOKE ALL ON FUNCTION public.accept_build_invite(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_build_invite(uuid) TO authenticated;

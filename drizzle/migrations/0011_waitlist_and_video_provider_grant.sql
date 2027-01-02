-- 0011_waitlist_and_video_provider_grant.sql
-- Launch waitlist capture for paid plans / Lab Packs, self-spark guard for
-- Build Shorts, and a column grant letting startVideo persist the provider
-- job id through the owner's own client when the service-role key is not
-- configured (refunds still require service_role; this grant alone cannot
-- mint credits or alter other users' jobs).

CREATE TABLE public.plan_waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  email text CHECK (email IS NULL OR length(email) <= 255),
  plan_id text NOT NULL CHECK (plan_id IN ('student', 'student-pro', 'founder', 'ultra-founder', 'lab-pack')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, plan_id)
);
GRANT SELECT, INSERT ON public.plan_waitlist TO authenticated;
GRANT ALL ON public.plan_waitlist TO service_role;
ALTER TABLE public.plan_waitlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own waitlist rows" ON public.plan_waitlist
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "join waitlist as yourself" ON public.plan_waitlist
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Owners may record the provider id on their OWN drop jobs (RLS already
-- restricts rows to user_id = auth.uid()).
GRANT UPDATE (provider_job_id) ON public.drop_jobs TO authenticated;

-- Builders cannot spark their own posts (Public's Opinion integrity).
CREATE OR REPLACE FUNCTION public.prevent_self_spark()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.build_posts bp WHERE bp.id = NEW.post_id AND bp.user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'You cannot spark your own build';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.prevent_self_spark() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER prevent_self_spark BEFORE INSERT ON public.post_votes
  FOR EACH ROW EXECUTE FUNCTION public.prevent_self_spark();

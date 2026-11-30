CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name) VALUES (
    NEW.id,
    left(coalesce(nullif(NEW.raw_user_meta_data->>'display_name',''), nullif(NEW.raw_user_meta_data->>'full_name',''), nullif(NEW.raw_user_meta_data->>'name',''), split_part(coalesce(NEW.email,''), '@', 1)), 80)
  ) ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.profiles (id, display_name)
SELECT u.id, left(coalesce(nullif(u.raw_user_meta_data->>'full_name',''), nullif(u.raw_user_meta_data->>'name',''), split_part(coalesce(u.email,''), '@', 1)), 80)
FROM auth.users u ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.certificates ADD COLUMN recipient_name text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION public.after_milestone_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE remaining int; total int;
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
  END IF;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.after_milestone_change() FROM PUBLIC, anon, authenticated;
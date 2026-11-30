CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX projects_user_id_idx ON public.projects (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own projects" ON public.projects FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  done boolean NOT NULL DEFAULT false,
  done_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX milestones_project_id_idx ON public.milestones (project_id);
CREATE INDEX milestones_user_id_idx ON public.milestones (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.milestones TO authenticated;
GRANT ALL ON public.milestones TO service_role;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own milestones" ON public.milestones FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()));

CREATE TABLE public.activity_days (
  user_id uuid NOT NULL,
  day date NOT NULL,
  PRIMARY KEY (user_id, day)
);
GRANT SELECT ON public.activity_days TO authenticated;
GRANT ALL ON public.activity_days TO service_role;
ALTER TABLE public.activity_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own activity" ON public.activity_days FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  project_id uuid NOT NULL UNIQUE REFERENCES public.projects(id) ON DELETE CASCADE,
  project_title text NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX certificates_user_id_idx ON public.certificates (user_id);
GRANT SELECT ON public.certificates TO authenticated;
GRANT ALL ON public.certificates TO service_role;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own certificates" ON public.certificates FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.on_milestone_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.done AND (TG_OP = 'INSERT' OR NOT OLD.done) THEN
    NEW.done_at := now();
  ELSIF NOT NEW.done THEN
    NEW.done_at := NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER milestones_set_done_at BEFORE INSERT OR UPDATE ON public.milestones
  FOR EACH ROW EXECUTE FUNCTION public.on_milestone_change();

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
    INSERT INTO public.certificates (user_id, project_id, project_title)
      SELECT p.user_id, p.id, p.title FROM public.projects p WHERE p.id = NEW.project_id
      ON CONFLICT (project_id) DO NOTHING;
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER milestones_after_change AFTER INSERT OR UPDATE ON public.milestones
  FOR EACH ROW EXECUTE FUNCTION public.after_milestone_change();
REVOKE EXECUTE ON FUNCTION public.on_milestone_change() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.after_milestone_change() FROM PUBLIC, anon, authenticated;
CREATE TABLE public.drop_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  kind text NOT NULL CHECK (kind IN ('cad','video','science')),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','in_progress','saving','ready','failed')),
  prompt text NOT NULL CHECK (length(prompt) BETWEEN 1 AND 4000),
  provider_job_id text,
  progress integer NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  result jsonb,
  file_path text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.drop_jobs TO authenticated;
GRANT UPDATE (status, progress, result, file_path, error, updated_at) ON public.drop_jobs TO authenticated;
GRANT ALL ON public.drop_jobs TO service_role;
ALTER TABLE public.drop_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own drop jobs" ON public.drop_jobs FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "update own drop job progress" ON public.drop_jobs FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE FUNCTION public.begin_drop_job(job_kind text, job_prompt text)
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
  IF job_kind NOT IN ('cad','video','science') THEN RAISE EXCEPTION 'Unknown Monthly Drop'; END IF;
  IF length(job_prompt) < 1 OR length(job_prompt) > 4000 THEN RAISE EXCEPTION 'Prompt must be between 1 and 4000 characters'; END IF;
  cost := CASE job_kind WHEN 'cad' THEN 5 WHEN 'video' THEN 5 ELSE 3 END;
  PERFORM pg_advisory_xact_lock(hashtext(auth.uid()::text));
  INSERT INTO public.builder_wallets(user_id) VALUES(auth.uid()) ON CONFLICT DO NOTHING;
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

CREATE POLICY "private drop media read" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'drop-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "private drop media insert" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'drop-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "private drop media delete" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'drop-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE OR REPLACE FUNCTION public.is_public_builder(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.builder_settings WHERE user_id = _user_id AND public_profile AND NOT hibernate)
$$;
REVOKE EXECUTE ON FUNCTION public.is_public_builder(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_public_builder(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "signed-in read build posts" ON public.build_posts;
CREATE POLICY "read own team or public builder posts" ON public.build_posts FOR SELECT TO authenticated
USING (user_id = auth.uid() OR (project_id IS NOT NULL AND public.can_access_build(project_id)) OR public.is_public_builder(user_id));

DROP POLICY IF EXISTS "signed-in read challenges" ON public.builder_challenges;
CREATE POLICY "read own official or public builder challenges" ON public.builder_challenges FOR SELECT TO authenticated
USING (user_id = auth.uid() OR kind <> 'passion' OR public.is_public_builder(user_id));
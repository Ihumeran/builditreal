ALTER TABLE public.builder_challenges ADD COLUMN project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE;
CREATE INDEX builder_challenges_project_id_idx ON public.builder_challenges(project_id);
CREATE INDEX IF NOT EXISTS project_members_user_idx ON public.project_members(user_id, project_id);
DROP POLICY "read own official or public builder challenges" ON public.builder_challenges;
CREATE POLICY "read own official team or public builder challenges" ON public.builder_challenges FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR kind <> 'passion' OR (project_id IS NOT NULL AND public.can_access_build(project_id)) OR public.is_public_builder(user_id));
DROP POLICY "create challenge" ON public.builder_challenges;
CREATE POLICY "create challenge" ON public.builder_challenges FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id AND (kind = 'passion' OR public.has_role((select auth.uid()), 'admin'::app_role)) AND (project_id IS NULL OR public.can_access_build(project_id)));
CREATE FUNCTION public.build_team(build_id uuid) RETURNS TABLE(user_id uuid, display_name text, is_owner boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT p.user_id, COALESCE(NULLIF(pr.display_name,''),'Builder'), true FROM projects p LEFT JOIN profiles pr ON pr.id=p.user_id
   WHERE p.id=build_id AND public.can_access_build(build_id)
  UNION ALL
  SELECT m.user_id, COALESCE(NULLIF(pr.display_name,''),'Builder'), false FROM project_members m LEFT JOIN profiles pr ON pr.id=m.user_id
   WHERE m.project_id=build_id AND public.can_access_build(build_id)
$$;
REVOKE ALL ON FUNCTION public.build_team(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.build_team(uuid) TO authenticated, service_role;
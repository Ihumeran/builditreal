DROP POLICY IF EXISTS "public build posts" ON public.build_posts;
CREATE POLICY "signed-in read build posts" ON public.build_posts FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.build_posts FROM anon;
DROP POLICY IF EXISTS "public challenges" ON public.builder_challenges;
CREATE POLICY "signed-in read challenges" ON public.builder_challenges FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.builder_challenges FROM anon;
DROP POLICY IF EXISTS "private evidence read" ON storage.objects;
CREATE POLICY "private evidence read" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'build-evidence' AND (
    (storage.foldername(name))[1] = (auth.uid())::text
    OR EXISTS (SELECT 1 FROM public.build_entries e WHERE e.file_path = objects.name AND public.can_access_build(e.project_id))
    OR EXISTS (SELECT 1 FROM public.build_posts bp WHERE bp.media_path = objects.name AND bp.project_id IS NOT NULL AND public.can_access_build(bp.project_id))
  )
);
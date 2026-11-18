-- Limit the chat contact directory to signed-in users who hold an actual app role.
CREATE OR REPLACE FUNCTION public.list_chat_contacts()
RETURNS TABLE(profile_id uuid, contact_name text, contact_email text, contact_role public.app_role)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.full_name, p.email, ur.role
  FROM public.profiles p
  JOIN public.user_roles ur ON ur.user_id = p.id
  WHERE EXISTS (
    SELECT 1 FROM public.user_roles caller_role
    WHERE caller_role.user_id = auth.uid()
      AND caller_role.role IN (
        'admin'::public.app_role,
        'preparation_manager'::public.app_role,
        'exam_editor'::public.app_role
      )
  )
    AND ur.role IN (
      'admin'::public.app_role,
      'preparation_manager'::public.app_role,
      'exam_editor'::public.app_role
    )
$$;
REVOKE ALL ON FUNCTION public.list_chat_contacts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_chat_contacts() TO authenticated;

-- Preserve admin review/edit flows while keeping ordinary uploads tied to their owner folder.
DROP POLICY IF EXISTS "Managers upload own task references" ON storage.objects;
CREATE POLICY "Managers and admins upload task references"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'task-references'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  )
);
DROP POLICY IF EXISTS "Managers delete own task references" ON storage.objects;
CREATE POLICY "Managers and admins delete task references"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'task-references'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  )
);
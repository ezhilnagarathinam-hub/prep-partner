-- Offline corrections follow the owning preparation manager or an administrator.
DROP POLICY IF EXISTS "Authenticated users can manage offline corrections" ON public.offline_corrections;
CREATE POLICY "Managers and admins manage student corrections"
ON public.offline_corrections FOR ALL TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id::text = offline_corrections.student_id
      AND s.user_id = auth.uid()
  )
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id::text = offline_corrections.student_id
      AND s.user_id = auth.uid()
  )
);

-- PDF processing records are visible only to their uploader or admins.
DROP POLICY IF EXISTS "Authenticated users can manage pdf uploads" ON public.pdf_uploads;
CREATE POLICY "Uploaders and admins manage PDF records"
ON public.pdf_uploads FOR ALL TO authenticated
USING (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));

-- Question content is shared only with authenticated app roles. Prep managers submit their own questions;
-- admins and exam editors manage the bank and its approval status.
DROP POLICY IF EXISTS "Authenticated users can view all questions" ON public.question_bank;
DROP POLICY IF EXISTS "Authenticated users can create questions" ON public.question_bank;
DROP POLICY IF EXISTS "Authenticated users can update questions" ON public.question_bank;
DROP POLICY IF EXISTS "Authenticated users can delete questions" ON public.question_bank;
CREATE POLICY "App roles can view approved or owned questions"
ON public.question_bank FOR SELECT TO authenticated
USING (
  (public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'exam_editor'::public.app_role)
    OR public.has_role(auth.uid(), 'preparation_manager'::public.app_role))
  AND (approval_status = 'approved'::public.approval_status
    OR created_by = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR public.has_role(auth.uid(), 'exam_editor'::public.app_role))
);
CREATE POLICY "Managers submit questions under their account"
ON public.question_bank FOR INSERT TO authenticated
WITH CHECK (
  created_by = auth.uid()
  AND public.has_role(auth.uid(), 'preparation_manager'::public.app_role)
  AND approval_status = 'pending'::public.approval_status
);
CREATE POLICY "Admins and exam editors manage questions"
ON public.question_bank FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'exam_editor'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'exam_editor'::public.app_role));
CREATE POLICY "Admins and exam editors delete questions"
ON public.question_bank FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'exam_editor'::public.app_role));

-- Papers are available to app roles; only admins/editors or the owning manager may change a paper.
DROP POLICY IF EXISTS "Authenticated users can view test papers" ON public.test_papers;
DROP POLICY IF EXISTS "Authenticated users can create test papers" ON public.test_papers;
DROP POLICY IF EXISTS "Authenticated users can update test papers" ON public.test_papers;
DROP POLICY IF EXISTS "Authenticated users can delete test papers" ON public.test_papers;
CREATE POLICY "App roles view test papers"
ON public.test_papers FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'exam_editor'::public.app_role)
  OR (public.has_role(auth.uid(), 'preparation_manager'::public.app_role) AND created_by = auth.uid())
);
CREATE POLICY "Managers and admins create test papers"
ON public.test_papers FOR INSERT TO authenticated
WITH CHECK (
  (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'exam_editor'::public.app_role))
  OR (created_by = auth.uid() AND public.has_role(auth.uid(), 'preparation_manager'::public.app_role))
);
CREATE POLICY "Owners and admins update test papers"
ON public.test_papers FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'exam_editor'::public.app_role)
  OR (created_by = auth.uid() AND public.has_role(auth.uid(), 'preparation_manager'::public.app_role))
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'exam_editor'::public.app_role)
  OR (created_by = auth.uid() AND public.has_role(auth.uid(), 'preparation_manager'::public.app_role))
);
CREATE POLICY "Owners and admins delete test papers"
ON public.test_papers FOR DELETE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'exam_editor'::public.app_role)
  OR (created_by = auth.uid() AND public.has_role(auth.uid(), 'preparation_manager'::public.app_role))
);

-- Assignment rows and submitted results follow the manager of the assigned student.
DROP POLICY IF EXISTS "Authenticated users can view assignments" ON public.test_assignments;
DROP POLICY IF EXISTS "Authenticated users can create assignments" ON public.test_assignments;
DROP POLICY IF EXISTS "Authenticated users can update assignments" ON public.test_assignments;
DROP POLICY IF EXISTS "Anonymous can view via token" ON public.test_assignments;
CREATE POLICY "Student managers and admins view assignments"
ON public.test_assignments FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (SELECT 1 FROM public.students s WHERE s.id::text = test_assignments.student_id AND s.user_id = auth.uid())
);
CREATE POLICY "Student managers and admins create assignments"
ON public.test_assignments FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (SELECT 1 FROM public.students s WHERE s.id::text = test_assignments.student_id AND s.user_id = auth.uid())
);
CREATE POLICY "Student managers and admins update assignments"
ON public.test_assignments FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (SELECT 1 FROM public.students s WHERE s.id::text = test_assignments.student_id AND s.user_id = auth.uid())
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (SELECT 1 FROM public.students s WHERE s.id::text = test_assignments.student_id AND s.user_id = auth.uid())
);

DROP POLICY IF EXISTS "Authenticated users can manage responses" ON public.test_responses;
DROP POLICY IF EXISTS "Anonymous can insert responses" ON public.test_responses;
CREATE POLICY "Student managers and admins view responses"
ON public.test_responses FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (
    SELECT 1 FROM public.test_assignments a
    JOIN public.students s ON s.id::text = a.student_id
    WHERE a.id = test_responses.assignment_id AND s.user_id = auth.uid()
  )
);
CREATE POLICY "Student managers and admins add responses"
ON public.test_responses FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (
    SELECT 1 FROM public.test_assignments a
    JOIN public.students s ON s.id::text = a.student_id
    WHERE a.id = test_responses.assignment_id AND s.user_id = auth.uid()
  )
);
CREATE POLICY "Student managers and admins update responses"
ON public.test_responses FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (
    SELECT 1 FROM public.test_assignments a
    JOIN public.students s ON s.id::text = a.student_id
    WHERE a.id = test_responses.assignment_id AND s.user_id = auth.uid()
  )
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (
    SELECT 1 FROM public.test_assignments a
    JOIN public.students s ON s.id::text = a.student_id
    WHERE a.id = test_responses.assignment_id AND s.user_id = auth.uid()
  )
);
CREATE POLICY "Admins delete test responses"
ON public.test_responses FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Authenticated users can view results" ON public.test_results;
DROP POLICY IF EXISTS "Authenticated users can create results" ON public.test_results;
DROP POLICY IF EXISTS "Authenticated users can update results" ON public.test_results;
CREATE POLICY "Student managers and admins view results"
ON public.test_results FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (
    SELECT 1 FROM public.test_assignments a
    JOIN public.students s ON s.id::text = a.student_id
    WHERE a.id = test_results.assignment_id AND s.user_id = auth.uid()
  )
);
CREATE POLICY "Student managers and admins create results"
ON public.test_results FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (
    SELECT 1 FROM public.test_assignments a
    JOIN public.students s ON s.id::text = a.student_id
    WHERE a.id = test_results.assignment_id AND s.user_id = auth.uid()
  )
);
CREATE POLICY "Student managers and admins update results"
ON public.test_results FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (
    SELECT 1 FROM public.test_assignments a
    JOIN public.students s ON s.id::text = a.student_id
    WHERE a.id = test_results.assignment_id AND s.user_id = auth.uid()
  )
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (
    SELECT 1 FROM public.test_assignments a
    JOIN public.students s ON s.id::text = a.student_id
    WHERE a.id = test_results.assignment_id AND s.user_id = auth.uid()
  )
);

-- Shared configuration remains readable to legitimate app roles; global writes are limited to admins/editors.
DROP POLICY IF EXISTS "Anyone authenticated can view exam config" ON public.exam_config;
DROP POLICY IF EXISTS "PMs can insert exam config" ON public.exam_config;
CREATE POLICY "App roles view shared exam config"
ON public.exam_config FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'preparation_manager'::public.app_role)
  OR public.has_role(auth.uid(), 'exam_editor'::public.app_role)
);

-- Replace broad contact-directory reads with self/admin access; expose only chat-safe identity fields via RPC.
DROP POLICY IF EXISTS "Authenticated can view profiles for chat" ON public.profiles;
DROP POLICY IF EXISTS "Authenticated can view all roles for chat" ON public.user_roles;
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
  WHERE auth.uid() IS NOT NULL
    AND ur.role IN ('admin'::public.app_role, 'preparation_manager'::public.app_role, 'exam_editor'::public.app_role)
$$;
REVOKE ALL ON FUNCTION public.list_chat_contacts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_chat_contacts() TO authenticated;

-- Lock PDF storage objects to their uploader (or an admin); callers store files in their own UUID folder.
DROP POLICY IF EXISTS "Authenticated users can upload PDFs" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can view PDFs" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete PDFs" ON storage.objects;
CREATE POLICY "Owners and admins upload PDFs"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'pdf-uploads'
  AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(), 'admin'::public.app_role))
);
CREATE POLICY "Owners and admins view PDFs"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'pdf-uploads'
  AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(), 'admin'::public.app_role))
);
CREATE POLICY "Owners and admins delete PDFs"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'pdf-uploads'
  AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(), 'admin'::public.app_role))
);

-- Task references are public for reading as before, but each signed-in manager can only upload/delete their files.
DROP POLICY IF EXISTS "Authenticated users can upload task references" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete task references" ON storage.objects;
CREATE POLICY "Managers upload own task references"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'task-references' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Managers delete own task references"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'task-references' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Chat attachments remain readable to their actual conversation participants only.
DROP POLICY IF EXISTS "Chat attachments readable by signed-in users" ON storage.objects;
CREATE POLICY "Chat participants read attachments"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'chat-attachments'
  AND EXISTS (
    SELECT 1 FROM public.chat_messages m
    WHERE m.attachment_path = storage.objects.name
      AND (m.sender_id = auth.uid() OR m.recipient_id = auth.uid())
  )
);
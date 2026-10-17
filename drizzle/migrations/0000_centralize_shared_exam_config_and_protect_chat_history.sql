-- Keep exam configuration as one globally shared row.
CREATE UNIQUE INDEX IF NOT EXISTS exam_config_single_shared_row_idx
ON public.exam_config ((true));

-- Prep managers submit proposals; only admins and exam editors write the approved configuration.
DROP POLICY IF EXISTS "PMs can insert exam config" ON public.exam_config;

-- Explicit Data API privileges, scoped by the existing row-level policies.
GRANT SELECT, INSERT, UPDATE ON public.exam_config TO authenticated;
GRANT ALL ON public.exam_config TO service_role;

-- Message history is permanent. Authenticated users may read/send and recipients may only mark messages read.
GRANT SELECT, INSERT ON public.chat_messages TO authenticated;
GRANT UPDATE (is_read) ON public.chat_messages TO authenticated;
GRANT ALL ON public.chat_messages TO service_role;

-- Keep student task and syllabus progress updates available through the Data API.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT ALL ON public.tasks TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_syllabus_progress TO authenticated;
GRANT ALL ON public.student_syllabus_progress TO service_role;

-- Notify connected prep-manager pages when the admin changes the approved configuration.
ALTER PUBLICATION supabase_realtime ADD TABLE public.exam_config;
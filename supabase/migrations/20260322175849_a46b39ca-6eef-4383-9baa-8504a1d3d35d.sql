
-- Add update_history to monitoring_entries for tracking edits
ALTER TABLE public.monitoring_entries ADD COLUMN IF NOT EXISTS update_history jsonb DEFAULT '[]'::jsonb;

-- Add syllabus_completion tracking for old/new students
CREATE TABLE IF NOT EXISTS public.student_syllabus_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  exam_id text NOT NULL,
  subject_id text NOT NULL,
  subject_name text NOT NULL,
  topic_id text,
  topic_name text,
  micro_topic_id text,
  micro_topic_name text,
  is_completed boolean DEFAULT false,
  completed_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.student_syllabus_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own syllabus progress" ON public.student_syllabus_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create syllabus progress" ON public.student_syllabus_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own syllabus progress" ON public.student_syllabus_progress FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own syllabus progress" ON public.student_syllabus_progress FOR DELETE USING (auth.uid() = user_id);

-- Add is_old_student flag to students
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS is_old_student boolean DEFAULT false;

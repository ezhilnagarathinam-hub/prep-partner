ALTER TABLE public.students ADD COLUMN IF NOT EXISTS exam_ids jsonb NOT NULL DEFAULT '[]'::jsonb;
-- Backfill from existing exam_id
UPDATE public.students SET exam_ids = jsonb_build_array(exam_id) WHERE exam_id IS NOT NULL AND (exam_ids IS NULL OR exam_ids = '[]'::jsonb);
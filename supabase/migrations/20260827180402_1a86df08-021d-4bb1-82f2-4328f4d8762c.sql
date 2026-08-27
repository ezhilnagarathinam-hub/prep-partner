ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'exam_editor';

CREATE POLICY "Exam editors can manage exam config"
ON public.exam_config
FOR ALL
TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role::text = 'exam_editor'))
WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role::text = 'exam_editor'));
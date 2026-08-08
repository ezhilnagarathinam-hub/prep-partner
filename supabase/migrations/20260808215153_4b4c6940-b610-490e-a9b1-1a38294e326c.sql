CREATE TABLE public.manual_test_scores (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  test_name text NOT NULL,
  test_date date NOT NULL,
  syllabus text,
  score numeric NOT NULL,
  max_score numeric NOT NULL DEFAULT 100,
  review text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.manual_test_scores TO authenticated;
GRANT ALL ON public.manual_test_scores TO service_role;

ALTER TABLE public.manual_test_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Managers manage their own test scores"
ON public.manual_test_scores FOR ALL TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins manage all test scores"
ON public.manual_test_scores FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_manual_test_scores_updated_at
BEFORE UPDATE ON public.manual_test_scores
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
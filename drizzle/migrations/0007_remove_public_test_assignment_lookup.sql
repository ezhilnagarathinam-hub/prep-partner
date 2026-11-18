DROP POLICY IF EXISTS "Anonymous can view via token" ON public.test_assignments;
REVOKE SELECT ON public.test_assignments FROM anon;
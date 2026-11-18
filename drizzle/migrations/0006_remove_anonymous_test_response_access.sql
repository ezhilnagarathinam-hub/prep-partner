REVOKE SELECT, INSERT, UPDATE, DELETE ON public.test_assignments FROM anon;
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.test_responses FROM anon;
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.test_results FROM anon;
GRANT SELECT ON public.test_assignments TO anon;
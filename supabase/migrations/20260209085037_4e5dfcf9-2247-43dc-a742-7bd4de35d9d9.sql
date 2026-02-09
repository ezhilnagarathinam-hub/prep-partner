
ALTER TABLE public.tasks ADD COLUMN reference_links jsonb DEFAULT '[]'::jsonb;
COMMENT ON COLUMN public.tasks.reference_links IS 'Array of {url, label, type} objects for reference links and images';

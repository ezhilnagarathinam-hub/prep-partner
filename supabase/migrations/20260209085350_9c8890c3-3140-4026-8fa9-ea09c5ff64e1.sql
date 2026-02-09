
-- Create a public storage bucket for task reference files
INSERT INTO storage.buckets (id, name, public) VALUES ('task-references', 'task-references', true);

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload task references"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'task-references' AND auth.uid() IS NOT NULL);

-- Allow anyone to view task reference files (public bucket)
CREATE POLICY "Task references are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'task-references');

-- Allow authenticated users to delete their uploads
CREATE POLICY "Authenticated users can delete task references"
ON storage.objects FOR DELETE
USING (bucket_id = 'task-references' AND auth.uid() IS NOT NULL);

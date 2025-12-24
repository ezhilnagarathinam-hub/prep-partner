-- Create storage bucket for PDF uploads
INSERT INTO storage.buckets (id, name, public) VALUES ('pdf-uploads', 'pdf-uploads', false);

-- Create storage policies for PDF uploads bucket
CREATE POLICY "Authenticated users can upload PDFs" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'pdf-uploads');
CREATE POLICY "Authenticated users can view PDFs" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'pdf-uploads');
CREATE POLICY "Authenticated users can delete PDFs" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'pdf-uploads');
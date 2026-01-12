-- Create bucket for PDF uploads
insert into storage.buckets (id, name, public)
values ('pdf_uploads', 'pdf_uploads', false)
on conflict (id) do nothing;

-- Allow authenticated users to upload/read only their own files under userId/...
-- SELECT
create policy "Users can read their own pdf uploads"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'pdf_uploads'
  and auth.uid()::text = (storage.foldername(name))[1]
);

-- INSERT
create policy "Users can upload their own pdf uploads"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'pdf_uploads'
  and auth.uid()::text = (storage.foldername(name))[1]
);

-- UPDATE
create policy "Users can update their own pdf uploads"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'pdf_uploads'
  and auth.uid()::text = (storage.foldername(name))[1]
)
with check (
  bucket_id = 'pdf_uploads'
  and auth.uid()::text = (storage.foldername(name))[1]
);

-- DELETE
create policy "Users can delete their own pdf uploads"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'pdf_uploads'
  and auth.uid()::text = (storage.foldername(name))[1]
);
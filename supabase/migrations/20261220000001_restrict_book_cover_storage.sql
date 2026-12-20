-- book-covers was writable by any signed-in user, including pending applicants, and any object could be overwritten.
-- The app only uploads new files under random names, so overwriting is never needed.
DROP POLICY "book-covers update" ON storage.objects;
ALTER POLICY "book-covers upload" ON storage.objects
  WITH CHECK (bucket_id = 'book-covers' AND public.is_member());

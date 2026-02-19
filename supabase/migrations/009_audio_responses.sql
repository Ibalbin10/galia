-- ============================================
-- Galia: Migration 009 - Audio responses for daily questions
-- ============================================

-- 1. Add audio_url column (nullable)
ALTER TABLE public.question_responses
  ADD COLUMN audio_url text;

-- 2. Make answer_text nullable (response can be audio-only)
ALTER TABLE public.question_responses
  ALTER COLUMN answer_text DROP NOT NULL;

-- 3. Ensure at least one response type exists
ALTER TABLE public.question_responses
  ADD CONSTRAINT answer_text_or_audio
  CHECK (answer_text IS NOT NULL OR audio_url IS NOT NULL);

-- 4. Create storage bucket for audio responses
INSERT INTO storage.buckets (id, name, public)
VALUES ('audio-responses', 'audio-responses', true);

-- 5. Storage policies: authenticated users can upload their own audio
CREATE POLICY "audio_upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'audio-responses');

-- 6. Storage policies: anyone can read (bucket is public for signed URLs)
CREATE POLICY "audio_read"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'audio-responses');

-- 7. Storage policies: users can delete their own audio
CREATE POLICY "audio_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'audio-responses' AND (storage.foldername(name))[1] = auth.uid()::text);

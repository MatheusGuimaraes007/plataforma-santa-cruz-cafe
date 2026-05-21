-- ================================================================
-- 002_storage_buckets.sql — Supabase Storage
-- Execute APOS a migration 001
-- ================================================================

-- Bucket: fotos-grupos (fotos de perfil dos grupos, max 5 MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'fotos-grupos',
  'fotos-grupos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Bucket: mensagens-midia (midias da biblioteca, max 50 MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'mensagens-midia',
  'mensagens-midia',
  true,
  52428800,
  ARRAY[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'video/mp4', 'video/mpeg', 'video/quicktime',
    'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/mp4',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- Politicas: fotos-grupos
CREATE POLICY "fotos_grupos_public_select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'fotos-grupos');

CREATE POLICY "fotos_grupos_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'fotos-grupos');

CREATE POLICY "fotos_grupos_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'fotos-grupos');

CREATE POLICY "fotos_grupos_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'fotos-grupos');

-- Politicas: mensagens-midia
CREATE POLICY "mensagens_midia_public_select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'mensagens-midia');

CREATE POLICY "mensagens_midia_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'mensagens-midia');

CREATE POLICY "mensagens_midia_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'mensagens-midia');

CREATE POLICY "mensagens_midia_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'mensagens-midia');

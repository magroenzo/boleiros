-- Migration de segurança e melhorias para infraestrutura própria do Boleiros
-- Aplique no seu projeto Supabase (SQL Editor ou `supabase db push`).

-- 1. Impedir escalação de privilégio em `profiles` (usuário comum não pode alterar `verified`)
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN
    NEW.verified := OLD.verified;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_privileged_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_privileged_fields
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_profile_privileged_fields();

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 2. Constraints de integridade em `matches`
ALTER TABLE public.matches
  DROP CONSTRAINT IF EXISTS matches_goals_non_negative,
  DROP CONSTRAINT IF EXISTS matches_assists_non_negative,
  DROP CONSTRAINT IF EXISTS matches_yellow_cards_range,
  DROP CONSTRAINT IF EXISTS matches_red_cards_range,
  DROP CONSTRAINT IF EXISTS matches_rating_range;

ALTER TABLE public.matches
  ADD CONSTRAINT matches_goals_non_negative CHECK (goals >= 0 AND goals <= 50),
  ADD CONSTRAINT matches_assists_non_negative CHECK (assists >= 0 AND assists <= 50),
  ADD CONSTRAINT matches_yellow_cards_range CHECK (yellow_cards >= 0 AND yellow_cards <= 2),
  ADD CONSTRAINT matches_red_cards_range CHECK (red_cards >= 0 AND red_cards <= 1),
  ADD CONSTRAINT matches_rating_range CHECK (rating IS NULL OR (rating >= 0 AND rating <= 10));

-- 3. Campos opcionais para evolução do perfil esportivo (apelido e número da camisa)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS nickname text,
  ADD COLUMN IF NOT EXISTS shirt_number int CHECK (shirt_number IS NULL OR (shirt_number >= 1 AND shirt_number <= 99));

-- 4. Permitir leitura de mídia pública para visitantes (perfis/times públicos) e restringir tipos/tamanho no bucket
UPDATE storage.buckets
SET
  file_size_limit = 52428800, -- 50 MB
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'video/quicktime'
  ]
WHERE id = 'media';

DROP POLICY IF EXISTS "media_read_public" ON storage.objects;
CREATE POLICY "media_read_public"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'media');

-- 5. Restringir tipos permitidos em notifications
ALTER TABLE public.notifications
  DROP CONSTRAINT IF EXISTS notifications_type_allowed;

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_type_allowed
  CHECK (type IN ('like', 'comment', 'follow', 'mention'));

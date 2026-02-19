-- ============================================
-- Galia: Migration 001 - Profiles & Relationships
-- ============================================

-- 1. Profiles table (extends auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  avatar_url text,
  relationship_id uuid,
  onboarding_completed boolean NOT NULL DEFAULT false,
  pulse_reminder_time time DEFAULT '21:00',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Relationships table
CREATE TABLE public.relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_1_id uuid NOT NULL REFERENCES public.profiles(id),
  partner_2_id uuid REFERENCES public.profiles(id),
  invite_code text UNIQUE NOT NULL,
  streak_count integer NOT NULL DEFAULT 0,
  streak_last_date date,
  streak_freeze_available boolean NOT NULL DEFAULT true,
  anniversary_date date,
  cover_photo_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- FK from profiles to relationships (added after both tables exist)
ALTER TABLE public.profiles
  ADD CONSTRAINT fk_profiles_relationship
  FOREIGN KEY (relationship_id) REFERENCES public.relationships(id);

-- 3. Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- 5. Helper: get current user's relationship_id
CREATE OR REPLACE FUNCTION public.user_relationship_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT relationship_id FROM public.profiles WHERE id = auth.uid();
$$;

-- 6. RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT USING (
    id = auth.uid()
    OR relationship_id = public.user_relationship_id()
  );

CREATE POLICY "profiles_update" ON public.profiles
  FOR UPDATE USING (id = auth.uid());

-- 7. RLS on relationships
ALTER TABLE public.relationships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "relationships_select" ON public.relationships
  FOR SELECT USING (
    partner_1_id = auth.uid() OR partner_2_id = auth.uid()
  );

CREATE POLICY "relationships_insert" ON public.relationships
  FOR INSERT WITH CHECK (partner_1_id = auth.uid());

CREATE POLICY "relationships_update" ON public.relationships
  FOR UPDATE USING (
    partner_1_id = auth.uid() OR partner_2_id = auth.uid()
  );

-- 8. RPC: Join relationship by invite code
CREATE OR REPLACE FUNCTION public.join_relationship(p_invite_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_rel_id uuid;
BEGIN
  SELECT id INTO v_rel_id
  FROM public.relationships
  WHERE invite_code = p_invite_code AND partner_2_id IS NULL;

  IF v_rel_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or already-used invite code';
  END IF;

  UPDATE public.relationships SET partner_2_id = auth.uid() WHERE id = v_rel_id;
  UPDATE public.profiles SET relationship_id = v_rel_id WHERE id = auth.uid();

  RETURN v_rel_id;
END;
$$;

-- 9. RPC: Create relationship (partner 1)
CREATE OR REPLACE FUNCTION public.create_relationship(p_invite_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_rel_id uuid;
BEGIN
  INSERT INTO public.relationships (partner_1_id, invite_code)
  VALUES (auth.uid(), p_invite_code)
  RETURNING id INTO v_rel_id;

  UPDATE public.profiles SET relationship_id = v_rel_id WHERE id = auth.uid();

  RETURN v_rel_id;
END;
$$;

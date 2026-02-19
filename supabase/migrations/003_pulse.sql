-- ============================================
-- Galia: Migration 003 - Pulse (Emotional Check-in)
-- ============================================

-- 1. Emotion catalog
CREATE TABLE public.emotion_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  emoji text NOT NULL,
  sort_order smallint NOT NULL DEFAULT 0
);

-- 2. Influence catalog
CREATE TABLE public.influence_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL, -- 'people', 'activities', 'other'
  sort_order smallint NOT NULL DEFAULT 0
);

-- 3. Pulse entries (one per user per day)
CREATE TABLE public.pulse_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id),
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  free_text text,
  pulse_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, pulse_date)
);

-- 4. Emotions selected per pulse
CREATE TABLE public.pulse_emotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pulse_id uuid NOT NULL REFERENCES public.pulse_entries(id) ON DELETE CASCADE,
  emotion_id uuid NOT NULL REFERENCES public.emotion_catalog(id)
);

-- 5. Influences selected per pulse
CREATE TABLE public.pulse_influences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pulse_id uuid NOT NULL REFERENCES public.pulse_entries(id) ON DELETE CASCADE,
  influence_id uuid NOT NULL REFERENCES public.influence_catalog(id),
  is_positive boolean NOT NULL
);

-- RLS: catalogs are read-only for all authenticated users
ALTER TABLE public.emotion_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "emotion_catalog_select" ON public.emotion_catalog
  FOR SELECT USING (auth.role() = 'authenticated');

ALTER TABLE public.influence_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "influence_catalog_select" ON public.influence_catalog
  FOR SELECT USING (auth.role() = 'authenticated');

-- RLS: pulse data scoped to relationship
ALTER TABLE public.pulse_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pulse_entries_select" ON public.pulse_entries
  FOR SELECT USING (relationship_id = public.user_relationship_id());
CREATE POLICY "pulse_entries_insert" ON public.pulse_entries
  FOR INSERT WITH CHECK (
    relationship_id = public.user_relationship_id()
    AND user_id = auth.uid()
  );

ALTER TABLE public.pulse_emotions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pulse_emotions_select" ON public.pulse_emotions
  FOR SELECT USING (
    pulse_id IN (SELECT id FROM public.pulse_entries WHERE relationship_id = public.user_relationship_id())
  );
CREATE POLICY "pulse_emotions_insert" ON public.pulse_emotions
  FOR INSERT WITH CHECK (
    pulse_id IN (SELECT id FROM public.pulse_entries WHERE user_id = auth.uid())
  );

ALTER TABLE public.pulse_influences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pulse_influences_select" ON public.pulse_influences
  FOR SELECT USING (
    pulse_id IN (SELECT id FROM public.pulse_entries WHERE relationship_id = public.user_relationship_id())
  );
CREATE POLICY "pulse_influences_insert" ON public.pulse_influences
  FOR INSERT WITH CHECK (
    pulse_id IN (SELECT id FROM public.pulse_entries WHERE user_id = auth.uid())
  );

-- Seed emotions (from Figma mockup)
INSERT INTO public.emotion_catalog (name, emoji, sort_order) VALUES
  ('Happy', '😊', 1),
  ('Excited', '🤩', 2),
  ('Satisfied', '😌', 3),
  ('Calm', '😇', 4),
  ('Proud', '🥰', 5),
  ('Energetic', '⚡', 6),
  ('Tired', '😴', 7),
  ('Fed up', '😤', 8),
  ('Driven', '💪', 9),
  ('Curious', '🤔', 10),
  ('Flirty', '😏', 11),
  ('In Love', '😍', 12),
  ('Uncomfortable', '😣', 13),
  ('Worried', '😟', 14),
  ('Sad', '😢', 15),
  ('Angry', '😠', 16);

-- Seed influences (from Figma mockup)
INSERT INTO public.influence_catalog (name, category, sort_order) VALUES
  ('Partner', 'people', 1),
  ('Kids', 'people', 2),
  ('Friends', 'people', 3),
  ('Another person', 'people', 4),
  ('Work', 'activities', 5),
  ('Hobby', 'activities', 6),
  ('Sleep', 'activities', 7),
  ('Self-care', 'activities', 8),
  ('Exercise', 'activities', 9),
  ('Food', 'activities', 10),
  ('Sex', 'activities', 11),
  ('Intimacy', 'activities', 12),
  ('Health', 'other', 13),
  ('Illness', 'other', 14),
  ('Finances', 'other', 15),
  ('Alcohol', 'other', 16),
  ('News', 'other', 17),
  ('Weather', 'other', 18),
  ('Hormones', 'other', 19),
  ('Other', 'other', 20);

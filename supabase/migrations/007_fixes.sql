-- ============================================
-- Galia: Migration 007 - Security & Performance Fixes
-- ============================================

-- 1. Fix join_relationship: atomic UPDATE, self-join guard
CREATE OR REPLACE FUNCTION public.join_relationship(p_invite_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_rel_id uuid;
BEGIN
  UPDATE public.relationships
  SET partner_2_id = auth.uid()
  WHERE invite_code = p_invite_code
    AND partner_2_id IS NULL
    AND partner_1_id <> auth.uid()
  RETURNING id INTO v_rel_id;

  IF v_rel_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or already-used invite code';
  END IF;

  UPDATE public.profiles SET relationship_id = v_rel_id WHERE id = auth.uid();

  RETURN v_rel_id;
END;
$$;

-- 2. Fix create_relationship: generate invite code server-side, idempotent
CREATE OR REPLACE FUNCTION public.create_relationship(p_invite_code text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_rel_id uuid;
  v_code text;
  v_existing uuid;
BEGIN
  SELECT relationship_id INTO v_existing
  FROM public.profiles WHERE id = auth.uid();

  IF v_existing IS NOT NULL THEN
    RETURN v_existing;
  END IF;

  v_code := COALESCE(
    NULLIF(trim(p_invite_code), ''),
    upper(substring(md5(gen_random_uuid()::text) from 1 for 8))
  );

  INSERT INTO public.relationships (partner_1_id, invite_code)
  VALUES (auth.uid(), v_code)
  RETURNING id INTO v_rel_id;

  UPDATE public.profiles SET relationship_id = v_rel_id WHERE id = auth.uid();

  RETURN v_rel_id;
END;
$$;

-- 3. Missing indexes for RLS performance on pulse tables
CREATE INDEX IF NOT EXISTS idx_pulse_entries_relationship ON public.pulse_entries(relationship_id);
CREATE INDEX IF NOT EXISTS idx_pulse_entries_user ON public.pulse_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_pulse_entries_date ON public.pulse_entries(pulse_date);

-- 4. Fix get_daily_question: guard against empty table (division by zero)
CREATE OR REPLACE FUNCTION public.get_daily_question(p_date date DEFAULT CURRENT_DATE)
RETURNS TABLE(id uuid, category text, question_text text)
LANGUAGE sql
STABLE SECURITY DEFINER SET search_path = ''
AS $$
  WITH numbered AS (
    SELECT q.id, q.category, q.question_text,
           ROW_NUMBER() OVER (ORDER BY q.sort_order, q.id) - 1 AS rn
    FROM public.daily_questions q
  ),
  total AS (
    SELECT COUNT(*)::int AS cnt FROM public.daily_questions
  )
  SELECT n.id, n.category, n.question_text
  FROM numbered n, total t
  WHERE t.cnt > 0 AND n.rn = ((p_date - '2025-01-01'::date) % t.cnt);
$$;

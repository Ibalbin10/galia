-- ============================================
-- Galia: Migration 010 - Pulse without partner
-- Allow users to submit pulse even without a relationship
-- ============================================

-- 1. Make relationship_id nullable
ALTER TABLE public.pulse_entries ALTER COLUMN relationship_id DROP NOT NULL;

-- 2. Update RLS policies to allow users without a relationship

-- pulse_entries: SELECT - user can see own entries OR partner's entries
DROP POLICY IF EXISTS "pulse_entries_select" ON public.pulse_entries;
CREATE POLICY "pulse_entries_select" ON public.pulse_entries
  FOR SELECT USING (
    user_id = auth.uid()
    OR relationship_id = public.user_relationship_id()
  );

-- pulse_entries: INSERT - user can insert own entries, relationship_id is optional
DROP POLICY IF EXISTS "pulse_entries_insert" ON public.pulse_entries;
CREATE POLICY "pulse_entries_insert" ON public.pulse_entries
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND (
      relationship_id IS NULL
      OR relationship_id = public.user_relationship_id()
    )
  );

-- pulse_emotions: SELECT - user can see emotions for own pulses or partner's
DROP POLICY IF EXISTS "pulse_emotions_select" ON public.pulse_emotions;
CREATE POLICY "pulse_emotions_select" ON public.pulse_emotions
  FOR SELECT USING (
    pulse_id IN (
      SELECT id FROM public.pulse_entries
      WHERE user_id = auth.uid() OR relationship_id = public.user_relationship_id()
    )
  );

-- pulse_influences: SELECT - same logic
DROP POLICY IF EXISTS "pulse_influences_select" ON public.pulse_influences;
CREATE POLICY "pulse_influences_select" ON public.pulse_influences
  FOR SELECT USING (
    pulse_id IN (
      SELECT id FROM public.pulse_entries
      WHERE user_id = auth.uid() OR relationship_id = public.user_relationship_id()
    )
  );

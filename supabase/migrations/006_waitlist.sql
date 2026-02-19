-- ============================================
-- Galia: Migration 006 - Waitlist
-- ============================================

CREATE TABLE public.waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "waitlist_insert" ON public.waitlist
  FOR INSERT WITH CHECK (true);

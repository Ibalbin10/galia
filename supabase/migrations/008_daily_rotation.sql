-- ============================================
-- Galia: Migration 008 - Daily rotation RPCs for quizzes & games
-- ============================================

CREATE OR REPLACE FUNCTION public.get_daily_quiz(p_date date DEFAULT CURRENT_DATE)
RETURNS TABLE(id uuid, title text, description text, category text, question_count smallint)
LANGUAGE sql
STABLE SECURITY DEFINER SET search_path = ''
AS $$
  WITH numbered AS (
    SELECT q.id, q.title, q.description, q.category, q.question_count,
           ROW_NUMBER() OVER (ORDER BY q.sort_order, q.id) - 1 AS rn
    FROM public.quizzes q
  ),
  total AS (
    SELECT COUNT(*)::int AS cnt FROM public.quizzes
  )
  SELECT n.id, n.title, n.description, n.category, n.question_count
  FROM numbered n, total t
  WHERE n.rn = ((p_date - '2025-01-01'::date) % t.cnt);
$$;

CREATE OR REPLACE FUNCTION public.get_daily_game(p_date date DEFAULT CURRENT_DATE)
RETURNS TABLE(id uuid, title text, description text, game_type text, category text)
LANGUAGE sql
STABLE SECURITY DEFINER SET search_path = ''
AS $$
  WITH numbered AS (
    SELECT g.id, g.title, g.description, g.game_type, g.category,
           ROW_NUMBER() OVER (ORDER BY g.sort_order, g.id) - 1 AS rn
    FROM public.games g
  ),
  total AS (
    SELECT COUNT(*)::int AS cnt FROM public.games
  )
  SELECT n.id, n.title, n.description, n.game_type, n.category
  FROM numbered n, total t
  WHERE n.rn = ((p_date - '2025-01-01'::date) % t.cnt);
$$;

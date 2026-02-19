-- ============================================
-- Galia: Migration 004 - Explore (Daily Questions)
-- ============================================

-- 1. Daily questions catalog
CREATE TABLE public.daily_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  question_text text NOT NULL,
  sort_order smallint NOT NULL DEFAULT 0
);

-- 2. Question responses (one per user per question per day)
CREATE TABLE public.question_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES public.daily_questions(id),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id),
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  answer_text text NOT NULL,
  question_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (question_id, user_id, question_date)
);

-- Index on FK for RLS performance
CREATE INDEX idx_question_responses_relationship ON public.question_responses(relationship_id);
CREATE INDEX idx_question_responses_question_date ON public.question_responses(question_id, question_date);

-- 3. RLS: questions are read-only for authenticated
ALTER TABLE public.daily_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "daily_questions_select" ON public.daily_questions
  FOR SELECT USING (auth.role() = 'authenticated');

-- 4. RLS: responses scoped to relationship
ALTER TABLE public.question_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "question_responses_select" ON public.question_responses
  FOR SELECT USING (relationship_id = public.user_relationship_id());
CREATE POLICY "question_responses_insert" ON public.question_responses
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND relationship_id = public.user_relationship_id()
  );

-- 5. RPC: get today's question deterministically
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
  WHERE n.rn = ((p_date - '2025-01-01'::date) % t.cnt);
$$;

-- 6. Seed questions (60 total, 10 per category)

-- Gratitude
INSERT INTO public.daily_questions (category, question_text, sort_order) VALUES
  ('gratitude', 'What is something small your partner did recently that made you smile?', 1),
  ('gratitude', 'What quality do you admire most in your partner right now?', 2),
  ('gratitude', 'When was the last time your partner made your day better? What happened?', 3),
  ('gratitude', 'What is one thing your partner does that you sometimes take for granted?', 4),
  ('gratitude', 'If you had to thank your partner for one thing today, what would it be?', 5),
  ('gratitude', 'What is a memory with your partner that always makes you feel warm?', 6),
  ('gratitude', 'How has your partner supported you in a way that really mattered?', 7),
  ('gratitude', 'What is something your partner is great at that you could never do?', 8),
  ('gratitude', 'What made you fall in love with your partner? Is it still there?', 9),
  ('gratitude', 'Describe a moment this week when you felt lucky to have your partner.', 10);

-- Communication
INSERT INTO public.daily_questions (category, question_text, sort_order) VALUES
  ('communication', 'What is something you have been meaning to tell your partner but haven''t?', 11),
  ('communication', 'How do you prefer to receive bad news from your partner?', 12),
  ('communication', 'When do you feel most heard by your partner?', 13),
  ('communication', 'Is there a topic you both tend to avoid? Why do you think that is?', 14),
  ('communication', 'What is one thing your partner could say to you right now that would mean a lot?', 15),
  ('communication', 'How do you know when your partner is stressed without them saying it?', 16),
  ('communication', 'Do you feel comfortable being vulnerable with your partner? Why or why not?', 17),
  ('communication', 'What is the best conversation you have had with your partner recently?', 18),
  ('communication', 'How could you both improve the way you handle disagreements?', 19),
  ('communication', 'What is something you wish your partner understood about you better?', 20);

-- Conflict
INSERT INTO public.daily_questions (category, question_text, sort_order) VALUES
  ('conflict', 'What is a recent disagreement where you could have handled things better?', 21),
  ('conflict', 'When you are upset, what do you need most from your partner?', 22),
  ('conflict', 'Is there an unresolved issue between you two that still bothers you?', 23),
  ('conflict', 'What is your biggest trigger in arguments? Does your partner know?', 24),
  ('conflict', 'How do you typically react when you feel criticized by your partner?', 25),
  ('conflict', 'What would your ideal way of resolving a fight look like?', 26),
  ('conflict', 'Is there something you have forgiven your partner for but haven''t fully let go of?', 27),
  ('conflict', 'What is one compromise you are willing to make for the relationship?', 28),
  ('conflict', 'How do you know when an argument is actually about something deeper?', 29),
  ('conflict', 'After a fight, what helps you reconnect with your partner?', 30);

-- Love Languages
INSERT INTO public.daily_questions (category, question_text, sort_order) VALUES
  ('love_languages', 'What makes you feel most loved by your partner?', 31),
  ('love_languages', 'Do you prefer words of affirmation, gifts, quality time, acts of service, or physical touch?', 32),
  ('love_languages', 'When was the last time you felt deeply connected to your partner?', 33),
  ('love_languages', 'What is something your partner does that fills your emotional tank?', 34),
  ('love_languages', 'How do you prefer to show love vs. how does your partner prefer to receive it?', 35),
  ('love_languages', 'What physical gesture from your partner makes you feel safe?', 36),
  ('love_languages', 'Would you rather receive a heartfelt letter or a surprise date night?', 37),
  ('love_languages', 'What is the most romantic thing your partner has ever done for you?', 38),
  ('love_languages', 'How important is verbal affirmation to you on a scale of 1-10?', 39),
  ('love_languages', 'Describe your perfect evening together with no distractions.', 40);

-- Future
INSERT INTO public.daily_questions (category, question_text, sort_order) VALUES
  ('future', 'Where do you see your relationship in 5 years?', 41),
  ('future', 'What is one goal you would love to achieve together as a couple?', 42),
  ('future', 'If money was not an issue, where would you live together?', 43),
  ('future', 'What is one tradition you would like to start as a couple?', 44),
  ('future', 'How do you feel about how you both handle finances together?', 45),
  ('future', 'What is something new you would like to try with your partner?', 46),
  ('future', 'Do you feel you are both growing in the same direction? Why or why not?', 47),
  ('future', 'What is a dream you have not shared with your partner yet?', 48),
  ('future', 'How would you like to celebrate your next anniversary?', 49),
  ('future', 'What kind of old couple do you want to be?', 50);

-- Fun
INSERT INTO public.daily_questions (category, question_text, sort_order) VALUES
  ('fun', 'If you could relive one date with your partner, which would it be?', 51),
  ('fun', 'What song reminds you of your partner and why?', 52),
  ('fun', 'If your relationship was a movie, what genre would it be?', 53),
  ('fun', 'What is the funniest thing that has happened between you two?', 54),
  ('fun', 'If you could travel anywhere together tomorrow, where would you go?', 55),
  ('fun', 'What is your partner''s most endearing quirk?', 56),
  ('fun', 'What would your partner''s superhero name be and why?', 57),
  ('fun', 'If you had to cook your partner one meal for the rest of your lives, what would it be?', 58),
  ('fun', 'What is a hobby you would love to pick up together?', 59),
  ('fun', 'Describe your partner in three emojis.', 60);

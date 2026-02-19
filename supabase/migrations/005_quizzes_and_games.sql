-- ============================================
-- Galia: Migration 005 - Quizzes & Games
-- ============================================

-- ==================
-- QUIZZES
-- ==================

CREATE TABLE public.quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  question_count smallint NOT NULL DEFAULT 5,
  sort_order smallint NOT NULL DEFAULT 0
);

CREATE TABLE public.quiz_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  statement_text text NOT NULL,
  sort_order smallint NOT NULL DEFAULT 0
);

CREATE INDEX idx_quiz_items_quiz ON public.quiz_items(quiz_id);

CREATE TABLE public.quiz_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id),
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  answers jsonb NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (quiz_id, user_id)
);

CREATE INDEX idx_quiz_responses_relationship ON public.quiz_responses(relationship_id);

-- ==================
-- GAMES
-- ==================

CREATE TABLE public.games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  game_type text NOT NULL CHECK (game_type IN ('you_or_me', 'this_or_that')),
  category text NOT NULL,
  sort_order smallint NOT NULL DEFAULT 0
);

CREATE TABLE public.game_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  options jsonb NOT NULL,
  sort_order smallint NOT NULL DEFAULT 0
);

CREATE INDEX idx_game_items_game ON public.game_items(game_id);

CREATE TABLE public.game_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.games(id),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id),
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  own_answers jsonb NOT NULL,
  partner_guesses jsonb NOT NULL,
  score smallint,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (game_id, user_id)
);

CREATE INDEX idx_game_responses_relationship ON public.game_responses(relationship_id);

-- ==================
-- RLS: Catalogs (read-only for authenticated)
-- ==================

ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "quizzes_select" ON public.quizzes
  FOR SELECT USING (auth.role() = 'authenticated');

ALTER TABLE public.quiz_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "quiz_items_select" ON public.quiz_items
  FOR SELECT USING (auth.role() = 'authenticated');

ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
CREATE POLICY "games_select" ON public.games
  FOR SELECT USING (auth.role() = 'authenticated');

ALTER TABLE public.game_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "game_items_select" ON public.game_items
  FOR SELECT USING (auth.role() = 'authenticated');

-- ==================
-- RLS: Responses (scoped to relationship)
-- ==================

ALTER TABLE public.quiz_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "quiz_responses_select" ON public.quiz_responses
  FOR SELECT USING (relationship_id = public.user_relationship_id());
CREATE POLICY "quiz_responses_insert" ON public.quiz_responses
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND relationship_id = public.user_relationship_id()
  );

ALTER TABLE public.game_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "game_responses_select" ON public.game_responses
  FOR SELECT USING (relationship_id = public.user_relationship_id());
CREATE POLICY "game_responses_insert" ON public.game_responses
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND relationship_id = public.user_relationship_id()
  );

-- ==================
-- SEED: Quizzes (12 quizzes, 5-6 items each)
-- ==================

-- Quiz 1: Communication Style
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Communication Style', 'Discover how you and your partner communicate and where you can grow together.', 'communication', 5, 1)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('I feel comfortable sharing my deepest feelings with my partner', 1),
  ('When we disagree, we listen to each other without interrupting', 2),
  ('My partner understands what I mean even when I struggle to express it', 3),
  ('We regularly check in about how our relationship is going', 4),
  ('I feel safe bringing up difficult topics with my partner', 5)
) AS t(statement, ord);

-- Quiz 2: Intimacy & Connection
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Intimacy & Connection', 'Explore how connected you feel physically and emotionally.', 'intimacy', 5, 2)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('I am satisfied with the level of physical affection in our relationship', 1),
  ('My partner makes me feel desired and attractive', 2),
  ('We are open about our needs and desires with each other', 3),
  ('I feel emotionally close to my partner after we are intimate', 4),
  ('We make time for romance even during busy periods', 5)
) AS t(statement, ord);

-- Quiz 3: Trust & Security
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Trust & Security', 'Understand how safe and secure you both feel in the relationship.', 'connection', 5, 3)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('I trust my partner completely with my vulnerabilities', 1),
  ('My partner follows through on their promises and commitments', 2),
  ('I feel secure in our relationship even when we are apart', 3),
  ('I believe my partner has my best interests at heart', 4),
  ('We can talk about jealousy or insecurity without it becoming a fight', 5)
) AS t(statement, ord);

-- Quiz 4: Gratitude & Appreciation
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Gratitude & Appreciation', 'See how well you express and receive appreciation as a couple.', 'gratitude', 5, 4)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('My partner regularly tells me what they appreciate about me', 1),
  ('I make an effort to notice and acknowledge the small things my partner does', 2),
  ('I feel valued and appreciated in this relationship', 3),
  ('We celebrate each other''s achievements, big and small', 4),
  ('I express gratitude to my partner at least once a day', 5)
) AS t(statement, ord);

-- Quiz 5: Conflict Resolution
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Conflict Resolution', 'Learn how you handle disagreements and where you can improve.', 'conflict', 5, 5)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('After a disagreement, we always find a way to reconnect', 1),
  ('I can express my frustration without saying things I regret', 2),
  ('My partner and I fight fair — no name-calling or bringing up the past', 3),
  ('We are able to compromise without one person always giving in', 4),
  ('I feel heard and understood even when we disagree', 5)
) AS t(statement, ord);

-- Quiz 6: Growth & Future
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Growth & Future', 'Explore whether you are growing together and share a vision for the future.', 'growth', 5, 6)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('We are both growing as individuals while growing as a couple', 1),
  ('We share a clear vision for our future together', 2),
  ('My partner supports my personal goals and ambitions', 3),
  ('We regularly talk about our dreams and plans for the future', 4),
  ('I feel excited about where our relationship is headed', 5)
) AS t(statement, ord);

-- Quiz 7: The Power of Appreciation
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('The Power of Appreciation', 'Research shows that couples who express gratitude have stronger bonds. How are you doing?', 'gratitude', 6, 7)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('I regularly tell my partner specific things I appreciate about them', 1),
  ('My partner notices my efforts even when they are small', 2),
  ('We say thank you to each other for everyday things', 3),
  ('I feel taken for granted sometimes', 4),
  ('We have a habit of pointing out what is going well, not just problems', 5),
  ('I know exactly what makes my partner feel most appreciated', 6)
) AS t(statement, ord);

-- Quiz 8: Keeping It Spicy
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Keeping It Spicy', 'Passion and satisfaction grow when couples communicate openly about desires.', 'intimacy', 6, 8)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('Our physical relationship is just as passionate as it was in the beginning', 1),
  ('I feel comfortable initiating physical intimacy', 2),
  ('My partner gives me open feedback about their desires', 3),
  ('We make effort to keep the spark alive, not just let it happen', 4),
  ('I enjoy learning more about what my partner likes', 5),
  ('I am satisfied with our physical relationship overall', 6)
) AS t(statement, ord);

-- Quiz 9: Emotional Support
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Emotional Support', 'How well do you show up for each other during tough times?', 'connection', 5, 9)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('When I am stressed, my partner knows how to comfort me', 1),
  ('I feel like my partner truly listens when I share a problem', 2),
  ('My partner asks how I am doing and genuinely wants to know', 3),
  ('I am good at recognizing when my partner needs support', 4),
  ('We can sit with difficult emotions together without trying to fix everything', 5)
) AS t(statement, ord);

-- Quiz 10: Quality Time
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Quality Time', 'Are you truly present when you are together, or just in the same room?', 'connection', 5, 10)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('We regularly spend intentional time together without screens', 1),
  ('I feel like my partner is fully present when we are together', 2),
  ('We have shared hobbies or activities we enjoy doing together', 3),
  ('Even on busy days, we find small moments to connect', 4),
  ('The quality of our time together matters more than the quantity', 5)
) AS t(statement, ord);

-- Quiz 11: Money & Partnership
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Money & Partnership', 'Financial alignment is one of the strongest predictors of relationship satisfaction.', 'growth', 5, 11)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('We are open and honest about our financial situation', 1),
  ('We share similar values when it comes to spending and saving', 2),
  ('Financial decisions are made together, not unilaterally', 3),
  ('Money is not a frequent source of tension between us', 4),
  ('We have talked about our financial goals as a couple', 5)
) AS t(statement, ord);

-- Quiz 12: Defensiveness Detox
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Defensiveness Detox', 'Defensiveness is one of the four biggest predictors of relationship breakdown. How do you score?', 'conflict', 6, 12)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('When my partner brings up a concern, my first reaction is to listen, not defend', 1),
  ('I can acknowledge my part in a problem without feeling attacked', 2),
  ('My partner can give me feedback without me shutting down', 3),
  ('I avoid saying "but" right after an apology', 4),
  ('I try to understand my partner''s perspective before explaining mine', 5),
  ('After receiving criticism, I can take time to reflect instead of reacting', 6)
) AS t(statement, ord);

-- ==================
-- SEED: Games (10 games, 5 items each)
-- ==================

-- Game 1: You or Me? — Daily Habits
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('You or Me? Daily Habits', 'Who does what in your daily routine? Answer about yourself, then guess your partner.', 'you_or_me', 'fun', 1)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Who hits snooze more in the morning?', '["Me", "My partner"]', 1),
  ('Who is more likely to forget their keys?', '["Me", "My partner"]', 2),
  ('Who spends more time getting ready?', '["Me", "My partner"]', 3),
  ('Who is the better cook?', '["Me", "My partner"]', 4),
  ('Who falls asleep first at night?', '["Me", "My partner"]', 5)
) AS t(question, opts, ord);

-- Game 2: You or Me? — Emotional Styles
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('You or Me? Emotional Styles', 'Explore how you each handle emotions. Answer honestly, then predict your partner.', 'you_or_me', 'connection', 2)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Who is more likely to cry during a movie?', '["Me", "My partner"]', 1),
  ('Who apologizes first after a fight?', '["Me", "My partner"]', 2),
  ('Who is better at reading the other''s mood?', '["Me", "My partner"]', 3),
  ('Who is more likely to bottle up their feelings?', '["Me", "My partner"]', 4),
  ('Who gives better pep talks?', '["Me", "My partner"]', 5)
) AS t(question, opts, ord);

-- Game 3: This or That? — Date Night
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('This or That? Date Night', 'Pick your ideal date scenario. Will your answers match?', 'this_or_that', 'fun', 3)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Ideal Friday night?', '["Cozy movie at home", "Dinner out at a restaurant"]', 1),
  ('Vacation style?', '["Beach and relaxation", "City and adventure"]', 2),
  ('Surprise date or planned date?', '["Surprise me!", "I like to know the plan"]', 3),
  ('Morning date or evening date?', '["Brunch date", "Late night date"]', 4),
  ('Cook together or order takeout?', '["Cook together", "Order something delicious"]', 5)
) AS t(question, opts, ord);

-- Game 4: This or That? — Love Preferences
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('This or That? Love Preferences', 'Discover how you each prefer to give and receive love.', 'this_or_that', 'connection', 4)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('How do you prefer to say I love you?', '["With words", "With actions"]', 1),
  ('When you are sad, what do you need?', '["A big hug", "Space to process"]', 2),
  ('Best way to start the day together?', '["Cuddle in bed", "Have breakfast together"]', 3),
  ('How do you like to celebrate good news?', '["Go out and celebrate", "Quiet moment together"]', 4),
  ('What feels more romantic?', '["A handwritten note", "A spontaneous kiss"]', 5)
) AS t(question, opts, ord);

-- Game 5: You or Me? — Social Life
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('You or Me? Social Life', 'Who is the social butterfly and who is the homebody? Find out.', 'you_or_me', 'fun', 5)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Who is more likely to say yes to a last-minute plan?', '["Me", "My partner"]', 1),
  ('Who talks more at a dinner party?', '["Me", "My partner"]', 2),
  ('Who is better at remembering people''s names?', '["Me", "My partner"]', 3),
  ('Who would rather stay home on a Saturday night?', '["Me", "My partner"]', 4),
  ('Who is more likely to make friends with a stranger?', '["Me", "My partner"]', 5)
) AS t(question, opts, ord);

-- Game 6: You or Me? — Decision Makers
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('You or Me? Decision Makers', 'Who takes charge and who goes with the flow? Test how well you know each other.', 'you_or_me', 'connection', 6)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Who picks the restaurant most often?', '["Me", "My partner"]', 1),
  ('Who is more decisive when shopping?', '["Me", "My partner"]', 2),
  ('Who plans the vacations?', '["Me", "My partner"]', 3),
  ('Who handles the bills and finances?', '["Me", "My partner"]', 4),
  ('Who usually decides what to watch?', '["Me", "My partner"]', 5)
) AS t(question, opts, ord);

-- Game 7: This or That? — Communication
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('This or That? Communication', 'How do you prefer to connect? See if you are on the same page.', 'this_or_that', 'communication', 7)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('When something bothers you?', '["Talk about it right away", "Sleep on it first"]', 1),
  ('How do you prefer to apologize?', '["Face to face", "With a thoughtful message"]', 2),
  ('Deep conversations are best...', '["Late at night in bed", "During a walk together"]', 3),
  ('When your partner is venting?', '["I want to help fix it", "I just listen and validate"]', 4),
  ('Checking in during the day?', '["Quick voice note", "A sweet text message"]', 5)
) AS t(question, opts, ord);

-- Game 8: You or Me? — Domestic Quirks
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('You or Me? Domestic Quirks', 'Every couple has their quirks at home. How well do you know yours?', 'you_or_me', 'fun', 8)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Who leaves more dishes in the sink?', '["Me", "My partner"]', 1),
  ('Who is more likely to hog the blanket?', '["Me", "My partner"]', 2),
  ('Who controls the thermostat?', '["Me", "My partner"]', 3),
  ('Who is messier in the bathroom?', '["Me", "My partner"]', 4),
  ('Who eats the other''s leftovers?', '["Me", "My partner"]', 5)
) AS t(question, opts, ord);

-- Game 9: This or That? — Conflict Style
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('This or That? Conflict Style', 'Understanding how you each handle conflict is the first step to resolving it better.', 'this_or_that', 'conflict', 9)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('After a fight, you need...', '["Time alone to cool down", "To talk it out immediately"]', 1),
  ('When you are wrong, you...', '["Admit it quickly", "Need a moment to accept it"]', 2),
  ('You would rather...', '["Compromise and move on", "Fully resolve the issue even if it takes time"]', 3),
  ('When frustrated, you tend to...', '["Go quiet", "Express it openly"]', 4),
  ('Making up after a fight?', '["A genuine apology", "A warm hug without words"]', 5)
) AS t(question, opts, ord);

-- Game 10: This or That? — Future Dreams
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('This or That? Future Dreams', 'Do you share the same dreams for the future? Only one way to find out.', 'this_or_that', 'growth', 10)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Dream home?', '["Apartment in the city", "House in the countryside"]', 1),
  ('Retirement style?', '["Traveling the world", "Quiet life with a garden"]', 2),
  ('Work-life balance?', '["Career-focused, then relax later", "Balance from the start"]', 3),
  ('Ideal weekend in 10 years?', '["Family barbecue at home", "Exploring somewhere new"]', 4),
  ('Legacy as a couple?', '["Known for our adventures", "Known for our warmth and hospitality"]', 5)
) AS t(question, opts, ord);

-- ==================
-- SEED: Additional daily questions (40 more, diverse categories)
-- ==================

INSERT INTO public.daily_questions (category, question_text, sort_order) VALUES
  ('gratitude', 'What is one way your partner made your life easier this week?', 61),
  ('gratitude', 'Name a strength of your partner that you sometimes forget to acknowledge.', 62),
  ('gratitude', 'What is something your partner does for others that makes you proud?', 63),
  ('gratitude', 'Describe a moment recently when your partner surprised you in a good way.', 64),
  ('gratitude', 'What is your favorite thing about the way your partner laughs?', 65),
  ('communication', 'What is one thing you wish you could explain better to your partner?', 66),
  ('communication', 'When do you feel most heard in this relationship?', 67),
  ('communication', 'What is the best piece of advice your partner has ever given you?', 68),
  ('communication', 'How do you know when your partner needs space vs. when they need closeness?', 69),
  ('communication', 'What topic do you both find easiest to talk about? Why do you think that is?', 70),
  ('conflict', 'What is one thing you could do differently next time you disagree?', 71),
  ('conflict', 'When tensions rise, what is the one thing that always helps you both calm down?', 72),
  ('conflict', 'Is there a recurring argument you would like to finally resolve? What is it about?', 73),
  ('conflict', 'What does a sincere apology look like to you?', 74),
  ('conflict', 'What is one boundary you would like to set together to protect your relationship?', 75),
  ('love_languages', 'What is the smallest gesture that makes you feel most loved?', 76),
  ('love_languages', 'How do you prefer your partner to comfort you after a hard day?', 77),
  ('love_languages', 'What is one physical gesture from your partner that instantly makes you feel safe?', 78),
  ('love_languages', 'Would you rather receive a surprise gift or undivided attention for an evening?', 79),
  ('love_languages', 'What does your partner do that fills your emotional tank the most?', 80),
  ('future', 'What is one tradition you would love to start together this year?', 81),
  ('future', 'If you could design your perfect day together ten years from now, what would it look like?', 82),
  ('future', 'What is a skill or hobby you would love to learn together?', 83),
  ('future', 'How do you want to celebrate your next big milestone as a couple?', 84),
  ('future', 'What kind of home do you dream of sharing together?', 85),
  ('fun', 'If your partner were a character in a movie, who would they be and why?', 86),
  ('fun', 'What is the most ridiculous thing you and your partner have ever argued about?', 87),
  ('fun', 'If you could swap lives with your partner for one day, what would you do first?', 88),
  ('fun', 'What is a guilty pleasure you and your partner share?', 89),
  ('fun', 'Describe your partner using only three emojis. Explain your choices.', 90),
  ('fun', 'If you had to pick one song as your relationship anthem, what would it be?', 91),
  ('fun', 'What is the weirdest habit your partner has that you secretly love?', 92),
  ('love_languages', 'What makes you feel most connected: a long conversation, physical touch, or doing something together?', 93),
  ('communication', 'What is something you have been meaning to tell your partner but keep forgetting?', 94),
  ('gratitude', 'If you could thank your partner for one thing from the past month, what would it be?', 95),
  ('conflict', 'When was the last time your partner handled a disagreement in a way that impressed you?', 96),
  ('future', 'What is one fear about the future you would like to talk about together?', 97),
  ('connection', 'What is a memory from your early days together that still gives you butterflies?', 98),
  ('connection', 'What is one thing your partner does not know about how much they have changed your life?', 99),
  ('connection', 'If you had to describe the feeling of being with your partner in one word, what would it be?', 100);

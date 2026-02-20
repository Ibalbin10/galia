-- ============================================
-- Galia: Migration 009 - Multiple Choice Games
-- ============================================

-- Update CHECK constraint to allow 'multiple_choice' game type
ALTER TABLE public.games DROP CONSTRAINT IF EXISTS games_game_type_check;
ALTER TABLE public.games ADD CONSTRAINT games_game_type_check
  CHECK (game_type IN ('you_or_me', 'this_or_that', 'multiple_choice'));

-- ==================
-- GAMES (10 new, sort_order 21-30)
-- ==================

-- Game 21: Defining Trust
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('Defining Trust', 'Trust means different things to different people. What does it look like for each of you?', 'multiple_choice', 'conflict', 21)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('For you, trust in a relationship is built mainly through...', '["Consistent actions over time", "Open and honest communication", "Respecting boundaries without being asked", "Showing up during difficult moments", "Something else"]', 1),
  ('When trust feels shaky, your first instinct is to...', '["Talk about it directly with your partner", "Pull back and observe before saying anything", "Try harder to prove your own trustworthiness", "Wait for your partner to notice and bring it up", "Something else"]', 2),
  ('The hardest part of trusting someone fully is...', '["Letting go of past experiences", "Accepting you cannot control everything", "Being vulnerable enough to be hurt", "Trusting yourself to handle betrayal if it happens", "Something else"]', 3),
  ('You feel most trusted by your partner when they...', '["Share something they have not told anyone else", "Give you space without questioning your intentions", "Ask for your honest opinion on something important", "Defend you when you are not in the room", "Something else"]', 4),
  ('A non-negotiable for trust in your relationship is...', '["Never lying, even about small things", "Keeping promises no matter what", "Being transparent about feelings even when uncomfortable", "Not keeping secrets that affect the relationship", "Something else"]', 5)
) AS t(question, opts, ord);

-- Game 22: Repair in Action
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('Repair in Action', 'After conflict, how do you and your partner show accountability and make things right?', 'multiple_choice', 'conflict', 22)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('When you know you have hurt your partner, the first thing you do is...', '["Apologize immediately even if you do not fully understand why they are hurt", "Take time to reflect before approaching them", "Ask them to explain what went wrong so you can own it", "Show through actions that you are sorry before saying the words", "Something else"]', 1),
  ('Accountability in a relationship means...', '["Admitting fault without making excuses", "Changing the behavior, not just saying sorry", "Being willing to hear how your actions affected your partner", "Taking responsibility even when it was not entirely your fault", "Something else"]', 2),
  ('After a big argument, you feel repaired when...', '["Your partner acknowledges what they did", "You both agree on what to do differently next time", "There is physical closeness again like a hug or holding hands", "Enough time passes and things feel normal again", "Something else"]', 3),
  ('The apology that means the most to you sounds like...', '["I was wrong and I see how that hurt you", "I understand why you feel that way and I will do better", "I should have listened to you sooner", "Here is what I am going to change going forward", "Something else"]', 4),
  ('The hardest part about being accountable is...', '["Admitting you were wrong in the moment", "Not getting defensive when your partner explains how they feel", "Following through on the change you promised", "Forgiving yourself after you have owned it", "Something else"]', 5)
) AS t(question, opts, ord);

-- Game 23: Repair or Retreat?
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('Repair or Retreat?', 'When tension rises, do you lean in or pull back? Discover your repair patterns.', 'multiple_choice', 'conflict', 23)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('When you feel tension building between you and your partner, you usually...', '["Address it immediately before it grows", "Wait for the right moment to bring it up", "Hope it resolves on its own", "Drop hints and hope your partner picks up on them", "Something else"]', 1),
  ('After a heated argument your go-to move is...', '["Reach out with a peace offering like a text or gesture", "Give space and wait for things to cool down", "Pretend nothing happened and move on", "Reflect alone and come back with a plan to talk", "Something else"]', 2),
  ('When your partner tries to repair after a fight you...', '["Welcome it and engage right away", "Appreciate it but need more time before fully engaging", "Feel suspicious about whether the repair is genuine", "Accept it on the surface but still feel unresolved inside", "Something else"]', 3),
  ('The thing that makes you retreat instead of repair is...', '["Feeling like your partner is not really listening", "Being overwhelmed by your own emotions", "Fear of making things worse by saying the wrong thing", "Past experiences where repair attempts were rejected", "Something else"]', 4),
  ('You know a conflict is truly resolved when...', '["You can talk about it calmly without either person getting upset", "You both feel heard and understood", "There has been a visible change in behavior", "You can laugh about it together", "Something else"]', 5)
) AS t(question, opts, ord);

-- Game 24: Reaching Back In
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('Reaching Back In', 'After distance or disconnection, how do you find your way back to each other?', 'multiple_choice', 'connection', 24)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('When you feel disconnected from your partner the first thing you notice is...', '["Less physical touch between you", "Conversations becoming surface level", "Spending more time apart without missing each other", "A general sense of loneliness even when together", "Something else"]', 1),
  ('Your natural way of reconnecting after distance is...', '["Planning something special just for the two of you", "Having an honest conversation about the distance", "Small gestures like a longer hug or a sweet message", "Simply spending quiet time together without pressure", "Something else"]', 2),
  ('The biggest barrier to reconnecting is usually...', '["Pride or not wanting to be the first to reach out", "Not knowing what to say or where to start", "Busyness and life getting in the way", "Fear that the distance means something is really wrong", "Something else"]', 3),
  ('You feel most reconnected when...', '["You share a genuine laugh together", "Your partner opens up about something vulnerable", "There is physical closeness without it being forced", "You do something together that reminds you why you chose each other", "Something else"]', 4),
  ('If you could ask your partner for one thing after a period of distance it would be...', '["Just hold me without needing to talk about it", "Tell me what you have been feeling", "Let us do something fun together to reset", "Reassure me that we are okay", "Something else"]', 5)
) AS t(question, opts, ord);

-- Game 25: Maintaining Mystery
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('Maintaining Mystery', 'Long-term love needs curiosity. How do you keep the spark of discovery alive?', 'multiple_choice', 'intimacy', 25)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('The thing that keeps you most intrigued about your partner is...', '["They still surprise me with their thoughts and opinions", "They have passions and interests I do not fully understand", "The way they handle new situations reveals new sides of them", "They keep evolving as a person", "Something else"]', 1),
  ('You bring mystery into your relationship by...', '["Maintaining your own hobbies and friendships", "Occasionally planning surprises or spontaneous moments", "Not sharing every single thought and keeping some things just for yourself", "Continuing to grow and learn new things", "Something else"]', 2),
  ('The biggest threat to mystery in a long-term relationship is...', '["Falling into the same routine every single day", "Assuming you already know everything about your partner", "Stopping the effort to impress or surprise each other", "Losing your individual identity in the relationship", "Something else"]', 3),
  ('You feel most attracted to your partner when...', '["You see them passionate about something", "They do something unexpected", "They look at you the way they used to in the beginning", "You catch a glimpse of them through someone else''s eyes", "Something else"]', 4),
  ('To keep things fresh in your relationship you would most want to...', '["Travel somewhere completely new together", "Start a new hobby or project as a couple", "Have deeper conversations about topics you have never explored", "Create more space for individual growth", "Something else"]', 5)
) AS t(question, opts, ord);

-- Game 26: Your Trust Timeline
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('Your Trust Timeline', 'How has your relationship with trust evolved over your life and within your partnership?', 'multiple_choice', 'growth', 26)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Growing up, the safest way for you to approach trust was to...', '["Give it freely and assume the best in people", "Wait and see if actions matched words over time", "Keep expectations low to avoid disappointment", "Stay guarded until there was no choice but to trust", "Something else"]', 1),
  ('The moment you first truly trusted your partner was when...', '["They kept a promise that would have been easy to break", "They showed up during a hard time without being asked", "They were honest about something that made them look bad", "It happened gradually and there was no single moment", "Something else"]', 2),
  ('Since being together, your ability to trust has...', '["Grown stronger because of how safe they make you feel", "Fluctuated depending on the phase of the relationship", "Been tested but ultimately deepened", "Stayed about the same as when you first met", "Something else"]', 3),
  ('The trust lesson you wish you had learned earlier is...', '["Trust is not all or nothing, it is built in layers", "Trusting someone does not mean they will never hurt you", "You have to trust yourself before you can fully trust someone else", "Vulnerability is not weakness, it is the foundation of trust", "Something else"]', 4),
  ('Looking ahead, the one thing that would deepen trust even more is...', '["More open conversations about fears and insecurities", "Following through consistently on small commitments", "Creating new experiences that challenge you both", "Giving each other the benefit of the doubt more often", "Something else"]', 5)
) AS t(question, opts, ord);

-- Game 27: Apology Languages
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('Apology Languages', 'Not all apologies land the same way. What does a meaningful apology look like for you?', 'multiple_choice', 'communication', 27)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('When you owe your partner an apology, your instinct is to...', '["Say sorry right away even if you are still processing", "Write a message because you express yourself better in writing", "Show it through a gesture or act of service", "Wait until you fully understand what happened before apologizing", "Something else"]', 1),
  ('An apology feels incomplete to you if it does not include...', '["Acknowledgment of what specifically went wrong", "An explanation of why it will not happen again", "Emotional sincerity, not just the right words", "A clear action step to make amends", "Something else"]', 2),
  ('The worst kind of apology is one that...', '["Includes the word but, like I am sorry but you also...", "Feels rushed just to end the argument", "Puts the blame back on you for being upset", "Is repeated for the same thing without any real change", "Something else"]', 3),
  ('After your partner apologizes, you need...', '["Time to process before you can fully accept it", "A conversation about what led to the situation", "Physical reassurance like a hug", "To see changed behavior before you feel resolved", "Something else"]', 4),
  ('The most healing apology you have ever received made you feel...', '["Truly seen and understood", "Like the person took full responsibility without excuses", "Safe to be vulnerable again", "Like the relationship actually grew stronger from the conflict", "Something else"]', 5)
) AS t(question, opts, ord);

-- Game 28: Boundary Check
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('Boundary Check', 'Healthy boundaries protect the relationship. How do you set and respect them?', 'multiple_choice', 'growth', 28)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('When you need to set a boundary with your partner, you usually...', '["Say it directly and clearly", "Hint at it and hope they pick up on it", "Wait until it has been crossed multiple times before speaking up", "Struggle with guilt even though you know it is necessary", "Something else"]', 1),
  ('The boundary you find hardest to communicate is around...', '["Alone time and personal space", "How you spend money", "Family and in-law involvement", "Emotional energy and how much you can give", "Something else"]', 2),
  ('When your partner sets a boundary, your first reaction is...', '["Respect it immediately without question", "Want to understand the reason behind it", "Feel a bit hurt even though you know it is healthy", "Worry that it means something is wrong between you", "Something else"]', 3),
  ('The sign that a boundary is being respected in your relationship is...', '["Neither of you feels resentful", "You can bring up needs without fear of conflict", "Your partner remembers and honors it without reminders", "You both feel more connected, not less", "Something else"]', 4),
  ('If you could establish one new boundary guilt-free it would be...', '["More uninterrupted personal time", "Clearer division of household responsibilities", "Limits on work bleeding into relationship time", "More honest conversations even when the truth is uncomfortable", "Something else"]', 5)
) AS t(question, opts, ord);

-- Game 29: Attachment Styles
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('Attachment Styles', 'How you connect, react, and seek closeness says a lot. Explore your attachment patterns together.', 'multiple_choice', 'connection', 29)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('When your partner seems distant or preoccupied, you tend to...', '["Reach out and ask if everything is okay", "Give them space but feel anxious inside", "Match their distance and pull back too", "Try to do something nice to bring them closer", "Something else"]', 1),
  ('In moments of stress, you feel most secure when your partner...', '["Is physically present and close", "Verbally reassures you that everything is fine", "Gives you space to process on your own", "Takes action to help solve the problem", "Something else"]', 2),
  ('The thing you struggle with most in relationships is...', '["Fear of being too needy or clingy", "Difficulty opening up and being vulnerable", "Worrying that your partner will leave", "Balancing independence with intimacy", "Something else"]', 3),
  ('You feel most loved and secure when...', '["Your partner prioritizes time with you", "You can be yourself without fear of judgment", "There is a healthy balance of togetherness and independence", "Your partner is consistent and predictable in their affection", "Something else"]', 4),
  ('The attachment pattern you most want to work on is...', '["Being more comfortable with closeness", "Communicating needs instead of withdrawing", "Trusting that your partner will stay", "Allowing yourself to depend on someone", "Something else"]', 5)
) AS t(question, opts, ord);

-- Game 30: Fighting Fair
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('Fighting Fair', 'Every couple fights. The question is whether you fight in a way that builds or breaks.', 'multiple_choice', 'conflict', 30)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('During an argument, the thing you find hardest to avoid is...', '["Raising your voice or getting heated", "Shutting down and going silent", "Bringing up past issues that are unrelated", "Being sarcastic or dismissive", "Something else"]', 1),
  ('Your unspoken rule during conflict is...', '["Never go to bed angry", "No name-calling or personal attacks, ever", "Take a break if emotions get too intense", "Always come back to the issue even if it is uncomfortable", "Something else"]', 2),
  ('The moment a fight crosses the line for you is when...', '["Words are used to intentionally hurt", "One person completely shuts down and refuses to engage", "The argument becomes about winning instead of understanding", "Past mistakes are weaponized", "Something else"]', 3),
  ('After a fight, the first step toward peace for you is...', '["A genuine apology from whoever was wrong", "Physical closeness like a hug or touch", "A calm conversation about what just happened", "Some time apart to cool down and reflect", "Something else"]', 4),
  ('The one thing you wish your partner understood about how you fight is...', '["When I go quiet it does not mean I do not care", "I need time before I can talk about it rationally", "I fight because I care, not because I want to win", "I am harder on myself about our fights than you realize", "Something else"]', 5)
) AS t(question, opts, ord);

-- ============================================
-- Galia: Migration 006 - More Quizzes & Games
-- ============================================

-- ==================
-- QUIZZES (20 new, sort_order 13-32)
-- ==================

-- Quiz 13: Active Listening
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Active Listening', 'Great relationships start with truly hearing each other. How well do you listen?', 'communication', 5, 13)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('I put my phone away when my partner is talking to me', 1),
  ('I ask follow-up questions when my partner shares something important', 2),
  ('My partner would say I am a good listener', 3),
  ('I can repeat back what my partner said in my own words accurately', 4),
  ('I resist the urge to plan my response while my partner is still speaking', 5)
) AS t(statement, ord);

-- Quiz 14: Unspoken Language
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Unspoken Language', 'So much of love is communicated without words. How fluent are you in your partner''s nonverbal cues?', 'communication', 5, 14)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('I can tell how my partner is feeling just by looking at their face', 1),
  ('We often communicate with a look across the room that only we understand', 2),
  ('I notice when my partner''s body language does not match their words', 3),
  ('Physical touch between us often says more than words could', 4),
  ('I pay attention to what my partner does not say as much as what they do', 5)
) AS t(statement, ord);

-- Quiz 15: Digital Connection
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Digital Connection', 'Screens are everywhere. How well do you navigate technology as a couple?', 'communication', 6, 15)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('We have unspoken or agreed-upon rules about phone use during quality time', 1),
  ('I do not feel like I am competing with a screen for my partner''s attention', 2),
  ('We use texting during the day to stay connected, not just for logistics', 3),
  ('Social media does not create jealousy or tension between us', 4),
  ('We can have a full evening together without both being on our phones', 5),
  ('I feel comfortable asking my partner to put their phone down', 6)
) AS t(statement, ord);

-- Quiz 16: Desire & Attraction
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Desire & Attraction', 'Long-term desire requires intention. Are you both nurturing the spark?', 'intimacy', 5, 16)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('I still feel a rush of attraction when I see my partner', 1),
  ('We flirt with each other even though we are in a committed relationship', 2),
  ('I make an effort to look and feel attractive for my partner', 3),
  ('My partner knows what makes me feel desired', 4),
  ('We talk openly about what we find attractive in each other', 5)
) AS t(statement, ord);

-- Quiz 17: Physical Vulnerability
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Physical Vulnerability', 'True intimacy means being comfortable in your most unguarded moments.', 'intimacy', 5, 17)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('I feel comfortable being physically vulnerable around my partner', 1),
  ('My partner makes me feel safe to express my physical needs', 2),
  ('I do not feel judged by my partner about my body', 3),
  ('We can laugh together during intimate moments without it feeling awkward', 4),
  ('I trust my partner with my physical boundaries completely', 5)
) AS t(statement, ord);

-- Quiz 18: Spontaneous Romance
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Spontaneous Romance', 'The best romantic moments often are not planned. How spontaneous is your love?', 'intimacy', 6, 18)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('My partner surprises me with small romantic gestures', 1),
  ('I do not need a special occasion to do something romantic for my partner', 2),
  ('We are both good at creating unexpected moments of connection', 3),
  ('Our best memories together were often unplanned', 4),
  ('I feel like romance is woven into our everyday life, not just saved for dates', 5),
  ('We try new things together without overthinking it', 6)
) AS t(statement, ord);

-- Quiz 19: Couple Rituals
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Couple Rituals', 'Rituals create stability and belonging. What rhythms define your relationship?', 'connection', 5, 19)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('We have daily rituals that help us stay connected', 1),
  ('There are traditions that are uniquely ours as a couple', 2),
  ('We have a way of greeting each other that makes us feel special', 3),
  ('We protect our couple time even when life gets hectic', 4),
  ('Our routines together bring me comfort and joy', 5)
) AS t(statement, ord);

-- Quiz 20: Emotional Presence
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Emotional Presence', 'Being there physically is not enough. Are you truly present with each other?', 'connection', 5, 20)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('When my partner talks, I give them my full attention', 1),
  ('I can sense when my partner needs me even before they ask', 2),
  ('We share comfortable silences without feeling the need to fill them', 3),
  ('My partner makes me feel like I am the most important person in the room', 4),
  ('I am emotionally available for my partner even on my toughest days', 5)
) AS t(statement, ord);

-- Quiz 21: Laughing Together
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Laughing Together', 'Couples who laugh together last longer. How strong is your humor bond?', 'connection', 5, 21)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('We laugh together every single day', 1),
  ('My partner is one of the funniest people I know', 2),
  ('We have inside jokes that no one else would understand', 3),
  ('We can use humor to lighten the mood even during tense moments', 4),
  ('Laughing with my partner is one of my favorite things about our relationship', 5)
) AS t(statement, ord);

-- Quiz 22: Nostalgia & Memories
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Nostalgia & Memories', 'Remembering your story strengthens your bond. How well do you cherish your shared history?', 'connection', 5, 22)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('We often reminisce about happy memories together', 1),
  ('I remember small details from our early days that my partner has forgotten', 2),
  ('We celebrate the anniversary of meaningful moments, not just the big ones', 3),
  ('Looking back on our journey together makes me feel proud', 4),
  ('We actively create new memories, not just rely on old ones', 5)
) AS t(statement, ord);

-- Quiz 23: Silent Gratitude
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Silent Gratitude', 'Gratitude is not always spoken. Do you notice the quiet ways your partner shows love?', 'gratitude', 5, 23)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('I notice the small things my partner does that they never mention', 1),
  ('My partner shows love through actions more than words, and I recognize it', 2),
  ('I appreciate the invisible labor my partner puts into our life together', 3),
  ('I make sure my partner knows I do not take their efforts for granted', 4),
  ('I pay attention to the sacrifices my partner makes without being asked', 5)
) AS t(statement, ord);

-- Quiz 24: Recognizing Sacrifice
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Recognizing Sacrifice', 'Every relationship involves give and take. Do you both feel seen for what you give?', 'gratitude', 6, 24)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('My partner acknowledges the compromises I have made for us', 1),
  ('I regularly think about what my partner has given up to be with me', 2),
  ('We both feel the balance of giving and receiving is fair', 3),
  ('I thank my partner for the hard things, not just the pleasant ones', 4),
  ('When my partner sacrifices something for me, I make sure they know it matters', 5),
  ('We talk openly about the trade-offs we each make for the relationship', 6)
) AS t(statement, ord);

-- Quiz 25: The Stonewalling Trap
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('The Stonewalling Trap', 'Shutting down during conflict is one of the most damaging patterns. How do you score?', 'conflict', 5, 25)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('When overwhelmed in an argument, I tell my partner I need a break instead of going silent', 1),
  ('I do not withdraw or shut down when my partner brings up a problem', 2),
  ('My partner feels they can reach me even during our hardest conversations', 3),
  ('I come back to unfinished conversations instead of hoping they go away', 4),
  ('I recognize when I am shutting down and actively work to stay engaged', 5)
) AS t(statement, ord);

-- Quiz 26: Repair Attempts
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Repair Attempts', 'The ability to repair after conflict predicts relationship success more than the conflict itself.', 'conflict', 5, 26)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('After a fight, one of us always makes the first move to reconnect', 1),
  ('We can use humor or a gentle touch to de-escalate an argument', 2),
  ('I recognize and respond positively when my partner tries to make peace', 3),
  ('We do not let conflicts linger for days without attempting to resolve them', 4),
  ('I know what repair attempts work best for my partner', 5)
) AS t(statement, ord);

-- Quiz 27: Breaking Toxic Patterns
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Breaking Toxic Patterns', 'Every couple has patterns. Are yours helping or hurting?', 'conflict', 6, 27)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('We do not use the silent treatment as a weapon', 1),
  ('Neither of us brings up past mistakes during current arguments', 2),
  ('We avoid keeping score of who did what wrong', 3),
  ('I do not use sarcasm or contempt when I am frustrated with my partner', 4),
  ('We address problems directly instead of being passive-aggressive', 5),
  ('I can disagree with my partner without questioning the entire relationship', 6)
) AS t(statement, ord);

-- Quiz 28: The Art of Forgiveness
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('The Art of Forgiveness', 'Forgiveness is not forgetting — it is choosing the relationship over the grudge.', 'conflict', 5, 28)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('When my partner genuinely apologizes, I can let go and move forward', 1),
  ('I do not hold grudges against my partner for past mistakes', 2),
  ('I understand that forgiving does not mean I have to forget', 3),
  ('We can talk about past hurts without it turning into a new argument', 4),
  ('I believe my partner is capable of growth and change', 5)
) AS t(statement, ord);

-- Quiz 29: Healthy Independence
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Healthy Independence', 'The strongest couples maintain their individuality. How balanced is your togetherness?', 'growth', 5, 29)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('I have hobbies and interests outside of our relationship that my partner supports', 1),
  ('We both have friendships independent of each other', 2),
  ('I do not feel guilty spending time on my own', 3),
  ('My partner encourages me to pursue things that are just for me', 4),
  ('We are two whole individuals who choose to be together, not two halves of one whole', 5)
) AS t(statement, ord);

-- Quiz 30: Shared Values
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Shared Values', 'Alignment on core values is the foundation of lasting love. How aligned are you?', 'growth', 6, 30)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('We agree on what matters most in life', 1),
  ('Our views on family and children are aligned', 2),
  ('We share similar attitudes toward work and ambition', 3),
  ('Our moral compasses point in the same direction', 4),
  ('We have discussed and respect each other''s views on religion or spirituality', 5),
  ('When we face a big decision, our instincts usually align', 6)
) AS t(statement, ord);

-- Quiz 31: Evolving Roles
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Evolving Roles', 'Relationships change over time. Are you both adapting to who you are becoming?', 'growth', 5, 31)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('We regularly renegotiate household responsibilities based on our current lives', 1),
  ('I do not expect my partner to be the same person they were when we met', 2),
  ('We adapt well when one of us goes through a major life change', 3),
  ('Neither of us is stuck in a role that no longer fits', 4),
  ('We talk about how our needs have changed over time', 5)
) AS t(statement, ord);

-- Quiz 32: Weathering Change
WITH q AS (
  INSERT INTO public.quizzes (title, description, category, question_count, sort_order)
  VALUES ('Weathering Change', 'Life throws curveballs. Do you face them as a team?', 'growth', 5, 32)
  RETURNING id
)
INSERT INTO public.quiz_items (quiz_id, statement_text, sort_order)
SELECT q.id, t.statement, t.ord FROM q,
(VALUES
  ('When life gets stressful, we pull closer together instead of drifting apart', 1),
  ('We have survived a difficult period and come out stronger', 2),
  ('I trust that we can handle whatever life throws at us', 3),
  ('We make big decisions together, even when we are scared', 4),
  ('Change feels less intimidating because I have my partner by my side', 5)
) AS t(statement, ord);

-- ==================
-- GAMES (10 new, sort_order 11-20)
-- ==================

-- Game 11: You or Me? — Travel Habits
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('You or Me? Travel Habits', 'Every couple travels differently. Who is the planner and who is the adventurer?', 'you_or_me', 'fun', 11)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Who overpacks for every trip?', '["Me", "My partner"]', 1),
  ('Who is the navigator with the map?', '["Me", "My partner"]', 2),
  ('Who always wants to try the local food?', '["Me", "My partner"]', 3),
  ('Who is more likely to talk to strangers while traveling?', '["Me", "My partner"]', 4),
  ('Who falls asleep first on a long flight?', '["Me", "My partner"]', 5)
) AS t(question, opts, ord);

-- Game 12: You or Me? — Morning Routines
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('You or Me? Morning Routines', 'How you start the day says a lot. Do you really know each other''s mornings?', 'you_or_me', 'fun', 12)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Who is the morning person?', '["Me", "My partner"]', 1),
  ('Who checks their phone first thing?', '["Me", "My partner"]', 2),
  ('Who takes longer in the shower?', '["Me", "My partner"]', 3),
  ('Who needs coffee before they can function?', '["Me", "My partner"]', 4),
  ('Who is grumpier in the morning?', '["Me", "My partner"]', 5)
) AS t(question, opts, ord);

-- Game 13: You or Me? — Guilty Pleasures
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('You or Me? Guilty Pleasures', 'We all have them. The question is: does your partner know yours?', 'you_or_me', 'fun', 13)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Who binge-watches shows without the other?', '["Me", "My partner"]', 1),
  ('Who eats snacks in secret?', '["Me", "My partner"]', 2),
  ('Who spends more on things they do not need?', '["Me", "My partner"]', 3),
  ('Who is more addicted to their phone?', '["Me", "My partner"]', 4),
  ('Who has the guiltier guilty pleasure?', '["Me", "My partner"]', 5)
) AS t(question, opts, ord);

-- Game 14: You or Me? — Tech & Gadgets
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('You or Me? Tech & Gadgets', 'In a world full of tech, who is the early adopter and who still uses a paper calendar?', 'you_or_me', 'fun', 14)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Who has more apps on their phone?', '["Me", "My partner"]', 1),
  ('Who is better at fixing tech problems?', '["Me", "My partner"]', 2),
  ('Who spends more time scrolling social media?', '["Me", "My partner"]', 3),
  ('Who is more likely to buy the latest gadget?', '["Me", "My partner"]', 4),
  ('Who forgets to charge their phone?', '["Me", "My partner"]', 5)
) AS t(question, opts, ord);

-- Game 15: You or Me? — Romantic Gestures
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('You or Me? Romantic Gestures', 'Who brings the romance? You might be surprised by the answers.', 'you_or_me', 'connection', 15)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Who says I love you more often?', '["Me", "My partner"]', 1),
  ('Who plans more surprise dates?', '["Me", "My partner"]', 2),
  ('Who writes sweeter messages?', '["Me", "My partner"]', 3),
  ('Who initiates cuddling more?', '["Me", "My partner"]', 4),
  ('Who remembers the small meaningful dates?', '["Me", "My partner"]', 5)
) AS t(question, opts, ord);

-- Game 16: This or That? — Ideal Weekend
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('This or That? Ideal Weekend', 'Your perfect weekend reveals a lot about what recharges you. Do you match?', 'this_or_that', 'fun', 16)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Saturday morning?', '["Sleep in until noon", "Up early for an adventure"]', 1),
  ('Social plans?', '["Friends over for dinner", "Just the two of us"]', 2),
  ('Sunday afternoon?', '["Netflix on the couch", "Outdoor activity"]', 3),
  ('Weekend cooking?', '["Elaborate homemade brunch", "Try a new restaurant"]', 4),
  ('End of weekend vibe?', '["Relaxed and recharged", "Tired but fulfilled from activities"]', 5)
) AS t(question, opts, ord);

-- Game 17: This or That? — Parenting Instincts
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('This or That? Parenting Instincts', 'Whether you have kids or not, your instincts say a lot. See if you align.', 'this_or_that', 'growth', 17)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Parenting approach?', '["Structure and routine", "Go with the flow"]', 1),
  ('When a kid misbehaves?', '["Talk it through calmly", "Set firm boundaries immediately"]', 2),
  ('Screen time for kids?', '["Limited and controlled", "It depends on the content"]', 3),
  ('Education priority?', '["Academic excellence", "Emotional intelligence"]', 4),
  ('Family weekends?', '["Planned family activities", "Free time to explore"]', 5)
) AS t(question, opts, ord);

-- Game 18: This or That? — Money Moves
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('This or That? Money Moves', 'Financial compatibility matters. How aligned are your money instincts?', 'this_or_that', 'growth', 18)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Unexpected bonus?', '["Save it all", "Treat ourselves to something nice"]', 1),
  ('Daily coffee?', '["Make it at home to save money", "Life is too short for bad coffee"]', 2),
  ('Financial goal?', '["Own a home", "Have freedom to travel"]', 3),
  ('Splurge or save?', '["One big vacation a year", "Many small treats throughout the year"]', 4),
  ('Paying the bill with friends?', '["Split it evenly", "Each pays for what they ordered"]', 5)
) AS t(question, opts, ord);

-- Game 19: This or That? — Wellness Vibes
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('This or That? Wellness Vibes', 'How you take care of yourself affects how you show up in your relationship.', 'this_or_that', 'connection', 19)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('Stress relief?', '["Exercise or movement", "Quiet time alone"]', 1),
  ('Self-care style?', '["Spa day and pampering", "Getting outdoors in nature"]', 2),
  ('Ideal way to recharge?', '["Socializing with friends", "Solo time with a book or show"]', 3),
  ('Health approach?', '["Disciplined routine", "Intuitive and flexible"]', 4),
  ('Sleep priority?', '["Early to bed, early to rise", "Night owl who sleeps in"]', 5)
) AS t(question, opts, ord);

-- Game 20: This or That? — Adventure Level
WITH g AS (
  INSERT INTO public.games (title, description, game_type, category, sort_order)
  VALUES ('This or That? Adventure Level', 'How adventurous are you as a couple? Time to find out.', 'this_or_that', 'fun', 20)
  RETURNING id
)
INSERT INTO public.game_items (game_id, question_text, options, sort_order)
SELECT g.id, t.question, t.opts::jsonb, t.ord FROM g,
(VALUES
  ('New restaurant?', '["Order something I have never tried", "Stick with what I know I like"]', 1),
  ('Travel destination?', '["Somewhere completely unfamiliar", "A favorite place we love returning to"]', 2),
  ('Weekend activity?', '["Try a new hobby together", "Enjoy our favorite routine"]', 3),
  ('Moving to a new city?', '["Exciting fresh start", "Only if absolutely necessary"]', 4),
  ('Life motto?', '["You only live once", "Better safe than sorry"]', 5)
) AS t(question, opts, ord);

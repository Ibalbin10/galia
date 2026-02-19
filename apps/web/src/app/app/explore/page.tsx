"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase";

interface DailyQuestion {
  id: string;
  category: string;
  question_text: string;
}

interface QuestionResponse {
  user_id: string;
  answer_text: string;
}

interface Quiz {
  id: string;
  title: string;
  description: string;
  category: string;
  completed: boolean;
}

interface Game {
  id: string;
  title: string;
  description: string;
  game_type: string;
  category: string;
  completed: boolean;
}

type QuestionState = "answer" | "waiting" | "reveal";

const CATEGORY_EMOJI: Record<string, string> = {
  gratitude: "\u{1F64F}",
  communication: "\u{1F4AC}",
  conflict: "\u{1F91D}",
  love_languages: "\u2764\uFE0F",
  future: "\u{1F52E}",
  fun: "\u{1F389}",
  intimacy: "\u{1F493}",
  connection: "\u{1F517}",
  growth: "\u{1F331}",
};

export default function ExplorePage() {
  const supabase = createSupabaseBrowserClient();

  const [loading, setLoading] = useState(true);
  const [noPair, setNoPair] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [relationshipId, setRelationshipId] = useState<string | null>(null);
  const [partnerName, setPartnerName] = useState("Your partner");

  const [question, setQuestion] = useState<DailyQuestion | null>(null);
  const [questionState, setQuestionState] = useState<QuestionState>("answer");
  const [answer, setAnswer] = useState("");
  const [myResponse, setMyResponse] = useState<QuestionResponse | null>(null);
  const [partnerResponse, setPartnerResponse] = useState<QuestionResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [games, setGames] = useState<Game[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    const { data: profile } = await supabase
      .from("profiles")
      .select("relationship_id")
      .eq("id", user.id)
      .single();

    if (!profile?.relationship_id) {
      setNoPair(true);
      setLoading(false);
      return;
    }

    setRelationshipId(profile.relationship_id);

    const { data: partner } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("relationship_id", profile.relationship_id)
      .neq("id", user.id)
      .single();

    if (!partner) {
      setNoPair(true);
      setLoading(false);
      return;
    }

    setPartnerName(partner.display_name);

    const today = new Date().toLocaleDateString("en-CA");

    const [questionRes, quizzesRes, gamesRes] = await Promise.all([
      supabase.rpc("get_daily_question", { p_date: today }),
      supabase.from("quizzes").select("*").order("sort_order"),
      supabase.from("games").select("*").order("sort_order"),
    ]);

    if (questionRes.data && questionRes.data.length > 0) {
      const todayQuestion = questionRes.data[0];
      setQuestion(todayQuestion);

      const { data: responses } = await supabase
        .from("question_responses")
        .select("user_id, answer_text")
        .eq("question_id", todayQuestion.id)
        .eq("question_date", today)
        .eq("relationship_id", profile.relationship_id);

      const mine = responses?.find(
        (r: QuestionResponse) => r.user_id === user.id
      );
      const theirs = responses?.find(
        (r: QuestionResponse) => r.user_id !== user.id
      );

      setMyResponse(mine ?? null);
      setPartnerResponse(theirs ?? null);

      if (!mine) setQuestionState("answer");
      else if (!theirs) setQuestionState("waiting");
      else setQuestionState("reveal");
    }

    const { data: myQuizResponses } = await supabase
      .from("quiz_responses")
      .select("quiz_id")
      .eq("user_id", user.id);

    const completedQuizIds = new Set(
      (myQuizResponses ?? []).map((r: { quiz_id: string }) => r.quiz_id)
    );

    setQuizzes(
      (quizzesRes.data ?? []).map(
        (q: { id: string; title: string; description: string; category: string }) => ({
          ...q,
          completed: completedQuizIds.has(q.id),
        })
      )
    );

    const { data: myGameResponses } = await supabase
      .from("game_responses")
      .select("game_id")
      .eq("user_id", user.id);

    const completedGameIds = new Set(
      (myGameResponses ?? []).map((r: { game_id: string }) => r.game_id)
    );

    setGames(
      (gamesRes.data ?? []).map(
        (g: {
          id: string;
          title: string;
          description: string;
          game_type: string;
          category: string;
        }) => ({
          ...g,
          completed: completedGameIds.has(g.id),
        })
      )
    );

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmitQuestion() {
    if (!answer.trim() || !question || !userId || !relationshipId) return;
    setSubmitting(true);

    const today = new Date().toLocaleDateString("en-CA");

    const { error } = await supabase.from("question_responses").insert({
      question_id: question.id,
      relationship_id: relationshipId,
      user_id: userId,
      answer_text: answer.trim(),
      question_date: today,
    });

    setSubmitting(false);

    if (error) return;

    setMyResponse({ user_id: userId, answer_text: answer.trim() });
    setQuestionState(partnerResponse ? "reveal" : "waiting");
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (noPair) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="w-24 h-24 rounded-full bg-card flex items-center justify-center mb-5">
          <span className="text-5xl">{"\u{1F491}"}</span>
        </div>
        <h2 className="font-serif text-2xl text-primary font-light mb-2">
          Pair up first
        </h2>
        <p className="text-muted text-center mb-7">
          Connect with your partner to start exploring together.
        </p>
        <Link
          href="/app/pair"
          className="bg-primary text-white px-8 py-3 rounded-xl font-semibold hover:bg-primary-dark transition-colors"
        >
          Invite my partner
        </Link>
      </div>
    );
  }

  const categoryEmoji = question
    ? CATEGORY_EMOJI[question.category] ?? "\u{1F4A1}"
    : "";

  return (
    <div>
      <h1 className="font-serif text-3xl text-primary font-light text-center mb-6">
        Explore
      </h1>

      {question && (
        <div className="mb-8">
          <p className="text-xs font-semibold text-light uppercase tracking-wider mb-3">
            Today&apos;s Question
          </p>
          <div className="bg-card rounded-2xl p-5">
            <span className="text-3xl block mb-3">{categoryEmoji}</span>
            <p className="text-lg font-light text-text leading-relaxed mb-5">
              {question.question_text}
            </p>

            {questionState === "answer" && (
              <>
                <textarea
                  placeholder="Type your answer..."
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl border border-border bg-bg text-text placeholder:text-light resize-none focus:outline-none focus:border-primary transition-colors mb-3"
                />
                <button
                  onClick={handleSubmitQuestion}
                  disabled={!answer.trim() || submitting}
                  className="w-full bg-button text-white py-3.5 rounded-full font-semibold hover:opacity-90 transition-opacity disabled:opacity-40"
                >
                  {submitting ? "Sending..." : "Submit"}
                </button>
              </>
            )}

            {questionState === "waiting" && (
              <div className="text-center space-y-3">
                <p className="text-muted">
                  {"\u23F3"} Waiting for {partnerName}...
                </p>
                <button
                  onClick={loadData}
                  className="border border-primary text-primary px-6 py-2 rounded-full text-sm font-semibold hover:bg-primary/5 transition-colors"
                >
                  Refresh
                </button>
              </div>
            )}

            {questionState === "reveal" && (
              <div className="space-y-3">
                <div className="flex rounded-xl overflow-hidden bg-bg">
                  <div className="w-1 bg-primary shrink-0" />
                  <div className="p-4 flex-1">
                    <p className="text-[11px] font-semibold text-light uppercase tracking-wider mb-1">
                      You
                    </p>
                    <p className="text-sm text-text leading-relaxed">
                      {myResponse?.answer_text}
                    </p>
                  </div>
                </div>
                <div className="flex rounded-xl overflow-hidden bg-bg">
                  <div className="w-1 bg-accent-green shrink-0" />
                  <div className="p-4 flex-1">
                    <p className="text-[11px] font-semibold text-light uppercase tracking-wider mb-1">
                      {partnerName.toUpperCase()}
                    </p>
                    <p className="text-sm text-text leading-relaxed">
                      {partnerResponse?.answer_text}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {quizzes.length > 0 && (
        <div className="mb-8">
          <p className="text-xs font-semibold text-light uppercase tracking-wider mb-3">
            Quizzes
          </p>
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
            {quizzes.map((quiz) => (
              <Link
                key={quiz.id}
                href={`/app/quiz/${quiz.id}`}
                className="bg-card rounded-2xl p-5 w-44 shrink-0 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-3xl">
                    {CATEGORY_EMOJI[quiz.category] ?? "\u{1F4DD}"}
                  </span>
                  {quiz.completed && (
                    <span className="w-6 h-6 rounded-full bg-accent-green flex items-center justify-center text-white text-xs font-bold">
                      {"\u2713"}
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-text mb-1">{quiz.title}</p>
                <p className="text-xs text-muted line-clamp-2">{quiz.description}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {games.length > 0 && (
        <div className="mb-8">
          <p className="text-xs font-semibold text-light uppercase tracking-wider mb-3">
            Games
          </p>
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
            {games.map((game) => (
              <Link
                key={game.id}
                href={`/app/game/${game.id}`}
                className="bg-card rounded-2xl p-5 w-44 shrink-0 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-3xl">
                    {game.game_type === "you_or_me" ? "\u{1F914}" : "\u26A1"}
                  </span>
                  {game.completed && (
                    <span className="w-6 h-6 rounded-full bg-accent-green flex items-center justify-center text-white text-xs font-bold">
                      {"\u2713"}
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-text mb-1">{game.title}</p>
                <p className="text-xs text-muted line-clamp-2">{game.description}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

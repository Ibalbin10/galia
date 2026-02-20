"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase";

type Filter = "all" | "unanswered" | "answered";
type Section = "quizzes" | "games" | "questions";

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

interface QuestionItem {
  id: string;
  category: string;
  question_text: string;
  answered: boolean;
}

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

const CATEGORY_LABELS: Record<string, string> = {
  gratitude: "Gratitude",
  communication: "Communication",
  conflict: "Conflict",
  love_languages: "Love Languages",
  future: "Future",
  fun: "Fun",
  intimacy: "Intimacy",
  connection: "Connection",
  growth: "Growth",
};

export default function ExplorePage() {
  const supabase = createSupabaseBrowserClient();

  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [section, setSection] = useState<Section>("quizzes");
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [quizzesRes, gamesRes, questionsRes, quizRespRes, gameRespRes, questionRespRes] =
      await Promise.all([
        supabase.from("quizzes").select("*").order("sort_order"),
        supabase.from("games").select("*").order("sort_order"),
        supabase.from("daily_questions").select("*").order("sort_order"),
        supabase.from("quiz_responses").select("quiz_id").eq("user_id", user.id),
        supabase.from("game_responses").select("game_id").eq("user_id", user.id),
        supabase.from("question_responses").select("question_id").eq("user_id", user.id),
      ]);

    const completedQuizIds = new Set(
      (quizRespRes.data ?? []).map((r: { quiz_id: string }) => r.quiz_id)
    );
    const completedGameIds = new Set(
      (gameRespRes.data ?? []).map((r: { game_id: string }) => r.game_id)
    );
    const answeredQuestionIds = new Set(
      (questionRespRes.data ?? []).map((r: { question_id: string }) => r.question_id)
    );

    setQuizzes(
      (quizzesRes.data ?? []).map(
        (q: { id: string; title: string; description: string; category: string }) => ({
          ...q,
          completed: completedQuizIds.has(q.id),
        })
      )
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

    setQuestions(
      (questionsRes.data ?? []).map(
        (q: { id: string; category: string; question_text: string }) => ({
          ...q,
          answered: answeredQuestionIds.has(q.id),
        })
      )
    );

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  function applyFilter<T extends { completed?: boolean; answered?: boolean }>(
    items: T[]
  ): T[] {
    if (filter === "unanswered")
      return items.filter((i) => !(i.completed ?? i.answered));
    if (filter === "answered")
      return items.filter((i) => i.completed ?? i.answered);
    return items;
  }

  const filteredQuizzes = applyFilter(quizzes);
  const filteredGames = applyFilter(games);
  const filteredQuestions = applyFilter(questions);

  const questionsByCategory = filteredQuestions.reduce(
    (acc, q) => {
      if (!acc[q.category]) acc[q.category] = [];
      acc[q.category].push(q);
      return acc;
    },
    {} as Record<string, QuestionItem[]>
  );

  return (
    <div>
      <h1 className="font-serif text-3xl text-primary font-light text-center mb-1">
        Explore
      </h1>
      <p className="text-sm text-light text-center mb-6">
        Learn more about your partner in a fun way
      </p>

      {/* Section tabs */}
      <div className="flex bg-card rounded-xl p-1 mb-3">
        {(["quizzes", "games", "questions"] as Section[]).map((s) => (
          <button
            key={s}
            onClick={() => setSection(s)}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              section === s
                ? "bg-primary text-white"
                : "text-muted hover:text-text"
            }`}
          >
            {s === "quizzes" ? "Quizzes" : s === "games" ? "Games" : "Questions"}
          </button>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-5">
        {(["all", "unanswered", "answered"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              filter === f
                ? "bg-text text-white"
                : "bg-card text-muted hover:text-text"
            }`}
          >
            {f === "all" ? "All" : f === "unanswered" ? "Unanswered" : "Done"}
          </button>
        ))}
      </div>

      {/* Quizzes list */}
      {section === "quizzes" && (
        <div className="space-y-2">
          {filteredQuizzes.length === 0 && (
            <p className="text-center text-light py-8">No quizzes yet</p>
          )}
          {filteredQuizzes.map((quiz) => (
            <Link
              key={quiz.id}
              href={`/app/quiz/${quiz.id}`}
              className="flex items-center bg-card rounded-2xl p-4 hover:shadow-md transition-shadow"
            >
              <span className="text-3xl mr-4">
                {CATEGORY_EMOJI[quiz.category] ?? "\u{1F4DD}"}
              </span>
              <div className="flex-1">
                <span className="inline-block text-[11px] font-semibold text-light bg-bg px-2 py-0.5 rounded mb-1">
                  Quiz
                </span>
                <p className="font-semibold text-text">{quiz.title}</p>
              </div>
              {quiz.completed && (
                <span className="w-7 h-7 rounded-full bg-accent-green flex items-center justify-center text-white text-sm font-bold">
                  {"\u2713"}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}

      {/* Games list */}
      {section === "games" && (
        <div className="space-y-2">
          {filteredGames.length === 0 && (
            <p className="text-center text-light py-8">No games yet</p>
          )}
          {filteredGames.map((game) => (
            <Link
              key={game.id}
              href={`/app/game/${game.id}`}
              className="flex items-center bg-card rounded-2xl p-4 hover:shadow-md transition-shadow"
            >
              <span className="text-3xl mr-4">
                {game.game_type === "you_or_me" ? "\u{1F914}" : game.game_type === "multiple_choice" ? "\u{1F3AF}" : "\u26A1"}
              </span>
              <div className="flex-1">
                <span className="inline-block text-[11px] font-semibold text-light bg-bg px-2 py-0.5 rounded mb-1">
                  Game
                </span>
                <p className="font-semibold text-text">{game.title}</p>
              </div>
              {game.completed && (
                <span className="w-7 h-7 rounded-full bg-accent-green flex items-center justify-center text-white text-sm font-bold">
                  {"\u2713"}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}

      {/* Questions by category */}
      {section === "questions" && (
        <div className="space-y-6">
          {Object.keys(questionsByCategory).length === 0 && (
            <p className="text-center text-light py-8">No questions yet</p>
          )}
          {Object.entries(questionsByCategory).map(([category, qs]) => (
            <div key={category}>
              <p className="text-sm font-semibold text-primary mb-2">
                {CATEGORY_EMOJI[category] ?? "\u{1F4A1}"}{" "}
                {CATEGORY_LABELS[category] ?? category}
              </p>
              <div className="space-y-1.5">
                {qs.map((q) => (
                  <Link
                    key={q.id}
                    href={`/app/question/${q.id}`}
                    className="flex items-center bg-card rounded-xl p-3.5 hover:shadow-md transition-shadow"
                  >
                    <p className="flex-1 text-sm text-text leading-relaxed">
                      {q.question_text}
                    </p>
                    {q.answered && (
                      <span className="w-6 h-6 rounded-full bg-accent-green flex items-center justify-center text-white text-xs font-bold ml-2 shrink-0">
                        {"\u2713"}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

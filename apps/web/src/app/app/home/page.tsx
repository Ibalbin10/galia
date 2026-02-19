"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase";

interface PathActivity {
  key: string;
  title: string;
  subtitle: string;
  emoji: string;
  completed: boolean;
  href: string;
}

export default function HomePage() {
  const supabase = createSupabaseBrowserClient();
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<PathActivity[]>([]);

  const loadPath = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase
      .from("profiles")
      .select("relationship_id")
      .eq("id", user.id)
      .single();

    if (!profile?.relationship_id) {
      setLoading(false);
      return;
    }

    const today = new Date().toLocaleDateString("en-CA");

    const [pulseRes, questionRes, quizRes, gameRes, questionRespRes] =
      await Promise.all([
        supabase
          .from("pulse_entries")
          .select("id")
          .eq("user_id", user.id)
          .eq("pulse_date", today)
          .limit(1),
        supabase.rpc("get_daily_question", { p_date: today }),
        supabase.rpc("get_daily_quiz", { p_date: today }),
        supabase.rpc("get_daily_game", { p_date: today }),
        supabase
          .from("question_responses")
          .select("id")
          .eq("user_id", user.id)
          .eq("question_date", today)
          .limit(1),
      ]);

    const pulseCompleted = (pulseRes.data?.length ?? 0) > 0;
    const questionCompleted = (questionRespRes.data?.length ?? 0) > 0;

    const dailyQuiz = quizRes.data?.[0];
    const dailyGame = gameRes.data?.[0];

    let quizCompleted = false;
    if (dailyQuiz) {
      const { data: qr } = await supabase
        .from("quiz_responses")
        .select("id")
        .eq("quiz_id", dailyQuiz.id)
        .eq("user_id", user.id)
        .limit(1);
      quizCompleted = (qr?.length ?? 0) > 0;
    }

    let gameCompleted = false;
    if (dailyGame) {
      const { data: gr } = await supabase
        .from("game_responses")
        .select("id")
        .eq("game_id", dailyGame.id)
        .eq("user_id", user.id)
        .limit(1);
      gameCompleted = (gr?.length ?? 0) > 0;
    }

    const items: PathActivity[] = [
      {
        key: "pulse",
        title: "Pulse",
        subtitle: "Check-in emocional diario",
        emoji: "\u{1F493}",
        completed: pulseCompleted,
        href: "/app/pulse",
      },
      {
        key: "quiz",
        title: dailyQuiz?.title ?? "Quiz",
        subtitle: "Quiz de compatibilidad",
        emoji: "\u{1F4DD}",
        completed: quizCompleted,
        href: dailyQuiz ? `/app/quiz/${dailyQuiz.id}` : "#",
      },
      {
        key: "question",
        title: "Pregunta del día",
        subtitle:
          (questionRes.data?.[0]?.question_text?.slice(0, 50) ?? "Responded juntos") + "...",
        emoji: "\u{1F4AC}",
        completed: questionCompleted,
        href: "/app/question",
      },
      {
        key: "game",
        title: dailyGame?.title ?? "Juego",
        subtitle:
          dailyGame?.game_type === "you_or_me"
            ? "¿Tú o yo?"
            : "¿Esto o lo otro?",
        emoji: dailyGame?.game_type === "you_or_me" ? "\u{1F914}" : "\u26A1",
        completed: gameCompleted,
        href: dailyGame ? `/app/game/${dailyGame.id}` : "#",
      },
    ];

    setActivities(items);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadPath();
  }, [loadPath]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const completedCount = activities.filter((a) => a.completed).length;

  return (
    <div>
      <h1 className="font-serif text-3xl text-primary font-light text-center mb-1">
        Hoy
      </h1>
      <p className="text-sm text-light text-center mb-8">
        {completedCount}/{activities.length} completados
      </p>

      <div className="relative pl-10">
        {activities.map((activity, index) => (
          <div key={activity.key} className="relative flex items-start mb-3">
            {/* Vertical line */}
            {index < activities.length - 1 && (
              <div
                className={`absolute -left-[25px] top-8 w-0.5 h-[calc(100%+4px)] ${
                  activity.completed ? "bg-accent-green" : "bg-border"
                }`}
              />
            )}

            {/* Dot */}
            <div
              className={`absolute -left-10 top-4 w-8 h-8 rounded-full flex items-center justify-center border-2 z-10 text-sm font-semibold ${
                activity.completed
                  ? "bg-accent-green border-accent-green text-white"
                  : "bg-card border-border text-light"
              }`}
            >
              {activity.completed ? "\u2713" : index + 1}
            </div>

            {/* Card */}
            <Link
              href={activity.href}
              className="flex-1 bg-card rounded-2xl p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 mr-3">
                  <p className="font-semibold text-text">{activity.title}</p>
                  <p className="text-sm text-muted truncate">
                    {activity.subtitle}
                  </p>
                </div>
                <span className="text-3xl">{activity.emoji}</span>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase";

const LIKERT_LABELS = [
  "Strongly disagree",
  "Disagree",
  "Neutral",
  "Agree",
  "Strongly agree",
];

interface Quiz {
  id: string;
  title: string;
  description: string;
  emoji: string;
}

interface QuizItem {
  id: string;
  statement_text: string;
  sort_order: number;
}

interface Answer {
  item_id: string;
  score: number;
}

type ScreenState =
  | "loading"
  | "intro"
  | "question"
  | "submitting"
  | "waiting"
  | "results";

export default function QuizPage() {
  const { id } = useParams<{ id: string }>();
  const supabase = createSupabaseBrowserClient();

  const [screen, setScreen] = useState<ScreenState>("loading");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [items, setItems] = useState<QuizItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<string, number>>(new Map());
  const [myAnswers, setMyAnswers] = useState<Answer[]>([]);
  const [partnerAnswers, setPartnerAnswers] = useState<Answer[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [relationshipId, setRelationshipId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    loadQuiz();
  }, [id]);

  async function loadQuiz() {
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

    if (!profile?.relationship_id) return;
    setRelationshipId(profile.relationship_id);

    const [quizRes, itemsRes, responsesRes] = await Promise.all([
      supabase.from("quizzes").select("*").eq("id", id).single(),
      supabase
        .from("quiz_items")
        .select("*")
        .eq("quiz_id", id)
        .order("sort_order"),
      supabase
        .from("quiz_responses")
        .select("user_id, answers")
        .eq("quiz_id", id)
        .eq("relationship_id", profile.relationship_id),
    ]);

    if (!quizRes.data || !itemsRes.data) return;

    setQuiz(quizRes.data);
    setItems(itemsRes.data);

    const myResponse = responsesRes.data?.find(
      (r) => r.user_id === user.id
    );
    const partnerResponse = responsesRes.data?.find(
      (r) => r.user_id !== user.id
    );

    if (myResponse && partnerResponse) {
      setMyAnswers(myResponse.answers as Answer[]);
      setPartnerAnswers(partnerResponse.answers as Answer[]);
      setScreen("results");
    } else if (myResponse) {
      setMyAnswers(myResponse.answers as Answer[]);
      setScreen("waiting");
    } else {
      setScreen("intro");
    }
  }

  function selectScore(itemId: string, score: number) {
    setAnswers((prev) => new Map(prev).set(itemId, score));
  }

  function handleNext() {
    if (currentIndex < items.length - 1) {
      setCurrentIndex((i) => i + 1);
    }
  }

  async function handleSubmit() {
    if (!userId || !relationshipId) return;
    setScreen("submitting");
    setSubmitError("");

    const answersArray: Answer[] = items.map((item) => ({
      item_id: item.id,
      score: answers.get(item.id) ?? 3,
    }));

    const { error } = await supabase.from("quiz_responses").insert({
      quiz_id: id,
      user_id: userId,
      relationship_id: relationshipId,
      answers: answersArray,
    });

    if (error) {
      setSubmitError("Something went wrong. Please try again.");
      setScreen("question");
      return;
    }

    setMyAnswers(answersArray);
    setScreen("waiting");
  }

  async function checkAgain() {
    if (!relationshipId || !userId) return;

    const { data } = await supabase
      .from("quiz_responses")
      .select("user_id, answers")
      .eq("quiz_id", id)
      .eq("relationship_id", relationshipId);

    const partnerResponse = data?.find((r) => r.user_id !== userId);
    if (partnerResponse) {
      setPartnerAnswers(partnerResponse.answers as Answer[]);
      setScreen("results");
    }
  }

  function getScoreForItem(answersArr: Answer[], itemId: string): number {
    return answersArr.find((a) => a.item_id === itemId)?.score ?? 0;
  }

  if (screen === "loading") {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (screen === "intro" && quiz) {
    return (
      <div className="flex flex-col items-center py-8">
        <Link
          href="/app/explore"
          className="self-start text-muted mb-8 hover:text-text transition-colors text-sm"
        >
          &larr; Back
        </Link>
        <span className="text-6xl mb-6">{"\u{1F4DD}"}</span>
        <h1 className="font-serif text-3xl text-primary font-light mb-3 text-center">
          {quiz.title}
        </h1>
        <p className="text-muted text-center max-w-md mb-6">
          {quiz.description}
        </p>
        <p className="text-sm text-muted mb-10">
          {items.length} question{items.length !== 1 ? "s" : ""}
        </p>
        <button
          onClick={() => setScreen("question")}
          className="w-full max-w-sm bg-button text-white py-4 rounded-full text-lg font-semibold hover:opacity-90 transition-opacity"
        >
          Start quiz
        </button>
      </div>
    );
  }

  if ((screen === "question" || screen === "submitting") && items.length > 0) {
    const currentItem = items[currentIndex];
    const selectedScore = answers.get(currentItem.id);
    const isLast = currentIndex === items.length - 1;
    const progress = ((currentIndex + 1) / items.length) * 100;

    return (
      <div className="flex flex-col min-h-[60dvh]">
        <Link
          href="/app/explore"
          className="self-start text-muted mb-6 hover:text-text transition-colors text-sm"
        >
          &larr; Back
        </Link>

        <div className="w-full h-2 bg-border rounded-full mb-2 overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-muted mb-8 text-right">
          {currentIndex + 1} / {items.length}
        </p>

        <div className="flex-1 flex flex-col items-center justify-center">
          <h2 className="font-serif text-2xl text-text font-light text-center mb-10 max-w-lg">
            {currentItem.statement_text}
          </h2>

          <div className="flex items-end justify-center gap-4 mb-4">
            {LIKERT_LABELS.map((label, i) => {
              const score = i + 1;
              const size = 32 + i * 6;
              const isSelected = selectedScore === score;
              return (
                <button
                  key={score}
                  onClick={() => selectScore(currentItem.id, score)}
                  className="flex flex-col items-center gap-2"
                  title={label}
                >
                  <div
                    className={`rounded-full border-2 transition-all ${
                      isSelected
                        ? "border-primary bg-primary/15"
                        : "border-border bg-card hover:border-primary/40"
                    }`}
                    style={{ width: size, height: size }}
                  />
                  <span
                    className={`text-[10px] leading-tight text-center w-14 ${
                      isSelected ? "text-primary font-semibold" : "text-muted"
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-8">
          {submitError && <p className="text-red-500 text-sm text-center mb-3">{submitError}</p>}
          <button
            onClick={isLast ? handleSubmit : handleNext}
            disabled={!selectedScore || screen === "submitting"}
            className="w-full bg-button text-white py-4 rounded-full text-lg font-semibold hover:opacity-90 transition-opacity disabled:opacity-40"
          >
            {screen === "submitting"
              ? "Submitting..."
              : isLast
                ? "Submit"
                : "Next"}
          </button>
        </div>
      </div>
    );
  }

  if (screen === "waiting") {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Link
          href="/app/explore"
          className="self-start text-muted mb-8 hover:text-text transition-colors text-sm"
        >
          &larr; Back
        </Link>
        <span className="text-6xl mb-6">{"\u23F3"}</span>
        <h1 className="font-serif text-3xl text-primary font-light mb-3">
          Quiz submitted!
        </h1>
        <p className="text-muted text-center max-w-sm mb-10">
          Waiting for your partner to complete the quiz.
        </p>
        <button
          onClick={checkAgain}
          className="border-2 border-border text-text px-8 py-3 rounded-full font-semibold hover:border-primary/40 transition-colors"
        >
          Check
        </button>
      </div>
    );
  }

  if (screen === "results" && quiz) {
    return (
      <div className="py-8">
        <Link
          href="/app/explore"
          className="text-muted mb-8 inline-block hover:text-text transition-colors text-sm"
        >
          &larr; Back
        </Link>
        <h1 className="font-serif text-3xl text-primary font-light mb-2 text-center">
          {quiz.title}
        </h1>
        <p className="text-muted text-center mb-8">Results</p>

        <div className="space-y-4">
          {items.map((item) => {
            const myScore = getScoreForItem(myAnswers, item.id);
            const partnerScore = getScoreForItem(partnerAnswers, item.id);
            const diff = Math.abs(myScore - partnerScore);
            const aligned = diff <= 1;

            return (
              <div key={item.id} className="bg-card rounded-xl p-5 border border-border">
                <div className="flex items-start justify-between mb-4">
                  <p className="text-sm text-text flex-1 pr-3">
                    {item.statement_text}
                  </p>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${
                      aligned
                        ? "bg-accent-green/15 text-accent-green"
                        : "bg-primary/15 text-primary"
                    }`}
                  >
                    {aligned ? "Aligned" : "Room to grow"}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted w-10">You</span>
                    <div className="flex-1 h-3 bg-border/50 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${(myScore / 5) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-text w-5 text-right">
                      {myScore}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted w-10">Partner</span>
                    <div className="flex-1 h-3 bg-border/50 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent-green rounded-full transition-all"
                        style={{ width: `${(partnerScore / 5) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-text w-5 text-right">
                      {partnerScore}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}

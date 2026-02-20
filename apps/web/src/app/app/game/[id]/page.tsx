"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase";

interface Game {
  id: string;
  title: string;
  description: string;
  game_type: string;
}

interface GameItem {
  id: string;
  question_text: string;
  options: string[];
  sort_order: number;
}

interface GameResponse {
  user_id: string;
  own_answers: Record<string, number>;
  partner_guesses: Record<string, number>;
}

type ScreenState =
  | "loading"
  | "intro"
  | "own"
  | "guess"
  | "submitting"
  | "waiting"
  | "results";

export default function GamePage() {
  const { id } = useParams<{ id: string }>();
  const supabase = createSupabaseBrowserClient();

  const [screen, setScreen] = useState<ScreenState>("loading");
  const [game, setGame] = useState<Game | null>(null);
  const [items, setItems] = useState<GameItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [ownAnswers, setOwnAnswers] = useState<Record<string, number>>({});
  const [partnerGuesses, setPartnerGuesses] = useState<Record<string, number>>({});
  const [myResponse, setMyResponse] = useState<GameResponse | null>(null);
  const [partnerResponse, setPartnerResponse] = useState<GameResponse | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [relationshipId, setRelationshipId] = useState<string | null>(null);
  const [partnerName, setPartnerName] = useState("Partner");
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState("");

  const loadGame = useCallback(async () => {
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

    const { data: partner } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("relationship_id", profile.relationship_id)
      .neq("id", user.id)
      .single();

    if (partner) setPartnerName(partner.display_name);

    const [gameRes, itemsRes] = await Promise.all([
      supabase.from("games").select("*").eq("id", id).single(),
      supabase
        .from("game_items")
        .select("*")
        .eq("game_id", id)
        .order("sort_order"),
    ]);

    if (!gameRes.data || !itemsRes.data) return;

    setGame(gameRes.data);
    setItems(itemsRes.data);

    const { data: responses } = await supabase
      .from("game_responses")
      .select("user_id, own_answers, partner_guesses")
      .eq("game_id", id)
      .eq("relationship_id", profile.relationship_id);

    const mine = responses?.find((r) => r.user_id === user.id) ?? null;
    const theirs = responses?.find((r) => r.user_id !== user.id) ?? null;
    setMyResponse(mine);
    setPartnerResponse(theirs);

    if (mine && theirs) setScreen("results");
    else if (mine) setScreen("waiting");
    else setScreen("intro");
  }, [id]);

  useEffect(() => {
    loadGame();
  }, [loadGame]);

  function handleNext() {
    if (selectedOption === null || !items[currentIndex]) return;

    const itemId = items[currentIndex].id;

    if (screen === "own") {
      const updated = { ...ownAnswers, [itemId]: selectedOption };
      setOwnAnswers(updated);

      if (currentIndex < items.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setSelectedOption(null);
      } else {
        setCurrentIndex(0);
        setSelectedOption(null);
        setScreen("guess");
      }
    } else if (screen === "guess") {
      const updated = { ...partnerGuesses, [itemId]: selectedOption };
      setPartnerGuesses(updated);

      if (currentIndex < items.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setSelectedOption(null);
      } else {
        submitResponses(ownAnswers, updated);
      }
    }
  }

  async function submitResponses(
    own: Record<string, number>,
    guesses: Record<string, number>
  ) {
    if (!userId || !relationshipId) return;
    setScreen("submitting");
    setSubmitError("");

    const { error } = await supabase.from("game_responses").insert({
      game_id: id,
      relationship_id: relationshipId,
      user_id: userId,
      own_answers: own,
      partner_guesses: guesses,
    });

    if (error) {
      setSubmitError("Something went wrong. Please try again.");
      setScreen("guess");
      return;
    }

    const { data: responses } = await supabase
      .from("game_responses")
      .select("user_id, own_answers, partner_guesses")
      .eq("game_id", id)
      .eq("relationship_id", relationshipId);

    const mine = responses?.find((r) => r.user_id === userId) ?? null;
    const theirs = responses?.find((r) => r.user_id !== userId) ?? null;
    setMyResponse(mine);
    setPartnerResponse(theirs);

    if (mine && theirs) setScreen("results");
    else setScreen("waiting");
  }

  if (screen === "loading" || screen === "submitting") {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!game) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <p className="text-muted mb-4">Game not found</p>
        <Link href="/app/explore" className="text-primary text-sm underline">
          Back to explore
        </Link>
      </div>
    );
  }

  if (screen === "intro") {
    const emoji =
      game.game_type === "you_or_me"
        ? "\u{1F914}"
        : game.game_type === "multiple_choice"
          ? "\u{1F3AF}"
          : "\u26A1";
    const steps =
      game.game_type === "you_or_me"
        ? [
            "Answer each question about yourself",
            "Guess what your partner answered",
            "Find out how well you know each other",
          ]
        : game.game_type === "multiple_choice"
          ? [
              "Answer 5 questions about yourself",
              "Guess your partner's answers",
              "Compare and discover what connects you",
            ]
          : [
              "Answer each question honestly",
              "Guess your partner's answers",
              "Compare and discover surprises",
            ];

    return (
      <div className="flex flex-col items-center py-8">
        <Link
          href="/app/explore"
          className="self-start text-muted mb-8 hover:text-text transition-colors text-sm"
        >
          &larr; Back
        </Link>
        <span className="text-6xl mb-6">{emoji}</span>
        <h1 className="font-serif text-3xl text-primary font-light mb-3 text-center">
          {game.title}
        </h1>
        <p className="text-muted text-center max-w-md mb-8">
          {game.description}
        </p>

        <ol className="space-y-3 text-left w-full max-w-sm mb-10">
          {steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-6 h-6 shrink-0 rounded-full bg-card flex items-center justify-center text-xs font-bold text-text">
                {i + 1}
              </span>
              <span className="text-sm text-text">{step}</span>
            </li>
          ))}
        </ol>

        <button
          onClick={() => {
            setCurrentIndex(0);
            setSelectedOption(null);
            setScreen("own");
          }}
          className="w-full max-w-sm bg-button text-white py-4 rounded-full text-lg font-semibold hover:opacity-90 transition-opacity"
        >
          Start game
        </button>
      </div>
    );
  }

  if (screen === "own" || screen === "guess") {
    const totalSteps = items.length * 2;
    const progressIndex = screen === "guess" ? items.length + currentIndex : currentIndex;
    const progressPercent = ((progressIndex + 1) / totalSteps) * 100;
    const currentItem = items[currentIndex];

    return (
      <div className="flex flex-col min-h-[60dvh]">
        <Link
          href="/app/explore"
          className="self-start text-muted mb-4 hover:text-text transition-colors text-sm"
        >
          &larr; Back
        </Link>

        <div className="flex justify-between text-xs text-muted mb-1">
          <span>{progressIndex + 1} / {totalSteps}</span>
          <span>{Math.round(progressPercent)}%</span>
        </div>
        <div className="w-full h-2 bg-border rounded-full mb-6 overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {screen === "guess" && (
          <p className="text-center text-sm font-medium text-accent-green mb-2">
            Guess {partnerName}'s answer
          </p>
        )}

        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <h2 className="font-serif text-2xl text-text font-light text-center">
            {currentItem.question_text}
          </h2>

          <div className="w-full max-w-sm space-y-3">
            {currentItem.options.map((option, i) => (
              <button
                key={i}
                onClick={() => setSelectedOption(i)}
                className={`w-full rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                  selectedOption === i
                    ? "border-primary bg-primary/10 text-text"
                    : "border-border bg-card text-text hover:border-primary/30"
                }`}
              >
                {option}
              </button>
            ))}
          </div>

          {submitError && <p className="text-red-500 text-sm text-center mb-3">{submitError}</p>}
          <button
            onClick={handleNext}
            disabled={selectedOption === null}
            className="w-full max-w-sm bg-button text-white py-4 rounded-full text-lg font-semibold hover:opacity-90 transition-opacity disabled:opacity-40 mt-4"
          >
            {screen === "guess" && currentIndex === items.length - 1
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
        <span className="text-6xl mb-6">{"\u23F3"}</span>
        <h1 className="font-serif text-3xl text-primary font-light mb-3">
          Game submitted!
        </h1>
        <p className="text-muted text-center max-w-sm mb-10">
          Waiting for {partnerName} to finish. Check back soon.
        </p>
        <button
          onClick={() => {
            setScreen("loading");
            loadGame();
          }}
          className="border-2 border-border text-text px-8 py-3 rounded-full font-semibold hover:border-primary/40 transition-colors mb-4"
        >
          Refresh
        </button>
        <Link href="/app/explore" className="text-sm text-muted underline">
          Back to explore
        </Link>
      </div>
    );
  }

  if (screen === "results" && myResponse && partnerResponse) {
    let myScore = 0;
    let partnerScore = 0;

    const breakdown = items.map((item) => {
      const myOwn = myResponse.own_answers[item.id] ?? -1;
      const myGuess = myResponse.partner_guesses[item.id] ?? -1;
      const partnerOwn = partnerResponse.own_answers[item.id] ?? -1;
      const partnerGuess = partnerResponse.partner_guesses[item.id] ?? -1;

      const myGuessCorrect = myGuess === partnerOwn;
      const partnerGuessCorrect = partnerGuess === myOwn;

      if (myGuessCorrect) myScore++;
      if (partnerGuessCorrect) partnerScore++;

      return { item, myOwn, myGuess, partnerOwn, partnerGuess, myGuessCorrect, partnerGuessCorrect };
    });

    return (
      <div className="py-8">
        <Link
          href="/app/explore"
          className="text-muted mb-6 inline-block hover:text-text transition-colors text-sm"
        >
          &larr; Back
        </Link>

        <h1 className="font-serif text-3xl text-primary font-light text-center mb-6">
          Results
        </h1>

        <div className="flex justify-center gap-4 mb-8">
          <div className="bg-card rounded-xl px-6 py-4 text-center">
            <span className="text-xs text-muted block">You</span>
            <span className="font-serif text-3xl font-bold text-text">
              {myScore}/{items.length}
            </span>
          </div>
          <div className="bg-card rounded-xl px-6 py-4 text-center">
            <span className="text-xs text-muted block">{partnerName}</span>
            <span className="font-serif text-3xl font-bold text-text">
              {partnerScore}/{items.length}
            </span>
          </div>
        </div>

        <div className="space-y-4">
          {breakdown.map(({ item, myOwn, myGuess, partnerOwn, partnerGuess, myGuessCorrect, partnerGuessCorrect }) => (
            <div key={item.id} className="bg-card rounded-xl border border-border p-4">
              <p className="font-serif text-sm font-semibold text-text mb-3">
                {item.question_text}
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-muted mb-1">Your answer</p>
                  <p className="text-text">{item.options[myOwn] ?? "\u2014"}</p>
                </div>
                <div>
                  <p className="text-muted mb-1">{partnerName}'s answer</p>
                  <p className="text-text">{item.options[partnerOwn] ?? "\u2014"}</p>
                </div>
                <div>
                  <p className="text-muted mb-1">Your guess</p>
                  <p className="text-text">
                    {item.options[myGuess] ?? "\u2014"}{" "}
                    <span className={myGuessCorrect ? "text-accent-green" : "text-red-500"}>
                      {myGuessCorrect ? "\u2713" : "\u2717"}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-muted mb-1">{partnerName}'s guess</p>
                  <p className="text-text">
                    {item.options[partnerGuess] ?? "\u2014"}{" "}
                    <span className={partnerGuessCorrect ? "text-accent-green" : "text-red-500"}>
                      {partnerGuessCorrect ? "\u2713" : "\u2717"}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}

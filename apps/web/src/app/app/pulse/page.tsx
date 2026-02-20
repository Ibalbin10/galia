"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase";

type Step = "rating" | "emotions" | "influences" | "text" | "done";
const STEPS: Step[] = ["rating", "emotions", "influences", "text"];

interface Emotion {
  id: string;
  name: string;
  emoji: string;
}

interface Influence {
  id: string;
  name: string;
  category: string;
}

export default function PulsePage() {
  const supabase = createSupabaseBrowserClient();

  const [step, setStep] = useState<Step>("rating");
  const [rating, setRating] = useState<number | null>(null);
  const [emotions, setEmotions] = useState<Emotion[]>([]);
  const [influences, setInfluences] = useState<Influence[]>([]);
  const [selectedEmotions, setSelectedEmotions] = useState<string[]>([]);
  const [selectedInfluences, setSelectedInfluences] = useState<
    { id: string; positive: boolean }[]
  >([]);
  const [freeText, setFreeText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    Promise.all([loadCatalogs(), checkTodayPulse()]).finally(() =>
      setInitialLoading(false)
    );
  }, []);

  async function loadCatalogs() {
    const [emotionsRes, influencesRes] = await Promise.all([
      supabase.from("emotion_catalog").select("*").order("sort_order"),
      supabase.from("influence_catalog").select("*").order("sort_order"),
    ]);
    if (emotionsRes.data) setEmotions(emotionsRes.data);
    if (influencesRes.data) setInfluences(influencesRes.data);
  }

  async function checkTodayPulse() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const today = new Date().toLocaleDateString("en-CA");
    const { data } = await supabase
      .from("pulse_entries")
      .select("id")
      .eq("user_id", user.id)
      .eq("pulse_date", today)
      .limit(1);

    if (data && data.length > 0) {
      setStep("done");
    }
  }

  function toggleEmotion(id: string) {
    setSelectedEmotions((prev) =>
      prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]
    );
  }

  function toggleInfluence(id: string, positive: boolean) {
    setSelectedInfluences((prev) => {
      const existing = prev.find((i) => i.id === id);
      if (existing) {
        if (existing.positive === positive) {
          return prev.filter((i) => i.id !== id);
        }
        return prev.map((i) => (i.id === id ? { ...i, positive } : i));
      }
      return [...prev, { id, positive }];
    });
  }

  function handleBack() {
    const idx = STEPS.indexOf(step);
    if (idx > 0) setStep(STEPS[idx - 1]);
  }

  function handleNext() {
    const idx = STEPS.indexOf(step);
    if (idx < STEPS.length - 1) setStep(STEPS[idx + 1]);
  }

  async function submitPulse() {
    if (!rating) return;
    setLoading(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("relationship_id")
      .eq("id", user.id)
      .single();

    const { data: pulse, error: insertError } = await supabase
      .from("pulse_entries")
      .insert({
        user_id: user.id,
        relationship_id: profile?.relationship_id ?? null,
        rating,
        free_text: freeText.trim() || null,
      })
      .select("id")
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        setStep("done");
      } else {
        setError("Something went wrong. Please try again.");
      }
      setLoading(false);
      return;
    }

    const inserts = [];

    if (selectedEmotions.length > 0) {
      inserts.push(
        supabase.from("pulse_emotions").insert(
          selectedEmotions.map((eid) => ({
            pulse_id: pulse.id,
            emotion_id: eid,
          }))
        )
      );
    }

    if (selectedInfluences.length > 0) {
      inserts.push(
        supabase.from("pulse_influences").insert(
          selectedInfluences.map((inf) => ({
            pulse_id: pulse.id,
            influence_id: inf.id,
            is_positive: inf.positive,
          }))
        )
      );
    }

    await Promise.all(inserts);
    setLoading(false);
    setStep("done");
  }

  const currentStepIdx = STEPS.indexOf(step);

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (step === "done") {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <span className="text-6xl mb-4">✨</span>
        <h1 className="font-serif text-3xl text-primary font-light">
          Pulse recorded
        </h1>
        <p className="text-muted mt-3 text-center">
          Come back tomorrow for your next check-in
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-[60dvh]">
      {/* Progress dots */}
      <div className="flex justify-center gap-2 mb-8">
        {STEPS.map((s, i) => (
          <div
            key={s}
            className={`w-2 h-2 rounded-full transition-colors ${
              i <= currentStepIdx ? "bg-primary" : "bg-border"
            }`}
          />
        ))}
      </div>

      {/* Content */}
      <div className="flex-1">
        {step === "rating" && (
          <div className="text-center">
            <h1 className="font-serif text-3xl text-primary font-light mb-3">
              Your Pulse
            </h1>
            <p className="text-muted mb-8">
              How are you feeling about your relationship today?
            </p>
            <div className="flex justify-center gap-4 mt-6">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  onClick={() => setRating(n)}
                  className={`w-14 h-14 rounded-full text-xl font-semibold border-2 transition-all ${
                    rating === n
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-card text-light hover:border-primary/40"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex justify-between px-3 mt-3">
              <span className="text-xs text-light">Not great</span>
              <span className="text-xs text-light">Amazing</span>
            </div>
          </div>
        )}

        {step === "emotions" && (
          <div>
            <h1 className="font-serif text-3xl text-primary font-light mb-3 text-center">
              Feelings
            </h1>
            <p className="text-muted mb-8 text-center">
              Pick emojis that reflect how you feel
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              {emotions.map((em) => {
                const isSelected = selectedEmotions.includes(em.id);
                return (
                  <button
                    key={em.id}
                    onClick={() => toggleEmotion(em.id)}
                    className="flex flex-col items-center w-20"
                  >
                    <div
                      className={`w-16 h-16 rounded-full flex items-center justify-center border-2 transition-all mb-1.5 ${
                        isSelected
                          ? "border-primary bg-primary/10"
                          : "border-border bg-card hover:border-primary/40"
                      }`}
                    >
                      <span className="text-3xl">{em.emoji}</span>
                    </div>
                    <span
                      className={`text-xs ${
                        isSelected
                          ? "text-primary font-semibold"
                          : "text-muted"
                      }`}
                    >
                      {em.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === "influences" && (
          <div>
            <h1 className="font-serif text-3xl text-primary font-light mb-3 text-center">
              Influences
            </h1>
            <p className="text-muted mb-8 text-center">
              What affected you positively or negatively today?
            </p>
            <div className="space-y-1">
              {influences.map((inf) => {
                const selected = selectedInfluences.find(
                  (s) => s.id === inf.id
                );
                return (
                  <div
                    key={inf.id}
                    className="flex items-center justify-between py-3 border-b border-border/40"
                  >
                    <button
                      onClick={() => toggleInfluence(inf.id, false)}
                      className={`w-12 h-12 rounded-full flex items-center justify-center border-2 text-lg font-semibold transition-all ${
                        selected?.positive === false
                          ? "border-primary bg-primary/10 text-text"
                          : "border-border bg-card text-light hover:border-primary/40"
                      }`}
                    >
                      ↓
                    </button>
                    <span className="text-sm text-text flex-1 text-center">
                      {inf.name}
                    </span>
                    <button
                      onClick={() => toggleInfluence(inf.id, true)}
                      className={`w-12 h-12 rounded-full flex items-center justify-center border-2 text-lg font-semibold transition-all ${
                        selected?.positive === true
                          ? "border-accent-green bg-accent-green/10 text-text"
                          : "border-border bg-card text-light hover:border-accent-green/40"
                      }`}
                    >
                      ↑
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === "text" && (
          <div>
            <h1 className="font-serif text-3xl text-primary font-light mb-3 text-center">
              Anything else?
            </h1>
            <p className="text-muted mb-8 text-center">
              Share anything on your mind (optional)
            </p>
            <textarea
              placeholder="Write here..."
              value={freeText}
              onChange={(e) => setFreeText(e.target.value)}
              rows={5}
              className="w-full px-4 py-3.5 rounded-xl border border-border bg-card text-text placeholder:text-light focus:outline-none focus:border-primary transition-colors resize-none"
            />
          </div>
        )}
      </div>

      {error && <p className="text-red-500 text-sm text-center">{error}</p>}

      {/* Footer */}
      <div className="flex items-center gap-3 pt-8">
        {currentStepIdx > 0 ? (
          <button
            onClick={handleBack}
            className="w-12 h-12 rounded-full border-2 border-border flex items-center justify-center text-muted text-2xl hover:border-primary/40 transition-colors"
          >
            ‹
          </button>
        ) : (
          <div className="w-12" />
        )}
        <button
          onClick={step === "text" ? submitPulse : handleNext}
          disabled={
            (step === "rating" && !rating) || (step === "text" && loading)
          }
          className="flex-1 bg-button text-white py-4 rounded-full text-lg font-semibold shadow-md hover:shadow-lg transition-all disabled:opacity-40"
        >
          {step === "text"
            ? loading
              ? "Saving..."
              : "Submit Pulse"
            : "Next"}
        </button>
      </div>
    </div>
  );
}

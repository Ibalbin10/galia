"use client";

import { useEffect, useState, useCallback } from "react";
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

export default function QuestionPage() {
  const supabase = createSupabaseBrowserClient();

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [relationshipId, setRelationshipId] = useState<string | null>(null);
  const [partnerName, setPartnerName] = useState("Tu pareja");
  const [question, setQuestion] = useState<DailyQuestion | null>(null);
  const [questionState, setQuestionState] = useState<QuestionState>("answer");
  const [answer, setAnswer] = useState("");
  const [myResponse, setMyResponse] = useState<QuestionResponse | null>(null);
  const [partnerResponse, setPartnerResponse] =
    useState<QuestionResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);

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

    if (partner) setPartnerName(partner.display_name);

    const today = new Date().toLocaleDateString("en-CA");

    const { data: questionData } = await supabase.rpc("get_daily_question", {
      p_date: today,
    });

    if (questionData && questionData.length > 0) {
      const todayQuestion = questionData[0];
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

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit() {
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

  const categoryEmoji = question
    ? CATEGORY_EMOJI[question.category] ?? "\u{1F4A1}"
    : "";

  return (
    <div className="max-w-lg mx-auto py-8">
      {question && (
        <div className="text-center">
          <span className="text-5xl block mb-4">{categoryEmoji}</span>
          <p className="text-xs font-semibold text-light uppercase tracking-wider mb-3">
            Pregunta del día
          </p>
          <p className="text-2xl font-light text-text leading-relaxed mb-8">
            {question.question_text}
          </p>

          {questionState === "answer" && (
            <>
              <textarea
                placeholder="Escribe tu respuesta..."
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                rows={4}
                className="w-full px-4 py-3 rounded-xl border border-border bg-card text-text placeholder:text-light resize-none focus:outline-none focus:border-primary transition-colors mb-4"
              />
              <button
                onClick={handleSubmit}
                disabled={!answer.trim() || submitting}
                className="w-full bg-button text-white py-4 rounded-full font-semibold hover:opacity-90 transition-opacity disabled:opacity-40"
              >
                {submitting ? "Enviando..." : "Enviar"}
              </button>
            </>
          )}

          {questionState === "waiting" && (
            <div className="space-y-4">
              <p className="text-muted">
                {"\u23F3"} Esperando a {partnerName}...
              </p>
              <button
                onClick={loadData}
                className="border border-primary text-primary px-8 py-3 rounded-full font-semibold hover:bg-primary/5 transition-colors"
              >
                Actualizar
              </button>
            </div>
          )}

          {questionState === "reveal" && (
            <div className="space-y-3 text-left">
              <div className="flex rounded-xl overflow-hidden bg-bg">
                <div className="w-1 bg-primary shrink-0" />
                <div className="p-4 flex-1">
                  <p className="text-[11px] font-semibold text-light uppercase tracking-wider mb-1">
                    Tú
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
      )}
    </div>
  );
}

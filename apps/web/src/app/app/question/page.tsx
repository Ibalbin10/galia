"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { AudioRecorder } from "@/components/AudioRecorder";
import { AudioPlayer } from "@/components/AudioPlayer";

interface DailyQuestion {
  id: string;
  category: string;
  question_text: string;
}

interface QuestionResponse {
  user_id: string;
  answer_text: string | null;
  audio_url: string | null;
}

type QuestionState = "answer" | "waiting" | "reveal";
type ResponseMode = "text" | "audio";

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
  const [partnerName, setPartnerName] = useState("Your partner");
  const [question, setQuestion] = useState<DailyQuestion | null>(null);
  const [questionState, setQuestionState] = useState<QuestionState>("answer");
  const [answer, setAnswer] = useState("");
  const [responseMode, setResponseMode] = useState<ResponseMode>("text");
  const [myResponse, setMyResponse] = useState<QuestionResponse | null>(null);
  const [partnerResponse, setPartnerResponse] =
    useState<QuestionResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const audioBlobRef = useRef<Blob | null>(null);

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
        .select("user_id, answer_text, audio_url")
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

  async function uploadAudio(blob: Blob): Promise<string | null> {
    if (!userId || !question) return null;

    const today = new Date().toLocaleDateString("en-CA");
    const ext = blob.type.includes("webm") ? "webm" : "ogg";
    const path = `${userId}/${question.id}_${today}.${ext}`;

    const { error } = await supabase.storage
      .from("audio-responses")
      .upload(path, blob, { contentType: blob.type, upsert: true });

    if (error) return null;

    const { data } = supabase.storage
      .from("audio-responses")
      .getPublicUrl(path);

    return data.publicUrl;
  }

  async function handleSubmit() {
    if (!question || !userId || !relationshipId) return;

    const isAudio = responseMode === "audio" && audioBlobRef.current;
    const isText = responseMode === "text" && answer.trim();
    if (!isAudio && !isText) return;

    setSubmitting(true);
    setSubmitError("");
    const today = new Date().toLocaleDateString("en-CA");

    let audioUrl: string | null = null;
    if (isAudio) {
      audioUrl = await uploadAudio(audioBlobRef.current!);
      if (!audioUrl) {
        setSubmitError("Failed to upload audio. Please try again.");
        setSubmitting(false);
        return;
      }
    }

    const { error: insertError } = await supabase.from("question_responses").insert({
      question_id: question.id,
      relationship_id: relationshipId,
      user_id: userId,
      answer_text: isText ? answer.trim() : null,
      audio_url: audioUrl,
      question_date: today,
    });

    setSubmitting(false);
    if (insertError) {
      setSubmitError("Something went wrong. Please try again.");
      return;
    }

    setMyResponse({
      user_id: userId,
      answer_text: isText ? answer.trim() : null,
      audio_url: audioUrl,
    });
    setQuestionState(partnerResponse ? "reveal" : "waiting");
  }

  const canSubmit =
    responseMode === "text"
      ? !!answer.trim()
      : !!audioBlobRef.current;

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
            Question of the day
          </p>
          <p className="text-2xl font-light text-text leading-relaxed mb-8">
            {question.question_text}
          </p>

          {questionState === "answer" && (
            <>
              <div className="flex justify-center gap-1 mb-4">
                <button
                  type="button"
                  onClick={() => setResponseMode("text")}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    responseMode === "text"
                      ? "bg-primary text-white"
                      : "bg-card text-light hover:text-text border border-border"
                  }`}
                >
                  Text
                </button>
                <button
                  type="button"
                  onClick={() => setResponseMode("audio")}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    responseMode === "audio"
                      ? "bg-primary text-white"
                      : "bg-card text-light hover:text-text border border-border"
                  }`}
                >
                  Audio
                </button>
              </div>

              {responseMode === "text" ? (
                <textarea
                  placeholder="Write your answer..."
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl border border-border bg-card text-text placeholder:text-light resize-none focus:outline-none focus:border-primary transition-colors mb-4"
                />
              ) : (
                <div className="mb-4">
                  <AudioRecorder
                    onRecorded={(blob) => {
                      audioBlobRef.current = blob;
                    }}
                  />
                </div>
              )}

              {submitError && <p className="text-red-500 text-sm mb-3">{submitError}</p>}

              <button
                onClick={handleSubmit}
                disabled={!canSubmit || submitting}
                className="w-full bg-button text-white py-4 rounded-full font-semibold hover:opacity-90 transition-opacity disabled:opacity-40"
              >
                {submitting ? "Submitting..." : "Submit"}
              </button>
            </>
          )}

          {questionState === "waiting" && (
            <div className="space-y-4">
              <p className="text-muted">
                {"\u23F3"} Waiting for {partnerName}...
              </p>
              <button
                onClick={loadData}
                className="border border-primary text-primary px-8 py-3 rounded-full font-semibold hover:bg-primary/5 transition-colors"
              >
                Refresh
              </button>
            </div>
          )}

          {questionState === "reveal" && (
            <div className="space-y-3 text-left">
              <ResponseCard
                label="You"
                accentColor="bg-primary"
                response={myResponse}
              />
              <ResponseCard
                label={partnerName.toUpperCase()}
                accentColor="bg-accent-green"
                response={partnerResponse}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ResponseCard({
  label,
  accentColor,
  response,
}: {
  label: string;
  accentColor: string;
  response: QuestionResponse | null;
}) {
  return (
    <div className="flex rounded-xl overflow-hidden bg-bg">
      <div className={`w-1 ${accentColor} shrink-0`} />
      <div className="p-4 flex-1">
        <p className="text-[11px] font-semibold text-light uppercase tracking-wider mb-1">
          {label}
        </p>
        {response?.answer_text && (
          <p className="text-sm text-text leading-relaxed">
            {response.answer_text}
          </p>
        )}
        {response?.audio_url && (
          <AudioPlayer src={response.audio_url} />
        )}
      </div>
    </div>
  );
}

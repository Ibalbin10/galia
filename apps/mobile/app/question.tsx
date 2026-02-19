import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  Alert,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { supabase } from "../lib/supabase";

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
  gratitude: "🙏",
  communication: "💬",
  conflict: "🤝",
  love_languages: "❤️",
  future: "🔮",
  fun: "🎉",
  intimacy: "💓",
  connection: "🔗",
  growth: "🌱",
};

export default function QuestionStandalone() {
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [relationshipId, setRelationshipId] = useState<string | null>(null);
  const [partnerName, setPartnerName] = useState("Your partner");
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

    if (error) {
      Alert.alert("Error", error.message);
      return;
    }

    setMyResponse({ user_id: userId, answer_text: answer.trim() });
    setQuestionState(partnerResponse ? "reveal" : "waiting");
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#E8927C" />
      </View>
    );
  }

  const categoryEmoji = question
    ? CATEGORY_EMOJI[question.category] ?? "💡"
    : "";

  return (
    <View style={styles.container}>
      <Pressable style={styles.closeBtn} onPress={() => router.back()}>
        <Text style={styles.closeText}>✕</Text>
      </Pressable>

      {question && (
        <View style={styles.content}>
          <Text style={styles.emoji}>{categoryEmoji}</Text>
          <Text style={styles.label}>TODAY'S QUESTION</Text>
          <Text style={styles.questionText}>{question.question_text}</Text>

          {questionState === "answer" && (
            <>
              <TextInput
                style={styles.textArea}
                placeholder="Type your answer..."
                placeholderTextColor="#C4B8B4"
                value={answer}
                onChangeText={setAnswer}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
              <Pressable
                style={[
                  styles.button,
                  (!answer.trim() || submitting) && styles.buttonDisabled,
                ]}
                onPress={handleSubmit}
                disabled={!answer.trim() || submitting}
              >
                <Text style={styles.buttonText}>
                  {submitting ? "Sending..." : "Submit"}
                </Text>
              </Pressable>
            </>
          )}

          {questionState === "waiting" && (
            <View style={styles.waitingRow}>
              <Text style={styles.waitingText}>
                ⏳ Waiting for {partnerName}...
              </Text>
              <Pressable style={styles.refreshBtn} onPress={loadData}>
                <Text style={styles.refreshBtnText}>Refresh</Text>
              </Pressable>
            </View>
          )}

          {questionState === "reveal" && (
            <View style={styles.revealContainer}>
              <View style={styles.revealCard}>
                <View style={styles.revealAccent} />
                <View style={styles.revealBody}>
                  <Text style={styles.revealLabel}>YOU</Text>
                  <Text style={styles.revealText}>
                    {myResponse?.answer_text}
                  </Text>
                </View>
              </View>
              <View style={styles.revealCard}>
                <View style={[styles.revealAccent, styles.partnerAccent]} />
                <View style={styles.revealBody}>
                  <Text style={styles.revealLabel}>
                    {partnerName.toUpperCase()}
                  </Text>
                  <Text style={styles.revealText}>
                    {partnerResponse?.answer_text}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF5F3",
    paddingHorizontal: 28,
    paddingTop: 56,
    paddingBottom: 36,
  },
  centered: {
    flex: 1,
    backgroundColor: "#FFF5F3",
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtn: {
    position: "absolute",
    top: 56,
    right: 28,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  closeText: {
    fontSize: 18,
    color: "#999",
  },
  content: {
    flex: 1,
    justifyContent: "center",
  },
  emoji: {
    fontSize: 48,
    textAlign: "center",
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#B0A8A4",
    letterSpacing: 1,
    textAlign: "center",
    marginBottom: 12,
  },
  questionText: {
    fontSize: 24,
    fontWeight: "300",
    color: "#333",
    lineHeight: 34,
    textAlign: "center",
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  textArea: {
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    minHeight: 100,
    color: "#333",
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: "#E0D8D5",
  },
  button: {
    backgroundColor: "#C9ADA1",
    paddingVertical: 18,
    borderRadius: 30,
    alignItems: "center",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  waitingRow: {
    alignItems: "center",
    gap: 16,
  },
  waitingText: {
    fontSize: 16,
    color: "#888",
  },
  refreshBtn: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: "#E8927C",
  },
  refreshBtnText: {
    color: "#E8927C",
    fontSize: 15,
    fontWeight: "600",
  },
  revealContainer: {
    gap: 12,
  },
  revealCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    overflow: "hidden",
  },
  revealAccent: {
    width: 4,
    backgroundColor: "#E8927C",
  },
  partnerAccent: {
    backgroundColor: "#4CAF50",
  },
  revealBody: {
    flex: 1,
    padding: 16,
  },
  revealLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#B0A8A4",
    letterSpacing: 1,
    marginBottom: 4,
  },
  revealText: {
    fontSize: 16,
    color: "#333",
    lineHeight: 24,
  },
});

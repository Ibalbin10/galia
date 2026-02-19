import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { supabase } from "../../lib/supabase";

type Screen = "loading" | "no_pair" | "answer" | "waiting" | "reveal";

interface DailyQuestion {
  id: string;
  category: string;
  question_text: string;
}

interface Response {
  user_id: string;
  answer_text: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  gratitude: "Gratitude",
  communication: "Communication",
  conflict: "Conflict",
  love_languages: "Love Languages",
  future: "Future",
  fun: "Fun",
};

const CATEGORY_EMOJI: Record<string, string> = {
  gratitude: "🙏",
  communication: "💬",
  conflict: "🤝",
  love_languages: "❤️",
  future: "🔮",
  fun: "🎉",
};

export default function ExploreScreen() {
  const [screen, setScreen] = useState<Screen>("loading");
  const [question, setQuestion] = useState<DailyQuestion | null>(null);
  const [answer, setAnswer] = useState("");
  const [myResponse, setMyResponse] = useState<Response | null>(null);
  const [partnerResponse, setPartnerResponse] = useState<Response | null>(null);
  const [partnerName, setPartnerName] = useState("Your partner");
  const [submitting, setSubmitting] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setScreen("loading");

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
      setScreen("no_pair");
      return;
    }

    const { data: partner } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("relationship_id", profile.relationship_id)
      .neq("id", user.id)
      .single();

    if (partner) setPartnerName(partner.display_name);

    const today = new Date().toISOString().split("T")[0];

    const { data: questionData, error: questionError } = await supabase.rpc(
      "get_daily_question",
      { p_date: today }
    );

    if (questionError || !questionData || questionData.length === 0) {
      Alert.alert("Error", "Could not load today's question");
      return;
    }

    const todayQuestion = questionData[0];
    setQuestion(todayQuestion);

    const { data: responses } = await supabase
      .from("question_responses")
      .select("user_id, answer_text")
      .eq("question_id", todayQuestion.id)
      .eq("question_date", today)
      .eq("relationship_id", profile.relationship_id);

    const mine = responses?.find((r: Response) => r.user_id === user.id);
    const theirs = responses?.find((r: Response) => r.user_id !== user.id);

    setMyResponse(mine ?? null);
    setPartnerResponse(theirs ?? null);

    if (!mine) {
      setScreen("answer");
    } else if (!theirs) {
      setScreen("waiting");
    } else {
      setScreen("reveal");
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit() {
    if (!answer.trim() || !question || !userId) return;
    setSubmitting(true);

    const { data: profile } = await supabase
      .from("profiles")
      .select("relationship_id")
      .eq("id", userId)
      .single();

    if (!profile?.relationship_id) {
      setSubmitting(false);
      return;
    }

    const today = new Date().toISOString().split("T")[0];

    const { error } = await supabase.from("question_responses").insert({
      question_id: question.id,
      relationship_id: profile.relationship_id,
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

    if (partnerResponse) {
      setScreen("reveal");
    } else {
      setScreen("waiting");
    }
  }

  if (screen === "loading") {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#E8927C" />
      </View>
    );
  }

  if (screen === "no_pair") {
    return (
      <View style={styles.centered}>
        <Text style={styles.noPairEmoji}>💑</Text>
        <Text style={styles.noPairTitle}>Pair up first</Text>
        <Text style={styles.noPairSubtitle}>
          You need to be connected with your partner to explore daily questions.
        </Text>
      </View>
    );
  }

  const categoryLabel = question
    ? CATEGORY_LABELS[question.category] ?? question.category
    : "";
  const categoryEmoji = question
    ? CATEGORY_EMOJI[question.category] ?? "💡"
    : "";

  if (screen === "answer") {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryEmoji}>{categoryEmoji}</Text>
            <Text style={styles.categoryText}>{categoryLabel}</Text>
          </View>
          <Text style={styles.questionText}>{question?.question_text}</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Type your answer..."
            value={answer}
            onChangeText={setAnswer}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />
          <Text style={styles.hint}>
            Your partner won't see your answer until they respond too.
          </Text>
        </View>
        <Pressable
          style={[styles.button, (!answer.trim() || submitting) && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={!answer.trim() || submitting}
        >
          <Text style={styles.buttonText}>
            {submitting ? "Sending..." : "Submit Answer"}
          </Text>
        </Pressable>
      </View>
    );
  }

  if (screen === "waiting") {
    return (
      <View style={styles.container}>
        <View style={styles.waitingContent}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryEmoji}>{categoryEmoji}</Text>
            <Text style={styles.categoryText}>{categoryLabel}</Text>
          </View>
          <Text style={styles.questionText}>{question?.question_text}</Text>
          <View style={styles.myAnswerCard}>
            <Text style={styles.cardLabel}>Your answer</Text>
            <Text style={styles.cardText}>{myResponse?.answer_text}</Text>
          </View>
          <View style={styles.waitingBanner}>
            <Text style={styles.waitingEmoji}>⏳</Text>
            <Text style={styles.waitingText}>
              Waiting for {partnerName} to answer...
            </Text>
          </View>
          <Pressable style={styles.refreshButton} onPress={loadData}>
            <Text style={styles.refreshText}>Refresh</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.scrollContent}>
      <View style={styles.categoryBadge}>
        <Text style={styles.categoryEmoji}>{categoryEmoji}</Text>
        <Text style={styles.categoryText}>{categoryLabel}</Text>
      </View>
      <Text style={styles.questionText}>{question?.question_text}</Text>

      <View style={styles.revealCard}>
        <Text style={styles.cardLabel}>You</Text>
        <Text style={styles.cardText}>{myResponse?.answer_text}</Text>
      </View>

      <View style={[styles.revealCard, styles.partnerCard]}>
        <Text style={styles.cardLabel}>{partnerName}</Text>
        <Text style={styles.cardText}>{partnerResponse?.answer_text}</Text>
      </View>

      <Text style={styles.revealHint}>
        Come back tomorrow for a new question ✨
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF5F3",
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
    justifyContent: "space-between",
  },
  scrollContainer: {
    flex: 1,
    backgroundColor: "#FFF5F3",
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    backgroundColor: "#FFF5F3",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  content: {},
  waitingContent: {
    flex: 1,
  },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    alignSelf: "flex-start",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginBottom: 16,
    gap: 6,
  },
  categoryEmoji: {
    fontSize: 16,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#E8927C",
  },
  questionText: {
    fontSize: 24,
    fontWeight: "700",
    color: "#333",
    lineHeight: 32,
    marginBottom: 24,
  },
  textArea: {
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#E0D8D5",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    minHeight: 120,
  },
  hint: {
    fontSize: 13,
    color: "#aaa",
    textAlign: "center",
    marginTop: 16,
  },
  button: {
    backgroundColor: "#E8927C",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
  myAnswerCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  waitingBanner: {
    alignItems: "center",
    padding: 24,
  },
  waitingEmoji: {
    fontSize: 40,
    marginBottom: 12,
  },
  waitingText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
  },
  refreshButton: {
    alignSelf: "center",
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#E8927C",
  },
  refreshText: {
    color: "#E8927C",
    fontSize: 15,
    fontWeight: "600",
  },
  revealCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#E8927C",
  },
  partnerCard: {
    borderLeftColor: "#4CAF50",
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#999",
    marginBottom: 8,
    textTransform: "uppercase",
  },
  cardText: {
    fontSize: 16,
    color: "#333",
    lineHeight: 22,
  },
  revealHint: {
    fontSize: 14,
    color: "#aaa",
    textAlign: "center",
    marginTop: 16,
  },
  noPairEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  noPairTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#333",
    marginBottom: 8,
  },
  noPairSubtitle: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    lineHeight: 22,
  },
});

import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { supabase } from "../../lib/supabase";

type Screen = "loading" | "intro" | "question" | "submitting" | "waiting" | "results";

interface QuizMeta {
  id: string;
  title: string;
  description: string;
  category: string;
  question_count: number;
}

interface QuizItem {
  id: string;
  statement_text: string;
  sort_order: number;
}

interface AnswerEntry {
  item_id: string;
  score: number;
}

const LIKERT_LABELS = [
  "Strongly disagree",
  "Disagree",
  "Neutral",
  "Agree",
  "Strongly agree",
];

export default function QuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [screen, setScreen] = useState<Screen>("loading");
  const [quiz, setQuiz] = useState<QuizMeta | null>(null);
  const [items, setItems] = useState<QuizItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerEntry[]>([]);
  const [selectedScore, setSelectedScore] = useState<number | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [relationshipId, setRelationshipId] = useState<string | null>(null);
  const [partnerName, setPartnerName] = useState("Your partner");
  const [myAnswers, setMyAnswers] = useState<AnswerEntry[]>([]);
  const [partnerAnswers, setPartnerAnswers] = useState<AnswerEntry[]>([]);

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

    const { data: partner } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("relationship_id", profile.relationship_id)
      .neq("id", user.id)
      .single();

    if (partner) setPartnerName(partner.display_name);

    const [quizRes, itemsRes] = await Promise.all([
      supabase.from("quizzes").select("*").eq("id", id).single(),
      supabase
        .from("quiz_items")
        .select("*")
        .eq("quiz_id", id)
        .order("sort_order"),
    ]);

    if (!quizRes.data || !itemsRes.data) {
      Alert.alert("Error", "Quiz not found");
      router.back();
      return;
    }

    setQuiz(quizRes.data);
    setItems(itemsRes.data);

    const { data: responses } = await supabase
      .from("quiz_responses")
      .select("user_id, answers")
      .eq("quiz_id", id)
      .eq("relationship_id", profile.relationship_id);

    const mine = responses?.find((r) => r.user_id === user.id);
    const theirs = responses?.find((r) => r.user_id !== user.id);

    if (mine && theirs) {
      setMyAnswers(mine.answers as AnswerEntry[]);
      setPartnerAnswers(theirs.answers as AnswerEntry[]);
      setScreen("results");
    } else if (mine) {
      setMyAnswers(mine.answers as AnswerEntry[]);
      setScreen("waiting");
    } else {
      setScreen("intro");
    }
  }

  function handleSelectScore(score: number) {
    setSelectedScore(score);
  }

  function handleNext() {
    if (selectedScore === null) return;

    const entry: AnswerEntry = {
      item_id: items[currentIndex].id,
      score: selectedScore,
    };

    const newAnswers = [...answers, entry];
    setAnswers(newAnswers);
    setSelectedScore(null);

    if (currentIndex < items.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      submitQuiz(newAnswers);
    }
  }

  async function submitQuiz(finalAnswers: AnswerEntry[]) {
    if (!userId || !relationshipId) return;
    setScreen("submitting");

    const { error } = await supabase.from("quiz_responses").insert({
      quiz_id: id,
      relationship_id: relationshipId,
      user_id: userId,
      answers: finalAnswers,
    });

    if (error) {
      Alert.alert("Error", error.message);
      setScreen("question");
      return;
    }

    setMyAnswers(finalAnswers);

    const { data: partnerRes } = await supabase
      .from("quiz_responses")
      .select("answers")
      .eq("quiz_id", id)
      .eq("relationship_id", relationshipId)
      .neq("user_id", userId)
      .single();

    if (partnerRes) {
      setPartnerAnswers(partnerRes.answers as AnswerEntry[]);
      setScreen("results");
    } else {
      setScreen("waiting");
    }
  }

  async function refreshWaiting() {
    if (!userId || !relationshipId) return;

    const { data: partnerRes } = await supabase
      .from("quiz_responses")
      .select("answers")
      .eq("quiz_id", id)
      .eq("relationship_id", relationshipId)
      .neq("user_id", userId)
      .single();

    if (partnerRes) {
      setPartnerAnswers(partnerRes.answers as AnswerEntry[]);
      setScreen("results");
    }
  }

  if (screen === "loading" || screen === "submitting") {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#E8927C" />
      </View>
    );
  }

  if (screen === "intro" && quiz) {
    return (
      <View style={styles.container}>
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
        <View style={styles.introContent}>
          <Text style={styles.introEmoji}>📝</Text>
          <Text style={styles.introTitle}>{quiz.title}</Text>
          <Text style={styles.introDesc}>{quiz.description}</Text>
          <View style={styles.introMeta}>
            <Text style={styles.introMetaText}>
              {quiz.question_count} questions · Answer honestly
            </Text>
          </View>
        </View>
        <Pressable
          style={styles.button}
          onPress={() => setScreen("question")}
        >
          <Text style={styles.buttonText}>Start Quiz</Text>
        </Pressable>
      </View>
    );
  }

  if (screen === "question" && items.length > 0) {
    const item = items[currentIndex];
    const progress = (currentIndex + 1) / items.length;

    return (
      <View style={styles.container}>
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>

        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>

        <View style={styles.questionContent}>
          <Text style={styles.stepLabel}>
            {currentIndex + 1} of {items.length}
          </Text>
          <Text style={styles.statementText}>{item.statement_text}</Text>

          <View style={styles.likertRow}>
            {[1, 2, 3, 4, 5].map((score) => (
              <Pressable
                key={score}
                style={[
                  styles.likertOption,
                  selectedScore === score && styles.likertOptionSelected,
                ]}
                onPress={() => handleSelectScore(score)}
              >
                <View
                  style={[
                    styles.likertCircle,
                    selectedScore === score && styles.likertCircleSelected,
                    {
                      width: 20 + score * 6,
                      height: 20 + score * 6,
                      borderRadius: (20 + score * 6) / 2,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.likertLabel,
                    selectedScore === score && styles.likertLabelSelected,
                  ]}
                  numberOfLines={2}
                >
                  {LIKERT_LABELS[score - 1]}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable
          style={[styles.button, selectedScore === null && styles.buttonDisabled]}
          onPress={handleNext}
          disabled={selectedScore === null}
        >
          <Text style={styles.buttonText}>
            {currentIndex < items.length - 1 ? "Next" : "Submit"}
          </Text>
        </Pressable>
      </View>
    );
  }

  if (screen === "waiting") {
    return (
      <View style={styles.container}>
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
        <View style={styles.waitingContent}>
          <View style={styles.waitingCircle}>
            <Text style={styles.waitingEmoji}>⏳</Text>
          </View>
          <Text style={styles.waitingTitle}>Quiz submitted!</Text>
          <Text style={styles.waitingSubtitle}>
            Waiting for {partnerName} to complete the quiz...
          </Text>
          <Pressable style={styles.refreshButton} onPress={refreshWaiting}>
            <Text style={styles.refreshButtonText}>Check again</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (screen === "results" && items.length > 0) {
    return (
      <View style={styles.container}>
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
        <ScrollView
          style={styles.resultsScroll}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.resultsTitle}>{quiz?.title}</Text>
          <Text style={styles.resultsSubtitle}>Your results together</Text>

          {items.map((item) => {
            const myScore =
              myAnswers.find((a) => a.item_id === item.id)?.score ?? 0;
            const partnerScore =
              partnerAnswers.find((a) => a.item_id === item.id)?.score ?? 0;
            const diff = Math.abs(myScore - partnerScore);
            const aligned = diff <= 1;

            return (
              <View key={item.id} style={styles.resultItem}>
                <Text style={styles.resultStatement}>
                  {item.statement_text}
                </Text>
                <View style={styles.resultScores}>
                  <View style={styles.resultScoreRow}>
                    <View style={[styles.resultDot, styles.resultDotMe]} />
                    <Text style={styles.resultScoreLabel}>You</Text>
                    <View style={styles.resultBarBg}>
                      <View
                        style={[
                          styles.resultBarFill,
                          styles.resultBarMe,
                          { width: `${(myScore / 5) * 100}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.resultScoreNum}>{myScore}</Text>
                  </View>
                  <View style={styles.resultScoreRow}>
                    <View style={[styles.resultDot, styles.resultDotPartner]} />
                    <Text style={styles.resultScoreLabel}>{partnerName}</Text>
                    <View style={styles.resultBarBg}>
                      <View
                        style={[
                          styles.resultBarFill,
                          styles.resultBarPartner,
                          { width: `${(partnerScore / 5) * 100}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.resultScoreNum}>{partnerScore}</Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.alignmentBadge,
                    aligned
                      ? styles.alignmentBadgeGood
                      : styles.alignmentBadgeGrow,
                  ]}
                >
                  <Text
                    style={[
                      styles.alignmentText,
                      aligned
                        ? styles.alignmentTextGood
                        : styles.alignmentTextGrow,
                    ]}
                  >
                    {aligned ? "Aligned" : "Room to grow"}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>

        <Pressable style={styles.button} onPress={() => router.back()}>
          <Text style={styles.buttonText}>Done</Text>
        </Pressable>
      </View>
    );
  }

  return null;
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
  progressBar: {
    height: 4,
    backgroundColor: "#E0D8D5",
    borderRadius: 2,
    marginTop: 8,
    marginBottom: 32,
  },
  progressFill: {
    height: 4,
    backgroundColor: "#E8927C",
    borderRadius: 2,
  },
  introContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  introEmoji: {
    fontSize: 56,
    marginBottom: 20,
  },
  introTitle: {
    fontSize: 34,
    fontWeight: "300",
    color: "#E8927C",
    textAlign: "center",
    marginBottom: 12,
  },
  introDesc: {
    fontSize: 16,
    color: "#888",
    textAlign: "center",
    lineHeight: 24,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  introMeta: {
    backgroundColor: "#fff",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  introMetaText: {
    fontSize: 13,
    color: "#B0A8A4",
  },
  questionContent: {
    flex: 1,
    justifyContent: "center",
  },
  stepLabel: {
    fontSize: 13,
    color: "#B0A8A4",
    textAlign: "center",
    marginBottom: 16,
  },
  statementText: {
    fontSize: 22,
    fontWeight: "300",
    color: "#333",
    textAlign: "center",
    lineHeight: 32,
    marginBottom: 40,
    paddingHorizontal: 8,
  },
  likertRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingHorizontal: 4,
  },
  likertOption: {
    alignItems: "center",
    flex: 1,
  },
  likertOptionSelected: {},
  likertCircle: {
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "#E0D8D5",
    marginBottom: 8,
  },
  likertCircleSelected: {
    borderColor: "#E8927C",
    backgroundColor: "#FFF0EC",
  },
  likertLabel: {
    fontSize: 10,
    color: "#B0A8A4",
    textAlign: "center",
  },
  likertLabelSelected: {
    color: "#E8927C",
    fontWeight: "600",
  },
  button: {
    backgroundColor: "#C9ADA1",
    paddingVertical: 18,
    borderRadius: 30,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  waitingContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  waitingCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  waitingEmoji: {
    fontSize: 36,
  },
  waitingTitle: {
    fontSize: 24,
    fontWeight: "300",
    color: "#E8927C",
    marginBottom: 8,
  },
  waitingSubtitle: {
    fontSize: 15,
    color: "#888",
    textAlign: "center",
    marginBottom: 24,
  },
  refreshButton: {
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: "#E8927C",
  },
  refreshButtonText: {
    color: "#E8927C",
    fontSize: 15,
    fontWeight: "600",
  },
  resultsScroll: {
    flex: 1,
    marginBottom: 12,
  },
  resultsTitle: {
    fontSize: 28,
    fontWeight: "300",
    color: "#E8927C",
    textAlign: "center",
    marginBottom: 4,
  },
  resultsSubtitle: {
    fontSize: 14,
    color: "#B0A8A4",
    textAlign: "center",
    marginBottom: 24,
  },
  resultItem: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
  },
  resultStatement: {
    fontSize: 15,
    color: "#333",
    lineHeight: 22,
    marginBottom: 14,
  },
  resultScores: {
    gap: 8,
    marginBottom: 12,
  },
  resultScoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  resultDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  resultDotMe: {
    backgroundColor: "#E8927C",
  },
  resultDotPartner: {
    backgroundColor: "#4CAF50",
  },
  resultScoreLabel: {
    fontSize: 12,
    color: "#888",
    width: 70,
  },
  resultBarBg: {
    flex: 1,
    height: 6,
    backgroundColor: "#F0E8E5",
    borderRadius: 3,
  },
  resultBarFill: {
    height: 6,
    borderRadius: 3,
  },
  resultBarMe: {
    backgroundColor: "#E8927C",
  },
  resultBarPartner: {
    backgroundColor: "#4CAF50",
  },
  resultScoreNum: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    width: 20,
    textAlign: "right",
  },
  alignmentBadge: {
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  alignmentBadgeGood: {
    backgroundColor: "#E8F5E9",
  },
  alignmentBadgeGrow: {
    backgroundColor: "#FFF0EC",
  },
  alignmentText: {
    fontSize: 12,
    fontWeight: "600",
  },
  alignmentTextGood: {
    color: "#4CAF50",
  },
  alignmentTextGrow: {
    color: "#E8927C",
  },
});

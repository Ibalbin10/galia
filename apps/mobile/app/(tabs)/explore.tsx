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
import { router } from "expo-router";
import { supabase } from "../../lib/supabase";
import { TabHeader } from "../../components/TabHeader";

interface DailyQuestion {
  id: string;
  category: string;
  question_text: string;
}

interface QuestionResponse {
  user_id: string;
  answer_text: string;
}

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

export default function ExploreScreen() {
  const [loading, setLoading] = useState(true);
  const [noPair, setNoPair] = useState(false);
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

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [games, setGames] = useState<Game[]>([]);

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
      setNoPair(true);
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

    if (!partner) {
      setNoPair(true);
      setLoading(false);
      return;
    }

    setPartnerName(partner.display_name);

    const today = new Date().toISOString().split("T")[0];

    const [questionRes, quizzesRes, gamesRes] = await Promise.all([
      supabase.rpc("get_daily_question", { p_date: today }),
      supabase.from("quizzes").select("*").order("sort_order"),
      supabase.from("games").select("*").order("sort_order"),
    ]);

    if (questionRes.data && questionRes.data.length > 0) {
      const todayQuestion = questionRes.data[0];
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

    const { data: myQuizResponses } = await supabase
      .from("quiz_responses")
      .select("quiz_id")
      .eq("user_id", user.id);

    const completedQuizIds = new Set(
      (myQuizResponses ?? []).map((r: { quiz_id: string }) => r.quiz_id)
    );

    setQuizzes(
      (quizzesRes.data ?? []).map(
        (q: { id: string; title: string; description: string; category: string }) => ({
          ...q,
          completed: completedQuizIds.has(q.id),
        })
      )
    );

    const { data: myGameResponses } = await supabase
      .from("game_responses")
      .select("game_id")
      .eq("user_id", user.id);

    const completedGameIds = new Set(
      (myGameResponses ?? []).map((r: { game_id: string }) => r.game_id)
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

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmitQuestion() {
    if (!answer.trim() || !question || !userId || !relationshipId) return;
    setSubmitting(true);

    const today = new Date().toISOString().split("T")[0];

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

  if (noPair) {
    return (
      <View style={styles.centered}>
        <View style={styles.noPairCircle}>
          <Text style={styles.noPairEmoji}>💑</Text>
        </View>
        <Text style={styles.noPairTitle}>Pair up first</Text>
        <Text style={styles.noPairSubtitle}>
          Connect with your partner to start exploring together.
        </Text>
        <View style={styles.noPairActions}>
          <Pressable
            style={styles.noPairBtn}
            onPress={() => router.push("/pair/create")}
          >
            <Text style={styles.noPairBtnText}>Invite my partner</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/pair/join")}>
            <Text style={styles.noPairLink}>I have a code</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const categoryEmoji = question
    ? CATEGORY_EMOJI[question.category] ?? "💡"
    : "";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <TabHeader />

      <Text style={styles.title}>Explore</Text>

      {question && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>TODAY'S QUESTION</Text>
          <View style={styles.questionCard}>
            <Text style={styles.questionEmoji}>{categoryEmoji}</Text>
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
                  numberOfLines={3}
                  textAlignVertical="top"
                />
                <Pressable
                  style={[
                    styles.submitBtn,
                    (!answer.trim() || submitting) && styles.btnDisabled,
                  ]}
                  onPress={handleSubmitQuestion}
                  disabled={!answer.trim() || submitting}
                >
                  <Text style={styles.submitBtnText}>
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
                  <View
                    style={[styles.revealAccent, styles.partnerAccent]}
                  />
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
        </View>
      )}

      {quizzes.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>QUIZZES</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalScroll}
          >
            {quizzes.map((quiz) => (
              <Pressable
                key={quiz.id}
                style={styles.contentCard}
                onPress={() => router.push(`/quiz/${quiz.id}`)}
              >
                <View style={styles.contentCardHeader}>
                  <Text style={styles.contentCardEmoji}>
                    {CATEGORY_EMOJI[quiz.category] ?? "📝"}
                  </Text>
                  {quiz.completed && (
                    <View style={styles.doneBadge}>
                      <Text style={styles.doneBadgeText}>✓</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.contentCardTitle}>{quiz.title}</Text>
                <Text style={styles.contentCardDesc} numberOfLines={2}>
                  {quiz.description}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {games.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>GAMES</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalScroll}
          >
            {games.map((game) => (
              <Pressable
                key={game.id}
                style={styles.contentCard}
                onPress={() => router.push(`/game/${game.id}`)}
              >
                <View style={styles.contentCardHeader}>
                  <Text style={styles.contentCardEmoji}>
                    {game.game_type === "you_or_me" ? "🤔" : "⚡"}
                  </Text>
                  {game.completed && (
                    <View style={styles.doneBadge}>
                      <Text style={styles.doneBadgeText}>✓</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.contentCardTitle}>{game.title}</Text>
                <Text style={styles.contentCardDesc} numberOfLines={2}>
                  {game.description}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF5F3",
  },
  scrollContent: {
    paddingHorizontal: 28,
    paddingTop: 56,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    backgroundColor: "#FFF5F3",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  brand: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 3,
    color: "#E8927C",
  },
  title: {
    fontSize: 34,
    fontWeight: "300",
    color: "#E8927C",
    textAlign: "center",
    marginBottom: 28,
  },
  section: {
    marginBottom: 28,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#B0A8A4",
    letterSpacing: 1,
    marginBottom: 12,
  },
  questionCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
  },
  questionEmoji: {
    fontSize: 28,
    marginBottom: 12,
  },
  questionText: {
    fontSize: 18,
    fontWeight: "300",
    color: "#333",
    lineHeight: 26,
    marginBottom: 16,
  },
  textArea: {
    backgroundColor: "#FFF5F3",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    minHeight: 80,
    color: "#333",
    marginBottom: 12,
  },
  submitBtn: {
    backgroundColor: "#C9ADA1",
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: "center",
  },
  btnDisabled: {
    opacity: 0.4,
  },
  submitBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  waitingRow: {
    alignItems: "center",
    gap: 12,
    paddingTop: 4,
  },
  waitingText: {
    fontSize: 15,
    color: "#888",
  },
  refreshBtn: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#E8927C",
  },
  refreshBtnText: {
    color: "#E8927C",
    fontSize: 14,
    fontWeight: "600",
  },
  revealContainer: {
    gap: 10,
  },
  revealCard: {
    flexDirection: "row",
    backgroundColor: "#FFF5F3",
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
    padding: 14,
  },
  revealLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#B0A8A4",
    letterSpacing: 1,
    marginBottom: 4,
  },
  revealText: {
    fontSize: 15,
    color: "#333",
    lineHeight: 22,
  },
  horizontalScroll: {
    gap: 12,
    paddingRight: 4,
  },
  contentCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 18,
    width: 180,
  },
  contentCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  contentCardEmoji: {
    fontSize: 28,
  },
  doneBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#4CAF50",
    alignItems: "center",
    justifyContent: "center",
  },
  doneBadgeText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  contentCardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  contentCardDesc: {
    fontSize: 13,
    color: "#888",
    lineHeight: 18,
  },
  noPairCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  noPairEmoji: {
    fontSize: 48,
  },
  noPairTitle: {
    fontSize: 24,
    fontWeight: "300",
    color: "#E8927C",
    marginBottom: 8,
  },
  noPairSubtitle: {
    fontSize: 15,
    color: "#888",
    textAlign: "center",
    lineHeight: 22,
  },
  noPairActions: {
    marginTop: 28,
    gap: 14,
    width: "100%",
  },
  noPairBtn: {
    backgroundColor: "#E8927C",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  noPairBtnText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
  noPairLink: {
    color: "#999",
    fontSize: 15,
    textAlign: "center",
  },
});

import { useState, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { supabase } from "../../lib/supabase";
import { TabHeader } from "../../components/TabHeader";

type Filter = "all" | "unanswered" | "answered";
type Section = "quizzes" | "games" | "questions";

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

interface QuestionItem {
  id: string;
  category: string;
  question_text: string;
  answered: boolean;
}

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

const CATEGORY_LABELS: Record<string, string> = {
  gratitude: "Gratitude",
  communication: "Communication",
  conflict: "Conflict",
  love_languages: "Love Languages",
  future: "Future",
  fun: "Fun",
  intimacy: "Intimacy",
  connection: "Connection",
  growth: "Growth",
};

export default function ExploreScreen() {
  const [loading, setLoading] = useState(true);
  const [noPair, setNoPair] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [section, setSection] = useState<Section>("quizzes");
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);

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
      setNoPair(true);
      setLoading(false);
      return;
    }

    const [quizzesRes, gamesRes, questionsRes, quizRespRes, gameRespRes, questionRespRes] =
      await Promise.all([
        supabase.from("quizzes").select("*").order("sort_order"),
        supabase.from("games").select("*").order("sort_order"),
        supabase.from("daily_questions").select("*").order("sort_order"),
        supabase.from("quiz_responses").select("quiz_id").eq("user_id", user.id),
        supabase.from("game_responses").select("game_id").eq("user_id", user.id),
        supabase
          .from("question_responses")
          .select("question_id")
          .eq("user_id", user.id),
      ]);

    const completedQuizIds = new Set(
      (quizRespRes.data ?? []).map((r: { quiz_id: string }) => r.quiz_id)
    );
    const completedGameIds = new Set(
      (gameRespRes.data ?? []).map((r: { game_id: string }) => r.game_id)
    );
    const answeredQuestionIds = new Set(
      (questionRespRes.data ?? []).map(
        (r: { question_id: string }) => r.question_id
      )
    );

    setQuizzes(
      (quizzesRes.data ?? []).map(
        (q: { id: string; title: string; description: string; category: string }) => ({
          ...q,
          completed: completedQuizIds.has(q.id),
        })
      )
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

    setQuestions(
      (questionsRes.data ?? []).map(
        (q: { id: string; category: string; question_text: string }) => ({
          ...q,
          answered: answeredQuestionIds.has(q.id),
        })
      )
    );

    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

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
        <Pressable
          style={styles.noPairBtn}
          onPress={() => router.push("/pair/create")}
        >
          <Text style={styles.noPairBtnText}>Invite my partner</Text>
        </Pressable>
      </View>
    );
  }

  function applyFilter<T extends { completed?: boolean; answered?: boolean }>(
    items: T[]
  ): T[] {
    if (filter === "unanswered")
      return items.filter((i) => !(i.completed ?? i.answered));
    if (filter === "answered")
      return items.filter((i) => i.completed ?? i.answered);
    return items;
  }

  const filteredQuizzes = applyFilter(quizzes);
  const filteredGames = applyFilter(games);
  const filteredQuestions = applyFilter(questions);

  const questionsByCategory = filteredQuestions.reduce(
    (acc, q) => {
      if (!acc[q.category]) acc[q.category] = [];
      acc[q.category].push(q);
      return acc;
    },
    {} as Record<string, QuestionItem[]>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <TabHeader />

      <Text style={styles.title}>Explore</Text>
      <Text style={styles.subtitle}>
        Learn more about your partner in a fun way
      </Text>

      {/* Section tabs */}
      <View style={styles.sectionTabs}>
        {(["quizzes", "games", "questions"] as Section[]).map((s) => (
          <Pressable
            key={s}
            style={[styles.sectionTab, section === s && styles.sectionTabActive]}
            onPress={() => setSection(s)}
          >
            <Text
              style={[
                styles.sectionTabText,
                section === s && styles.sectionTabTextActive,
              ]}
            >
              {s === "quizzes" ? "Quizzes" : s === "games" ? "Games" : "Questions"}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Filter tabs */}
      <View style={styles.filterRow}>
        {(["all", "unanswered", "answered"] as Filter[]).map((f) => (
          <Pressable
            key={f}
            style={[styles.filterTab, filter === f && styles.filterTabActive]}
            onPress={() => setFilter(f)}
          >
            <Text
              style={[
                styles.filterTabText,
                filter === f && styles.filterTabTextActive,
              ]}
            >
              {f === "all" ? "All" : f === "unanswered" ? "Unanswered" : "Answered"}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Quizzes list */}
      {section === "quizzes" && (
        <View style={styles.list}>
          {filteredQuizzes.length === 0 && (
            <Text style={styles.emptyText}>No quizzes to show</Text>
          )}
          {filteredQuizzes.map((quiz) => (
            <Pressable
              key={quiz.id}
              style={styles.listItem}
              onPress={() => router.push(`/quiz/${quiz.id}`)}
            >
              <Text style={styles.listEmoji}>
                {CATEGORY_EMOJI[quiz.category] ?? "📝"}
              </Text>
              <View style={styles.listInfo}>
                <View style={styles.listBadgeRow}>
                  <View style={styles.typeBadge}>
                    <Text style={styles.typeBadgeText}>Quiz</Text>
                  </View>
                </View>
                <Text style={styles.listTitle}>{quiz.title}</Text>
              </View>
              {quiz.completed && (
                <View style={styles.doneBadge}>
                  <Text style={styles.doneBadgeText}>✓</Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      )}

      {/* Games list */}
      {section === "games" && (
        <View style={styles.list}>
          {filteredGames.length === 0 && (
            <Text style={styles.emptyText}>No games to show</Text>
          )}
          {filteredGames.map((game) => (
            <Pressable
              key={game.id}
              style={styles.listItem}
              onPress={() => router.push(`/game/${game.id}`)}
            >
              <Text style={styles.listEmoji}>
                {game.game_type === "you_or_me" ? "🤔" : game.game_type === "multiple_choice" ? "🎯" : "⚡"}
              </Text>
              <View style={styles.listInfo}>
                <View style={styles.listBadgeRow}>
                  <View style={styles.typeBadge}>
                    <Text style={styles.typeBadgeText}>Game</Text>
                  </View>
                </View>
                <Text style={styles.listTitle}>{game.title}</Text>
              </View>
              {game.completed && (
                <View style={styles.doneBadge}>
                  <Text style={styles.doneBadgeText}>✓</Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      )}

      {/* Questions by category */}
      {section === "questions" && (
        <View style={styles.list}>
          {Object.keys(questionsByCategory).length === 0 && (
            <Text style={styles.emptyText}>No questions to show</Text>
          )}
          {Object.entries(questionsByCategory).map(([category, qs]) => (
            <View key={category} style={styles.categorySection}>
              <Text style={styles.categoryLabel}>
                {CATEGORY_EMOJI[category] ?? "💡"}{" "}
                {CATEGORY_LABELS[category] ?? category}
              </Text>
              {qs.map((q) => (
                <View key={q.id} style={styles.questionItem}>
                  <Text style={styles.questionText} numberOfLines={2}>
                    {q.question_text}
                  </Text>
                  {q.answered && (
                    <View style={styles.doneBadgeSmall}>
                      <Text style={styles.doneBadgeText}>✓</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          ))}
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
  title: {
    fontSize: 34,
    fontWeight: "300",
    color: "#E8927C",
    textAlign: "center",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#B0A8A4",
    textAlign: "center",
    marginBottom: 24,
  },
  sectionTabs: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
  },
  sectionTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  sectionTabActive: {
    backgroundColor: "#E8927C",
  },
  sectionTabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#888",
  },
  sectionTabTextActive: {
    color: "#fff",
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 20,
  },
  filterTab: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: "#fff",
  },
  filterTabActive: {
    backgroundColor: "#333",
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#888",
  },
  filterTabTextActive: {
    color: "#fff",
  },
  list: {
    gap: 0,
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 8,
  },
  listEmoji: {
    fontSize: 28,
    marginRight: 14,
  },
  listInfo: {
    flex: 1,
  },
  listBadgeRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  typeBadge: {
    backgroundColor: "#F0E8E5",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#B0A8A4",
  },
  listTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  doneBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#4CAF50",
    alignItems: "center",
    justifyContent: "center",
  },
  doneBadgeSmall: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#4CAF50",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  doneBadgeText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  emptyText: {
    textAlign: "center",
    color: "#B0A8A4",
    fontSize: 15,
    paddingVertical: 32,
  },
  categorySection: {
    marginBottom: 20,
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#E8927C",
    marginBottom: 8,
  },
  questionItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 6,
  },
  questionText: {
    flex: 1,
    fontSize: 15,
    color: "#333",
    lineHeight: 22,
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
    marginBottom: 28,
  },
  noPairBtn: {
    backgroundColor: "#E8927C",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    width: "100%",
  },
  noPairBtnText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
});

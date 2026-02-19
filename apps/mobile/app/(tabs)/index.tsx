import { useEffect, useState, useCallback } from "react";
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

interface PathActivity {
  key: string;
  title: string;
  subtitle: string;
  emoji: string;
  completed: boolean;
  onPress: () => void;
}

export default function HomeScreen() {
  const [loading, setLoading] = useState(true);
  const [noPair, setNoPair] = useState(false);
  const [activities, setActivities] = useState<PathActivity[]>([]);

  const loadPath = useCallback(async () => {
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

    const today = new Date().toLocaleDateString("en-CA");

    const [pulseRes, questionRes, quizRes, gameRes, questionRespRes] =
      await Promise.all([
        supabase
          .from("pulse_entries")
          .select("id")
          .eq("user_id", user.id)
          .eq("pulse_date", today)
          .limit(1),
        supabase.rpc("get_daily_question", { p_date: today }),
        supabase.rpc("get_daily_quiz", { p_date: today }),
        supabase.rpc("get_daily_game", { p_date: today }),
        supabase
          .from("question_responses")
          .select("id")
          .eq("user_id", user.id)
          .eq("question_date", today)
          .limit(1),
      ]);

    const pulseCompleted = (pulseRes.data?.length ?? 0) > 0;
    const questionCompleted = (questionRespRes.data?.length ?? 0) > 0;

    const dailyQuiz = quizRes.data?.[0];
    const dailyGame = gameRes.data?.[0];

    let quizCompleted = false;
    if (dailyQuiz) {
      const { data: qr } = await supabase
        .from("quiz_responses")
        .select("id")
        .eq("quiz_id", dailyQuiz.id)
        .eq("user_id", user.id)
        .limit(1);
      quizCompleted = (qr?.length ?? 0) > 0;
    }

    let gameCompleted = false;
    if (dailyGame) {
      const { data: gr } = await supabase
        .from("game_responses")
        .select("id")
        .eq("game_id", dailyGame.id)
        .eq("user_id", user.id)
        .limit(1);
      gameCompleted = (gr?.length ?? 0) > 0;
    }

    const items: PathActivity[] = [
      {
        key: "pulse",
        title: "Pulse",
        subtitle: "Daily emotional check-in",
        emoji: "💓",
        completed: pulseCompleted,
        onPress: () => router.push("/pulse"),
      },
      {
        key: "quiz",
        title: dailyQuiz?.title ?? "Quiz",
        subtitle: "Compatibility quiz",
        emoji: "📝",
        completed: quizCompleted,
        onPress: () => dailyQuiz && router.push(`/quiz/${dailyQuiz.id}`),
      },
      {
        key: "question",
        title: "Daily Question",
        subtitle: questionRes.data?.[0]?.question_text?.slice(0, 50) + "..." || "Answer together",
        emoji: "💬",
        completed: questionCompleted,
        onPress: () => router.push("/question"),
      },
      {
        key: "game",
        title: dailyGame?.title ?? "Game",
        subtitle:
          dailyGame?.game_type === "you_or_me"
            ? "You or Me?"
            : "This or That?",
        emoji: dailyGame?.game_type === "you_or_me" ? "🤔" : "⚡",
        completed: gameCompleted,
        onPress: () => dailyGame && router.push(`/game/${dailyGame.id}`),
      },
    ];

    setActivities(items);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPath();
    }, [loadPath])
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
          Connect with your partner to start your daily path.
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

  const completedCount = activities.filter((a) => a.completed).length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <TabHeader />

      <Text style={styles.title}>Today</Text>
      <Text style={styles.progressText}>
        {completedCount}/{activities.length} completed
      </Text>

      <View style={styles.path}>
        {activities.map((activity, index) => (
          <View key={activity.key}>
            <Pressable style={styles.pathCard} onPress={activity.onPress}>
              <View style={styles.pathLeft}>
                <View
                  style={[
                    styles.pathDot,
                    activity.completed && styles.pathDotCompleted,
                  ]}
                >
                  {activity.completed ? (
                    <Text style={styles.pathCheck}>✓</Text>
                  ) : (
                    <Text style={styles.pathNumber}>{index + 1}</Text>
                  )}
                </View>
                {index < activities.length - 1 && (
                  <View
                    style={[
                      styles.pathLine,
                      activity.completed && styles.pathLineCompleted,
                    ]}
                  />
                )}
              </View>
              <View style={styles.cardContent}>
                <View style={styles.cardRow}>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle}>{activity.title}</Text>
                    <Text style={styles.cardSubtitle} numberOfLines={1}>
                      {activity.subtitle}
                    </Text>
                  </View>
                  <Text style={styles.cardEmoji}>{activity.emoji}</Text>
                </View>
              </View>
            </Pressable>
          </View>
        ))}
      </View>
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
  progressText: {
    fontSize: 14,
    color: "#B0A8A4",
    textAlign: "center",
    marginBottom: 32,
  },
  path: {
    paddingLeft: 4,
  },
  pathCard: {
    flexDirection: "row",
    marginBottom: 0,
  },
  pathLeft: {
    width: 40,
    alignItems: "center",
  },
  pathDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "#E0D8D5",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  pathDotCompleted: {
    backgroundColor: "#4CAF50",
    borderColor: "#4CAF50",
  },
  pathCheck: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  pathNumber: {
    color: "#B0A8A4",
    fontSize: 14,
    fontWeight: "600",
  },
  pathLine: {
    width: 2,
    flex: 1,
    backgroundColor: "#E0D8D5",
    minHeight: 20,
  },
  pathLineCompleted: {
    backgroundColor: "#4CAF50",
  },
  cardContent: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
    marginLeft: 12,
    marginBottom: 12,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardInfo: {
    flex: 1,
    marginRight: 12,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    color: "#888",
    lineHeight: 18,
  },
  cardEmoji: {
    fontSize: 32,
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

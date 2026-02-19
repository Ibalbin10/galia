import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { supabase } from "../../lib/supabase";
import { TabHeader } from "../../components/TabHeader";

type ViewMode = "me" | "partner" | "us";

interface DayRating {
  day: string;
  rating: number | null;
}

interface EmotionCount {
  name: string;
  emoji: string;
  count: number;
}

interface InfluenceCount {
  name: string;
  count: number;
  positiveCount: number;
  negativeCount: number;
}

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getWeekDates(): string[] {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d.toISOString().split("T")[0];
  });
}

function ratingColor(rating: number): string {
  if (rating >= 4) return "#4CAF50";
  if (rating >= 3) return "#E8927C";
  return "#E57373";
}

export default function InsightsScreen() {
  const [viewMode, setViewMode] = useState<ViewMode>("me");
  const [loading, setLoading] = useState(true);
  const [weekRatings, setWeekRatings] = useState<DayRating[]>([]);
  const [topEmotions, setTopEmotions] = useState<EmotionCount[]>([]);
  const [topInfluences, setTopInfluences] = useState<InfluenceCount[]>([]);
  const [avgRating, setAvgRating] = useState<number | null>(null);
  const [pulseCount, setPulseCount] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [relationshipId, setRelationshipId] = useState<string | null>(null);
  const [hasData, setHasData] = useState(false);
  const [noPair, setNoPair] = useState(false);

  useEffect(() => {
    loadUserContext();
  }, []);

  useEffect(() => {
    if (userId && relationshipId) {
      loadInsights();
    }
  }, [viewMode, userId, relationshipId]);

  async function loadUserContext() {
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
      .select("id")
      .eq("relationship_id", profile.relationship_id)
      .neq("id", user.id)
      .single();

    if (!partner) {
      setNoPair(true);
      setLoading(false);
      return;
    }

    setPartnerId(partner.id);
  }

  async function loadInsights() {
    setLoading(true);
    const weekDates = getWeekDates();
    const startDate = weekDates[0];
    const endDate = weekDates[6];

    const targetUserIds: string[] = [];
    if (viewMode === "me" && userId) targetUserIds.push(userId);
    else if (viewMode === "partner" && partnerId) targetUserIds.push(partnerId);
    else {
      if (userId) targetUserIds.push(userId);
      if (partnerId) targetUserIds.push(partnerId);
    }

    if (targetUserIds.length === 0) {
      setLoading(false);
      return;
    }

    const { data: pulses } = await supabase
      .from("pulse_entries")
      .select("id, user_id, rating, pulse_date")
      .in("user_id", targetUserIds)
      .gte("pulse_date", startDate)
      .lte("pulse_date", endDate);

    const pulseList = pulses ?? [];
    setHasData(pulseList.length > 0);
    setPulseCount(pulseList.length);

    const ratings = weekDates.map((date) => {
      const dayPulses = pulseList.filter((p) => p.pulse_date === date);
      if (dayPulses.length === 0) return { day: date, rating: null };
      const avg =
        dayPulses.reduce((sum, p) => sum + p.rating, 0) / dayPulses.length;
      return { day: date, rating: Math.round(avg * 10) / 10 };
    });
    setWeekRatings(ratings);

    const validRatings = ratings.filter((r) => r.rating !== null);
    setAvgRating(
      validRatings.length > 0
        ? Math.round(
            (validRatings.reduce((s, r) => s + (r.rating ?? 0), 0) /
              validRatings.length) *
              10
          ) / 10
        : null
    );

    const pulseIds = pulseList.map((p) => p.id);

    if (pulseIds.length > 0) {
      const { data: emotionRows } = await supabase
        .from("pulse_emotions")
        .select("emotion_id, emotion_catalog(name, emoji)")
        .in("pulse_id", pulseIds);

      const emotionMap = new Map<
        string,
        { name: string; emoji: string; count: number }
      >();
      (emotionRows ?? []).forEach((row: Record<string, unknown>) => {
        const catalog = row.emotion_catalog as {
          name: string;
          emoji: string;
        } | null;
        if (!catalog) return;
        const key = row.emotion_id as string;
        const existing = emotionMap.get(key);
        if (existing) {
          existing.count++;
        } else {
          emotionMap.set(key, {
            name: catalog.name,
            emoji: catalog.emoji,
            count: 1,
          });
        }
      });
      setTopEmotions(
        Array.from(emotionMap.values())
          .sort((a, b) => b.count - a.count)
          .slice(0, 5)
      );

      const { data: influenceRows } = await supabase
        .from("pulse_influences")
        .select("influence_id, is_positive, influence_catalog(name)")
        .in("pulse_id", pulseIds);

      const influenceMap = new Map<
        string,
        {
          name: string;
          count: number;
          positiveCount: number;
          negativeCount: number;
        }
      >();
      (influenceRows ?? []).forEach((row: Record<string, unknown>) => {
        const catalog = row.influence_catalog as { name: string } | null;
        if (!catalog) return;
        const key = row.influence_id as string;
        const isPositive = row.is_positive as boolean;
        const existing = influenceMap.get(key);
        if (existing) {
          existing.count++;
          if (isPositive) existing.positiveCount++;
          else existing.negativeCount++;
        } else {
          influenceMap.set(key, {
            name: catalog.name,
            count: 1,
            positiveCount: isPositive ? 1 : 0,
            negativeCount: isPositive ? 0 : 1,
          });
        }
      });
      setTopInfluences(
        Array.from(influenceMap.values())
          .sort((a, b) => b.count - a.count)
          .slice(0, 5)
      );
    } else {
      setTopEmotions([]);
      setTopInfluences([]);
    }

    setLoading(false);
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
          Connect with your partner to see shared insights.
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <TabHeader />

      <Text style={styles.title}>Insights</Text>
      <Text style={styles.subtitle}>This week</Text>

      <View style={styles.toggleRow}>
        {(["me", "partner", "us"] as ViewMode[]).map((mode) => (
          <Pressable
            key={mode}
            style={[
              styles.toggleBtn,
              viewMode === mode && styles.toggleBtnActive,
            ]}
            onPress={() => setViewMode(mode)}
          >
            <Text
              style={[
                styles.toggleText,
                viewMode === mode && styles.toggleTextActive,
              ]}
            >
              {mode === "me" ? "Me" : mode === "partner" ? "Partner" : "Us"}
            </Text>
          </Pressable>
        ))}
      </View>

      {!hasData ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>📊</Text>
          <Text style={styles.emptyTitle}>No pulses yet</Text>
          <Text style={styles.emptySubtitle}>
            Complete your daily pulse to see insights here.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Weekly Pulse</Text>
            <View style={styles.chartRow}>
              {weekRatings.map((day, i) => {
                const isToday =
                  day.day === new Date().toISOString().split("T")[0];
                return (
                  <View key={day.day} style={styles.chartCol}>
                    <View style={styles.barContainer}>
                      {day.rating !== null ? (
                        <View
                          style={[
                            styles.bar,
                            {
                              height: `${(day.rating / 5) * 100}%`,
                              backgroundColor: ratingColor(day.rating),
                            },
                          ]}
                        >
                          <Text style={styles.barLabel}>{day.rating}</Text>
                        </View>
                      ) : (
                        <View style={styles.barEmpty} />
                      )}
                    </View>
                    <Text
                      style={[styles.dayLabel, isToday && styles.dayLabelToday]}
                    >
                      {DAY_LABELS[i]}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{pulseCount}</Text>
              <Text style={styles.statLabel}>Pulses</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {avgRating !== null ? avgRating : "-"}
              </Text>
              <Text style={styles.statLabel}>Average</Text>
            </View>
          </View>

          {topEmotions.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Top Emotions</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.emotionRow}
              >
                {topEmotions.map((em) => (
                  <View key={em.name} style={styles.emotionItem}>
                    <View style={styles.emotionCircle}>
                      <Text style={styles.emotionEmoji}>{em.emoji}</Text>
                    </View>
                    <Text style={styles.emotionName}>{em.name}</Text>
                    <Text style={styles.emotionCount}>{em.count}x</Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {topInfluences.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Top Influences</Text>
              {topInfluences.map((inf) => {
                const maxCount = topInfluences[0].count;
                const pct = Math.round((inf.count / maxCount) * 100);
                return (
                  <View key={inf.name} style={styles.influenceItem}>
                    <View style={styles.influenceHeader}>
                      <Text style={styles.influenceName}>{inf.name}</Text>
                      <View style={styles.influenceBadges}>
                        {inf.positiveCount > 0 && (
                          <View style={styles.badgePos}>
                            <Text style={styles.badgePosText}>
                              ↑ {inf.positiveCount}
                            </Text>
                          </View>
                        )}
                        {inf.negativeCount > 0 && (
                          <View style={styles.badgeNeg}>
                            <Text style={styles.badgeNegText}>
                              ↓ {inf.negativeCount}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                    <View style={styles.influenceBarBg}>
                      <View
                        style={[styles.influenceBarFill, { width: `${pct}%` }]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </>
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
    marginBottom: 4,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    color: "#888",
    marginBottom: 24,
    textAlign: "center",
  },
  toggleRow: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 28,
    padding: 4,
    marginBottom: 28,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 24,
  },
  toggleBtnActive: {
    backgroundColor: "#C9ADA1",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#B0A8A4",
  },
  toggleTextActive: {
    color: "#fff",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#B0A8A4",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 16,
  },
  chartRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 120,
  },
  chartCol: {
    flex: 1,
    alignItems: "center",
  },
  barContainer: {
    flex: 1,
    width: 28,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  bar: {
    width: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 4,
    minHeight: 24,
  },
  barLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#fff",
  },
  barEmpty: {
    width: 28,
    height: 4,
    backgroundColor: "#F0E8E5",
    borderRadius: 2,
  },
  dayLabel: {
    fontSize: 11,
    color: "#B0A8A4",
    marginTop: 8,
  },
  dayLabelToday: {
    color: "#E8927C",
    fontWeight: "700",
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
  },
  statValue: {
    fontSize: 32,
    fontWeight: "300",
    color: "#E8927C",
  },
  statLabel: {
    fontSize: 13,
    color: "#B0A8A4",
    marginTop: 4,
  },
  emotionRow: {
    gap: 20,
    paddingVertical: 4,
  },
  emotionItem: {
    alignItems: "center",
  },
  emotionCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#FFF5F3",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  emotionEmoji: {
    fontSize: 26,
  },
  emotionName: {
    fontSize: 12,
    color: "#888",
    marginBottom: 2,
  },
  emotionCount: {
    fontSize: 12,
    fontWeight: "600",
    color: "#E8927C",
  },
  influenceItem: {
    marginBottom: 14,
  },
  influenceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  influenceName: {
    fontSize: 15,
    color: "#444",
  },
  influenceBadges: {
    flexDirection: "row",
    gap: 6,
  },
  badgePos: {
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  badgePosText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4CAF50",
  },
  badgeNeg: {
    backgroundColor: "#FFF0EC",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  badgeNegText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#E8927C",
  },
  influenceBarBg: {
    height: 6,
    backgroundColor: "#F0E8E5",
    borderRadius: 3,
  },
  influenceBarFill: {
    height: 6,
    backgroundColor: "#E8927C",
    borderRadius: 3,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 60,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: "300",
    color: "#E8927C",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    color: "#888",
    textAlign: "center",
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

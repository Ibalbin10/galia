import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { supabase } from "../../lib/supabase";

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

    if (partner) setPartnerId(partner.id);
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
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
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Weekly Pulse</Text>
            <View style={styles.chartRow}>
              {weekRatings.map((day, i) => (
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
                  <Text style={styles.dayLabel}>{DAY_LABELS[i]}</Text>
                </View>
              ))}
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
              <Text style={styles.statLabel}>Avg Rating</Text>
            </View>
          </View>

          {topEmotions.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Top Emotions</Text>
              {topEmotions.map((em) => (
                <View key={em.name} style={styles.listRow}>
                  <Text style={styles.listEmoji}>{em.emoji}</Text>
                  <Text style={styles.listName}>{em.name}</Text>
                  <Text style={styles.listCount}>{em.count}x</Text>
                </View>
              ))}
            </View>
          )}

          {topInfluences.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Top Influences</Text>
              {topInfluences.map((inf) => {
                const maxCount = topInfluences[0].count;
                const pct = Math.round((inf.count / maxCount) * 100);
                return (
                  <View key={inf.name} style={styles.influenceRow}>
                    <View style={styles.influenceHeader}>
                      <Text style={styles.listName}>{inf.name}</Text>
                      <View style={styles.influenceBadges}>
                        {inf.positiveCount > 0 && (
                          <Text style={styles.badgePos}>
                            +{inf.positiveCount}
                          </Text>
                        )}
                        {inf.negativeCount > 0 && (
                          <Text style={styles.badgeNeg}>
                            -{inf.negativeCount}
                          </Text>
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
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    backgroundColor: "#FFF5F3",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#333",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: "#999",
    marginBottom: 20,
  },
  toggleRow: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 4,
    marginBottom: 24,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 10,
  },
  toggleBtnActive: {
    backgroundColor: "#E8927C",
  },
  toggleText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#999",
  },
  toggleTextActive: {
    color: "#fff",
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  chartRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 140,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    paddingBottom: 8,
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
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 4,
    minHeight: 20,
  },
  barLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#fff",
  },
  barEmpty: {
    width: 28,
    height: 4,
    backgroundColor: "#E0D8D5",
    borderRadius: 2,
  },
  dayLabel: {
    fontSize: 11,
    color: "#999",
    marginTop: 6,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  statValue: {
    fontSize: 28,
    fontWeight: "700",
    color: "#E8927C",
  },
  statLabel: {
    fontSize: 13,
    color: "#999",
    marginTop: 4,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  listEmoji: {
    fontSize: 22,
    marginRight: 12,
  },
  listName: {
    flex: 1,
    fontSize: 15,
    color: "#333",
  },
  listCount: {
    fontSize: 14,
    fontWeight: "600",
    color: "#E8927C",
  },
  influenceRow: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  influenceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  influenceBadges: {
    flexDirection: "row",
    gap: 6,
  },
  badgePos: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4CAF50",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: "hidden",
  },
  badgeNeg: {
    fontSize: 12,
    fontWeight: "600",
    color: "#E8927C",
    backgroundColor: "#FFF0EC",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: "hidden",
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
    fontSize: 22,
    fontWeight: "700",
    color: "#333",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    lineHeight: 22,
  },
});

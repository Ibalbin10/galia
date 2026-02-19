"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase";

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

const DAY_LABELS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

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
  if (rating >= 4) return "bg-accent-green";
  if (rating >= 3) return "bg-primary";
  return "bg-red-400";
}

export default function InsightsPage() {
  const supabase = createSupabaseBrowserClient();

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
    else if (viewMode === "partner" && partnerId)
      targetUserIds.push(partnerId);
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
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (noPair) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="w-24 h-24 rounded-full bg-card flex items-center justify-center mb-5">
          <span className="text-5xl">💑</span>
        </div>
        <h2 className="font-serif text-2xl text-primary font-light mb-2">
          Conecta primero
        </h2>
        <p className="text-muted text-center mb-7">
          Conecta con tu pareja para ver insights compartidos.
        </p>
        <Link
          href="/app/pair"
          className="bg-primary text-white px-8 py-3 rounded-xl font-semibold hover:bg-primary-dark transition-colors"
        >
          Invitar a mi pareja
        </Link>
      </div>
    );
  }

  const todayStr = new Date().toISOString().split("T")[0];

  return (
    <div>
      <h1 className="font-serif text-3xl text-primary font-light text-center mb-1">
        Insights
      </h1>
      <p className="text-muted text-center mb-6">Esta semana</p>

      {/* Toggle */}
      <div className="flex bg-card rounded-full p-1 mb-7">
        {(["me", "partner", "us"] as ViewMode[]).map((mode) => (
          <button
            key={mode}
            onClick={() => setViewMode(mode)}
            className={`flex-1 py-2.5 rounded-full text-sm font-semibold transition-all ${
              viewMode === mode
                ? "bg-button text-white shadow-sm"
                : "text-light hover:text-text"
            }`}
          >
            {mode === "me" ? "Yo" : mode === "partner" ? "Pareja" : "Juntos"}
          </button>
        ))}
      </div>

      {!hasData ? (
        <div className="text-center pt-16">
          <span className="text-6xl block mb-4">📊</span>
          <h2 className="font-serif text-2xl text-primary font-light mb-2">
            Aún no hay pulses
          </h2>
          <p className="text-muted">
            Completa tu pulse diario para ver insights aquí.
          </p>
        </div>
      ) : (
        <>
          {/* Weekly chart */}
          <div className="bg-card rounded-2xl p-5 mb-4">
            <p className="text-xs font-semibold text-light uppercase tracking-wider mb-4">
              Pulse semanal
            </p>
            <div className="flex justify-between items-end h-28">
              {weekRatings.map((day, i) => {
                const isToday = day.day === todayStr;
                return (
                  <div key={day.day} className="flex-1 flex flex-col items-center">
                    <div className="flex-1 w-7 flex flex-col justify-end items-center">
                      {day.rating !== null ? (
                        <div
                          className={`w-7 rounded-lg flex items-end justify-center pb-1 min-h-6 ${ratingColor(day.rating)}`}
                          style={{ height: `${(day.rating / 5) * 100}%` }}
                        >
                          <span className="text-[11px] font-bold text-white">
                            {day.rating}
                          </span>
                        </div>
                      ) : (
                        <div className="w-7 h-1 bg-warm rounded" />
                      )}
                    </div>
                    <span
                      className={`text-[11px] mt-2 ${
                        isToday
                          ? "text-primary font-bold"
                          : "text-light"
                      }`}
                    >
                      {DAY_LABELS[i]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-card rounded-2xl p-5 text-center">
              <p className="text-3xl font-light text-primary">{pulseCount}</p>
              <p className="text-xs text-light mt-1">Pulses realizados</p>
            </div>
            <div className="bg-card rounded-2xl p-5 text-center">
              <p className="text-3xl font-light text-primary">
                {avgRating !== null ? avgRating : "-"}
              </p>
              <p className="text-xs text-light mt-1">Media</p>
            </div>
          </div>

          {/* Top Emotions */}
          {topEmotions.length > 0 && (
            <div className="bg-card rounded-2xl p-5 mb-4">
              <p className="text-xs font-semibold text-light uppercase tracking-wider mb-4">
                Emociones principales
              </p>
              <div className="flex gap-5 overflow-x-auto py-1">
                {topEmotions.map((em) => (
                  <div key={em.name} className="flex flex-col items-center shrink-0">
                    <div className="w-13 h-13 rounded-full bg-bg flex items-center justify-center mb-1.5">
                      <span className="text-2xl">{em.emoji}</span>
                    </div>
                    <span className="text-xs text-muted">{em.name}</span>
                    <span className="text-xs font-semibold text-primary">
                      {em.count}x
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Influences */}
          {topInfluences.length > 0 && (
            <div className="bg-card rounded-2xl p-5 mb-4">
              <p className="text-xs font-semibold text-light uppercase tracking-wider mb-4">
                Influencias principales
              </p>
              <div className="space-y-3.5">
                {topInfluences.map((inf) => {
                  const maxCount = topInfluences[0].count;
                  const pct = Math.round((inf.count / maxCount) * 100);
                  return (
                    <div key={inf.name}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-text">{inf.name}</span>
                        <div className="flex gap-1.5">
                          {inf.positiveCount > 0 && (
                            <span className="text-xs font-semibold text-accent-green bg-accent-green/10 px-2 py-0.5 rounded-full">
                              ↑ {inf.positiveCount}
                            </span>
                          )}
                          {inf.negativeCount > 0 && (
                            <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                              ↓ {inf.negativeCount}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="h-1.5 bg-warm rounded-full">
                        <div
                          className="h-1.5 bg-primary rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

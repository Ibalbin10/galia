import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  TextInput,
  Alert,
} from "react-native";
import { supabase } from "../../lib/supabase";

type Step = "rating" | "emotions" | "influences" | "text" | "done";

const STEPS: Step[] = ["rating", "emotions", "influences", "text"];

interface Emotion {
  id: string;
  name: string;
  emoji: string;
}

interface Influence {
  id: string;
  name: string;
  category: string;
}

export default function PulseScreen() {
  const [step, setStep] = useState<Step>("rating");
  const [rating, setRating] = useState<number | null>(null);
  const [emotions, setEmotions] = useState<Emotion[]>([]);
  const [influences, setInfluences] = useState<Influence[]>([]);
  const [selectedEmotions, setSelectedEmotions] = useState<string[]>([]);
  const [selectedInfluences, setSelectedInfluences] = useState<
    { id: string; positive: boolean }[]
  >([]);
  const [freeText, setFreeText] = useState("");
  const [loading, setLoading] = useState(false);
  const [todayDone, setTodayDone] = useState(false);

  useEffect(() => {
    loadCatalogs();
    checkTodayPulse();
  }, []);

  async function loadCatalogs() {
    const [emotionsRes, influencesRes] = await Promise.all([
      supabase.from("emotion_catalog").select("*").order("sort_order"),
      supabase.from("influence_catalog").select("*").order("sort_order"),
    ]);
    if (emotionsRes.data) setEmotions(emotionsRes.data);
    if (influencesRes.data) setInfluences(influencesRes.data);
  }

  async function checkTodayPulse() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const today = new Date().toISOString().split("T")[0];
    const { data } = await supabase
      .from("pulse_entries")
      .select("id")
      .eq("user_id", user.id)
      .gte("created_at", `${today}T00:00:00`)
      .lte("created_at", `${today}T23:59:59`)
      .limit(1);

    if (data && data.length > 0) {
      setTodayDone(true);
      setStep("done");
    }
  }

  function toggleEmotion(id: string) {
    setSelectedEmotions((prev) =>
      prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]
    );
  }

  function toggleInfluence(id: string, positive: boolean) {
    setSelectedInfluences((prev) => {
      const existing = prev.find((i) => i.id === id);
      if (existing) {
        if (existing.positive === positive) {
          return prev.filter((i) => i.id !== id);
        }
        return prev.map((i) => (i.id === id ? { ...i, positive } : i));
      }
      return [...prev, { id, positive }];
    });
  }

  function handleBack() {
    const idx = STEPS.indexOf(step);
    if (idx > 0) setStep(STEPS[idx - 1]);
  }

  function handleNext() {
    const idx = STEPS.indexOf(step);
    if (idx < STEPS.length - 1) setStep(STEPS[idx + 1]);
  }

  async function submitPulse() {
    if (!rating) return;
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
      Alert.alert("Error", "You need to be paired first");
      setLoading(false);
      return;
    }

    const { data: pulse, error } = await supabase
      .from("pulse_entries")
      .insert({
        user_id: user.id,
        relationship_id: profile.relationship_id,
        rating,
        free_text: freeText.trim() || null,
      })
      .select("id")
      .single();

    if (error) {
      Alert.alert("Error", error.message);
      setLoading(false);
      return;
    }

    if (selectedEmotions.length > 0) {
      const { error: emotionsError } = await supabase
        .from("pulse_emotions")
        .insert(
          selectedEmotions.map((eid) => ({
            pulse_id: pulse.id,
            emotion_id: eid,
          }))
        );
      if (emotionsError) {
        Alert.alert("Error", emotionsError.message);
      }
    }

    if (selectedInfluences.length > 0) {
      const { error: influencesError } = await supabase
        .from("pulse_influences")
        .insert(
          selectedInfluences.map((inf) => ({
            pulse_id: pulse.id,
            influence_id: inf.id,
            is_positive: inf.positive,
          }))
        );
      if (influencesError) {
        Alert.alert("Error", influencesError.message);
      }
    }

    setLoading(false);
    setTodayDone(true);
    setStep("done");
  }

  const currentStepIdx = STEPS.indexOf(step);

  function renderDots() {
    return (
      <View style={styles.dotsRow}>
        {STEPS.map((s, i) => (
          <View
            key={s}
            style={[styles.dot, i <= currentStepIdx && styles.dotActive]}
          />
        ))}
      </View>
    );
  }

  function renderFooter(opts: {
    onNext: () => void;
    nextLabel?: string;
    nextDisabled?: boolean;
    showBack?: boolean;
  }) {
    return (
      <View style={styles.footer}>
        {opts.showBack ? (
          <Pressable style={styles.backBtn} onPress={handleBack}>
            <Text style={styles.backArrow}>&#8249;</Text>
          </Pressable>
        ) : (
          <View style={styles.backBtnSpacer} />
        )}
        <Pressable
          style={[styles.button, opts.nextDisabled && styles.buttonDisabled]}
          onPress={opts.onNext}
          disabled={opts.nextDisabled}
        >
          <Text style={styles.buttonText}>{opts.nextLabel ?? "Next"}</Text>
        </Pressable>
      </View>
    );
  }

  if (step === "done") {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.brand}>GALIA</Text>
        </View>
        <View style={styles.doneContent}>
          <Text style={styles.doneEmoji}>✨</Text>
          <Text style={styles.doneTitle}>Pulse recorded</Text>
          <Text style={styles.doneSubtitle}>
            Come back tomorrow for your next check-in
          </Text>
        </View>
      </View>
    );
  }

  if (step === "rating") {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.brand}>GALIA</Text>
        </View>
        {renderDots()}
        <View style={styles.content}>
          <Text style={styles.title}>Your Pulse</Text>
          <Text style={styles.subtitle}>
            How are you feeling about your relationship today?
          </Text>
          <View style={styles.ratingRow}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                style={[
                  styles.ratingCircle,
                  rating === n && styles.ratingCircleSelected,
                ]}
                onPress={() => setRating(n)}
              >
                <Text
                  style={[
                    styles.ratingNumber,
                    rating === n && styles.ratingNumberSelected,
                  ]}
                >
                  {n}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.ratingLabels}>
            <Text style={styles.ratingLabel}>Not great</Text>
            <Text style={styles.ratingLabel}>Amazing</Text>
          </View>
        </View>
        {renderFooter({ onNext: handleNext, nextDisabled: !rating })}
      </View>
    );
  }

  if (step === "emotions") {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.brand}>GALIA</Text>
        </View>
        {renderDots()}
        <ScrollView
          style={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>Feelings</Text>
          <Text style={styles.subtitle}>
            Pick emojis that illustrate how you feel
          </Text>
          <View style={styles.emotionGrid}>
            {emotions.map((em) => {
              const isSelected = selectedEmotions.includes(em.id);
              return (
                <Pressable
                  key={em.id}
                  style={[
                    styles.emotionCell,
                    isSelected && styles.emotionCellSelected,
                  ]}
                  onPress={() => toggleEmotion(em.id)}
                >
                  <View
                    style={[
                      styles.emotionCircle,
                      isSelected && styles.emotionCircleSelected,
                    ]}
                  >
                    <Text style={styles.emotionEmoji}>{em.emoji}</Text>
                  </View>
                  <Text
                    style={[
                      styles.emotionName,
                      isSelected && styles.emotionNameSelected,
                    ]}
                  >
                    {em.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
        {renderFooter({ onNext: handleNext, showBack: true })}
      </View>
    );
  }

  if (step === "influences") {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.brand}>GALIA</Text>
        </View>
        {renderDots()}
        <ScrollView
          style={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>Influences</Text>
          <Text style={styles.subtitle}>
            What affected you positively or negatively today?
          </Text>
          {influences.map((inf) => {
            const selected = selectedInfluences.find((s) => s.id === inf.id);
            return (
              <View key={inf.id} style={styles.influenceRow}>
                <Pressable
                  style={[
                    styles.arrowBtn,
                    selected?.positive === false && styles.arrowBtnNeg,
                  ]}
                  onPress={() => toggleInfluence(inf.id, false)}
                >
                  <Text
                    style={[
                      styles.arrowText,
                      selected?.positive === false && styles.arrowTextActive,
                    ]}
                  >
                    ↓
                  </Text>
                </Pressable>
                <Text style={styles.influenceName}>{inf.name}</Text>
                <Pressable
                  style={[
                    styles.arrowBtn,
                    selected?.positive === true && styles.arrowBtnPos,
                  ]}
                  onPress={() => toggleInfluence(inf.id, true)}
                >
                  <Text
                    style={[
                      styles.arrowText,
                      selected?.positive === true && styles.arrowTextActive,
                    ]}
                  >
                    ↑
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </ScrollView>
        {renderFooter({ onNext: handleNext, showBack: true })}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.brand}>GALIA</Text>
      </View>
      {renderDots()}
      <View style={styles.content}>
        <Text style={styles.title}>Anything else?</Text>
        <Text style={styles.subtitle}>
          Share anything on your mind (optional)
        </Text>
        <TextInput
          style={styles.textArea}
          placeholder="Write here..."
          placeholderTextColor="#C4B8B4"
          value={freeText}
          onChangeText={setFreeText}
          multiline
          numberOfLines={5}
          textAlignVertical="top"
        />
      </View>
      {renderFooter({
        onNext: submitPulse,
        nextLabel: loading ? "Saving..." : "Submit Pulse",
        nextDisabled: loading,
        showBack: true,
      })}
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
  header: {
    alignItems: "center",
    marginBottom: 16,
  },
  brand: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 3,
    color: "#E8927C",
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: 28,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#E0D8D5",
  },
  dotActive: {
    backgroundColor: "#E8927C",
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flex: 1,
    marginBottom: 8,
  },
  title: {
    fontSize: 34,
    fontWeight: "300",
    color: "#E8927C",
    marginBottom: 12,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    color: "#888",
    marginBottom: 28,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  ratingRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    marginTop: 24,
  },
  ratingCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#E0D8D5",
    alignItems: "center",
    justifyContent: "center",
  },
  ratingCircleSelected: {
    borderColor: "#E8927C",
    backgroundColor: "#FFF0EC",
  },
  ratingNumber: {
    fontSize: 22,
    fontWeight: "600",
    color: "#C4B8B4",
  },
  ratingNumberSelected: {
    color: "#E8927C",
  },
  ratingLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    marginTop: 14,
  },
  ratingLabel: {
    fontSize: 13,
    color: "#B0A8A4",
  },
  emotionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 16,
  },
  emotionCell: {
    alignItems: "center",
    width: 80,
  },
  emotionCellSelected: {},
  emotionCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#E0D8D5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  emotionCircleSelected: {
    borderColor: "#E8927C",
    backgroundColor: "#FFF0EC",
  },
  emotionEmoji: {
    fontSize: 30,
  },
  emotionName: {
    fontSize: 12,
    color: "#999",
    textAlign: "center",
  },
  emotionNameSelected: {
    color: "#E8927C",
    fontWeight: "600",
  },
  influenceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E0D8D5",
  },
  influenceName: {
    flex: 1,
    fontSize: 16,
    color: "#444",
    textAlign: "center",
  },
  arrowBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#E0D8D5",
    alignItems: "center",
    justifyContent: "center",
  },
  arrowBtnPos: {
    borderColor: "#4CAF50",
    backgroundColor: "#E8F5E9",
  },
  arrowBtnNeg: {
    borderColor: "#E8927C",
    backgroundColor: "#FFF0EC",
  },
  arrowText: {
    fontSize: 20,
    fontWeight: "600",
    color: "#C4B8B4",
  },
  arrowTextActive: {
    color: "#444",
  },
  textArea: {
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#E0D8D5",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    minHeight: 140,
    color: "#333",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 12,
  },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: "#D8D0CC",
    alignItems: "center",
    justifyContent: "center",
  },
  backBtnSpacer: {
    width: 48,
  },
  backArrow: {
    fontSize: 24,
    color: "#999",
    marginTop: -2,
  },
  button: {
    flex: 1,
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
  doneContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  doneEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  doneTitle: {
    fontSize: 34,
    fontWeight: "300",
    color: "#E8927C",
  },
  doneSubtitle: {
    fontSize: 15,
    color: "#888",
    marginTop: 12,
    textAlign: "center",
    lineHeight: 22,
  },
});

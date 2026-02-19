import { useEffect, useState, useCallback } from "react";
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

  if (step === "done") {
    return (
      <View style={styles.container}>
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
        <View style={styles.content}>
          <Text style={styles.step}>1 / 4</Text>
          <Text style={styles.title}>
            How are you feeling about your relationship?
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
        <Pressable
          style={[styles.button, !rating && styles.buttonDisabled]}
          onPress={() => setStep("emotions")}
          disabled={!rating}
        >
          <Text style={styles.buttonText}>Next</Text>
        </Pressable>
      </View>
    );
  }

  if (step === "emotions") {
    return (
      <View style={styles.container}>
        <ScrollView style={styles.scrollContent}>
          <Text style={styles.step}>2 / 4</Text>
          <Text style={styles.title}>Feelings</Text>
          <Text style={styles.subtitle}>
            Pick emojis that illustrate how you feel
          </Text>
          <View style={styles.emotionGrid}>
            {emotions.map((em) => (
              <Pressable
                key={em.id}
                style={[
                  styles.emotionChip,
                  selectedEmotions.includes(em.id) &&
                    styles.emotionChipSelected,
                ]}
                onPress={() => toggleEmotion(em.id)}
              >
                <Text style={styles.emotionEmoji}>{em.emoji}</Text>
                <Text style={styles.emotionName}>{em.name}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
        <Pressable style={styles.button} onPress={() => setStep("influences")}>
          <Text style={styles.buttonText}>Next</Text>
        </Pressable>
      </View>
    );
  }

  if (step === "influences") {
    return (
      <View style={styles.container}>
        <ScrollView style={styles.scrollContent}>
          <Text style={styles.step}>3 / 4</Text>
          <Text style={styles.title}>Influences</Text>
          <Text style={styles.subtitle}>
            What affected you in a positive or negative way today?
          </Text>
          {influences.map((inf) => {
            const selected = selectedInfluences.find((s) => s.id === inf.id);
            return (
              <View key={inf.id} style={styles.influenceRow}>
                <Text style={styles.influenceName}>{inf.name}</Text>
                <View style={styles.influenceButtons}>
                  <Pressable
                    style={[
                      styles.influenceBtn,
                      selected?.positive === false && styles.influenceBtnNeg,
                    ]}
                    onPress={() => toggleInfluence(inf.id, false)}
                  >
                    <Text style={styles.influenceBtnText}>-</Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.influenceBtn,
                      selected?.positive === true && styles.influenceBtnPos,
                    ]}
                    onPress={() => toggleInfluence(inf.id, true)}
                  >
                    <Text style={styles.influenceBtnText}>+</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </ScrollView>
        <Pressable style={styles.button} onPress={() => setStep("text")}>
          <Text style={styles.buttonText}>Next</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.step}>4 / 4</Text>
        <Text style={styles.title}>Anything else?</Text>
        <Text style={styles.subtitle}>
          Share anything on your mind (optional)
        </Text>
        <TextInput
          style={styles.textArea}
          placeholder="Write here..."
          value={freeText}
          onChangeText={setFreeText}
          multiline
          numberOfLines={5}
          textAlignVertical="top"
        />
      </View>
      <Pressable
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={submitPulse}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? "Saving..." : "Submit Pulse"}
        </Text>
      </Pressable>
    </View>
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
  content: {},
  scrollContent: {
    flex: 1,
    marginBottom: 16,
  },
  step: {
    fontSize: 14,
    color: "#999",
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: "#333",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: "#666",
    marginBottom: 24,
    lineHeight: 21,
  },
  ratingRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    marginTop: 40,
  },
  ratingCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#fff",
    borderWidth: 2,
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
    fontWeight: "700",
    color: "#999",
  },
  ratingNumberSelected: {
    color: "#E8927C",
  },
  ratingLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    marginTop: 12,
  },
  ratingLabel: {
    fontSize: 13,
    color: "#aaa",
  },
  emotionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  emotionChip: {
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#E0D8D5",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: "center",
    width: "30%",
  },
  emotionChipSelected: {
    borderColor: "#E8927C",
    backgroundColor: "#FFF0EC",
  },
  emotionEmoji: {
    fontSize: 28,
    marginBottom: 4,
  },
  emotionName: {
    fontSize: 12,
    color: "#666",
  },
  influenceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F0E8E5",
  },
  influenceName: {
    fontSize: 16,
    color: "#333",
  },
  influenceButtons: {
    flexDirection: "row",
    gap: 8,
  },
  influenceBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#E0D8D5",
    alignItems: "center",
    justifyContent: "center",
  },
  influenceBtnPos: {
    borderColor: "#4CAF50",
    backgroundColor: "#E8F5E9",
  },
  influenceBtnNeg: {
    borderColor: "#E8927C",
    backgroundColor: "#FFF0EC",
  },
  influenceBtnText: {
    fontSize: 20,
    fontWeight: "600",
    color: "#666",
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
    fontSize: 28,
    fontWeight: "700",
    color: "#333",
  },
  doneSubtitle: {
    fontSize: 16,
    color: "#666",
    marginTop: 8,
    textAlign: "center",
  },
});

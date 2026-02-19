import { useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { router } from "expo-router";
import { supabase } from "../../lib/supabase";

const OPTIONS = [
  { label: "1 min / día", value: "1min" },
  { label: "5-10 min / día", value: "5-10min" },
  { label: "10-30 min / día", value: "10-30min" },
  { label: "30 min / día", value: "30min" },
  { label: "+1 hora / día", value: "1hour+" },
];

export default function CommitmentScreen() {
  const [selected, setSelected] = useState<string | null>(null);

  async function handleNext() {
    if (!selected) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from("profiles")
      .update({ onboarding_data: { commitment: selected } })
      .eq("id", user.id);

    if (error) {
      Alert.alert("Error", error.message);
      return;
    }

    router.push("/(onboarding)/motivation");
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.step}>1 / 4</Text>
        <Text style={styles.title}>Commitment</Text>
        <Text style={styles.subtitle}>
          How much time will you spend on your relationship?
        </Text>

        <View style={styles.options}>
          {OPTIONS.map((opt) => (
            <Pressable
              key={opt.value}
              style={[
                styles.option,
                selected === opt.value && styles.optionSelected,
              ]}
              onPress={() => setSelected(opt.value)}
            >
              <Text
                style={[
                  styles.optionText,
                  selected === opt.value && styles.optionTextSelected,
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.footnote}>
          You can always change your goals later
        </Text>
      </View>

      <Pressable
        style={[styles.button, !selected && styles.buttonDisabled]}
        onPress={handleNext}
        disabled={!selected}
      >
        <Text style={styles.buttonText}>Next</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF5F3",
    paddingHorizontal: 24,
    paddingTop: 80,
    paddingBottom: 40,
    justifyContent: "space-between",
  },
  content: {},
  step: {
    fontSize: 14,
    color: "#999",
    marginBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: "#E8927C",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 32,
    lineHeight: 22,
  },
  options: {
    gap: 12,
  },
  option: {
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#E0D8D5",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  optionSelected: {
    borderColor: "#E8927C",
    backgroundColor: "#FFF0EC",
  },
  optionText: {
    fontSize: 16,
    color: "#333",
  },
  optionTextSelected: {
    color: "#E8927C",
    fontWeight: "600",
  },
  footnote: {
    fontSize: 13,
    color: "#aaa",
    textAlign: "center",
    marginTop: 20,
  },
  button: {
    backgroundColor: "#E8927C",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
});

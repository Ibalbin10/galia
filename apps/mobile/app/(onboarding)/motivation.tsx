import { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";

const OPTIONS = [
  { label: "Improve communication", value: "communication" },
  { label: "Have more fun together", value: "fun" },
  { label: "Connect more deeply", value: "connection" },
  { label: "Better navigate monthly life", value: "navigate" },
  { label: "My partner wants us to do it", value: "partner" },
];

export default function MotivationScreen() {
  const [selected, setSelected] = useState<string | null>(null);

  function handleNext() {
    if (!selected) return;
    router.push("/(onboarding)/reminder");
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.step}>2 / 4</Text>
        <Text style={styles.title}>Motivation</Text>
        <Text style={styles.subtitle}>
          What makes you want to give it a try? Pick the option that is most
          important to your relationship.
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

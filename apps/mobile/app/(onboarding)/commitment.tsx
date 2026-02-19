import { useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { router } from "expo-router";
import { supabase } from "../../lib/supabase";

const OPTIONS = [
  { label: "< 3 min / day", value: "1min" },
  { label: "3-10 min / day", value: "5-10min" },
  { label: "10-30 min / day", value: "10-30min" },
  { label: "30-60 min / day", value: "30min" },
  { label: "> 1 hour / day", value: "1hour+" },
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

  function handleSkip() {
    router.push("/(onboarding)/motivation");
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerSpacer} />
        <Text style={styles.brand}>GALIA</Text>
        <Pressable onPress={handleSkip} style={styles.skipBtn}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Commitment</Text>
        <Text style={styles.subtitle}>
          How much time will you spend on your relationship? This includes using
          the app, having conversations with your partner, and spending quality
          time together.
        </Text>

        <View style={styles.options}>
          {OPTIONS.map((opt, i) => (
            <Pressable
              key={opt.value}
              style={[
                styles.option,
                selected === opt.value && styles.optionSelected,
                i < OPTIONS.length - 1 && styles.optionBorder,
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
              {selected === opt.value && (
                <View style={styles.radioOuter}>
                  <View style={styles.radioInner} />
                </View>
              )}
            </Pressable>
          ))}
        </View>

        <Text style={styles.footnote}>
          YOU CAN ALWAYS CHANGE YOUR GOALS LATER
        </Text>
      </View>

      <View style={styles.footer}>
        <Pressable
          style={[styles.button, !selected && styles.buttonDisabled]}
          onPress={handleNext}
          disabled={!selected}
        >
          <Text style={styles.buttonText}>Next</Text>
        </Pressable>
      </View>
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  headerSpacer: {
    width: 40,
  },
  brand: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 3,
    color: "#E8927C",
  },
  skipBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  skipText: {
    fontSize: 14,
    color: "#999",
    fontWeight: "500",
  },
  content: {
    flex: 1,
    alignItems: "center",
  },
  title: {
    fontSize: 34,
    fontWeight: "300",
    color: "#E8927C",
    marginBottom: 16,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    color: "#888",
    marginBottom: 32,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  options: {
    width: "100%",
  },
  option: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 18,
    paddingHorizontal: 4,
  },
  optionBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#D8D0CC",
  },
  optionSelected: {
    backgroundColor: "transparent",
  },
  optionText: {
    fontSize: 16,
    color: "#444",
  },
  optionTextSelected: {
    color: "#E8927C",
    fontWeight: "600",
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#E8927C",
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#E8927C",
  },
  footnote: {
    fontSize: 11,
    color: "#bbb",
    textAlign: "center",
    marginTop: 24,
    letterSpacing: 1.5,
  },
  footer: {
    paddingTop: 12,
  },
  button: {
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
});

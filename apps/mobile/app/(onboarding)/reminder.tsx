import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Switch,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { supabase } from "../../lib/supabase";

const TIMES = [
  "08:00",
  "09:00",
  "12:00",
  "18:00",
  "20:00",
  "21:00",
  "22:00",
];

export default function ReminderScreen() {
  const [enabled, setEnabled] = useState(true);
  const [selectedTime, setSelectedTime] = useState("21:00");

  async function handleNext() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from("profiles")
      .update({ pulse_reminder_time: enabled ? selectedTime : null })
      .eq("id", user.id);

    if (error) {
      Alert.alert("Error", error.message);
      return;
    }

    router.push("/(onboarding)/profile-setup");
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.step}>3 / 4</Text>
        <Text style={styles.title}>When is a good time to journal?</Text>
        <Text style={styles.subtitle}>
          We recommend checking in with yourself and your partner daily.
        </Text>

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Reminder</Text>
          <Switch
            value={enabled}
            onValueChange={setEnabled}
            trackColor={{ true: "#E8927C" }}
          />
        </View>

        {enabled && (
          <View style={styles.times}>
            {TIMES.map((time) => (
              <Pressable
                key={time}
                style={[
                  styles.timeChip,
                  selectedTime === time && styles.timeChipSelected,
                ]}
                onPress={() => setSelectedTime(time)}
              >
                <Text
                  style={[
                    styles.timeText,
                    selectedTime === time && styles.timeTextSelected,
                  ]}
                >
                  {time}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      <Pressable style={styles.button} onPress={handleNext}>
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
    fontSize: 28,
    fontWeight: "700",
    color: "#333",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 32,
    lineHeight: 22,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  toggleLabel: {
    fontSize: 17,
    fontWeight: "600",
    color: "#333",
  },
  times: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  timeChip: {
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#E0D8D5",
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  timeChipSelected: {
    borderColor: "#E8927C",
    backgroundColor: "#FFF0EC",
  },
  timeText: {
    fontSize: 15,
    color: "#333",
  },
  timeTextSelected: {
    color: "#E8927C",
    fontWeight: "600",
  },
  button: {
    backgroundColor: "#E8927C",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
});

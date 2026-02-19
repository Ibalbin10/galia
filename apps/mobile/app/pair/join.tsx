import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { supabase } from "../../lib/supabase";

export default function JoinPairStandaloneScreen() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleJoin() {
    if (code.trim().length < 6) {
      Alert.alert("Error", "The code must be 6 characters");
      return;
    }

    setLoading(true);
    const { error } = await supabase.rpc("join_relationship", {
      p_invite_code: code.trim().toUpperCase(),
    });
    setLoading(false);

    if (error) {
      Alert.alert("Error", error.message);
      return;
    }

    Alert.alert("Paired!", "You are now connected with your partner.", [
      { text: "OK", onPress: () => router.replace("/(tabs)") },
    ]);
  }

  function handleCreateInstead() {
    router.replace("/pair/create");
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.backBtn} onPress={() => router.back()}>
        <Text style={styles.backText}>← Back</Text>
      </Pressable>

      <View style={styles.content}>
        <Text style={styles.title}>Join your partner</Text>
        <Text style={styles.subtitle}>
          Enter the 6-character code your partner shared with you.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="ABC123"
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase())}
          maxLength={6}
          autoCapitalize="characters"
          autoFocus
          textAlign="center"
        />
      </View>

      <View style={styles.bottom}>
        <Pressable
          style={[styles.button, code.length < 6 && styles.buttonDisabled]}
          onPress={handleJoin}
          disabled={code.length < 6 || loading}
        >
          <Text style={styles.buttonText}>
            {loading ? "Joining..." : "Join"}
          </Text>
        </Pressable>

        <Pressable onPress={handleCreateInstead}>
          <Text style={styles.link}>I want to create a code instead</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF5F3",
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 40,
    justifyContent: "space-between",
  },
  backBtn: {
    alignSelf: "flex-start",
    marginBottom: 24,
  },
  backText: {
    fontSize: 16,
    color: "#E8927C",
    fontWeight: "500",
  },
  content: {
    alignItems: "center",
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
    marginBottom: 40,
    textAlign: "center",
    lineHeight: 22,
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "#E8927C",
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 32,
    fontSize: 32,
    fontWeight: "800",
    color: "#E8927C",
    letterSpacing: 6,
    width: "100%",
  },
  bottom: {
    gap: 16,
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
  link: {
    color: "#999",
    fontSize: 15,
    textAlign: "center",
  },
});

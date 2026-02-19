import { useState, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Share,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { supabase } from "../../lib/supabase";

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export default function CreatePairStandaloneScreen() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    createRelationship();
  }, []);

  async function createRelationship() {
    setLoading(true);
    const inviteCode = generateCode();

    const { error } = await supabase.rpc("create_relationship", {
      p_invite_code: inviteCode,
    });

    if (error) {
      Alert.alert("Error", error.message);
      setLoading(false);
      return;
    }

    setCode(inviteCode);
    setLoading(false);
  }

  async function handleShare() {
    try {
      await Share.share({
        message: `Join me on Galia! Use this code to pair: ${code}`,
      });
    } catch (_) {}
  }

  function handleDone() {
    router.replace("/(tabs)");
  }

  function handleJoinInstead() {
    router.replace("/pair/join");
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.backBtn} onPress={() => router.back()}>
        <Text style={styles.backText}>← Back</Text>
      </Pressable>

      <View style={styles.content}>
        <Text style={styles.title}>Invite your partner</Text>
        <Text style={styles.subtitle}>
          Share this code with your partner so they can join you on Galia.
        </Text>

        <View style={styles.codeBox}>
          <Text style={styles.code}>{loading ? "..." : code}</Text>
        </View>

        <Pressable style={styles.shareButton} onPress={handleShare}>
          <Text style={styles.shareButtonText}>Share code</Text>
        </Pressable>
      </View>

      <View style={styles.bottom}>
        <Pressable style={styles.button} onPress={handleDone}>
          <Text style={styles.buttonText}>Done</Text>
        </Pressable>

        <Pressable onPress={handleJoinInstead}>
          <Text style={styles.link}>I have a code from my partner</Text>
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
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 40,
    textAlign: "center",
    lineHeight: 22,
  },
  codeBox: {
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "#E8927C",
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 40,
    marginBottom: 20,
  },
  code: {
    fontSize: 36,
    fontWeight: "800",
    color: "#E8927C",
    letterSpacing: 6,
  },
  shareButton: {
    backgroundColor: "#E8927C",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  shareButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  bottom: {
    gap: 16,
  },
  button: {
    borderWidth: 1.5,
    borderColor: "#E8927C",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "#E8927C",
    fontSize: 17,
    fontWeight: "600",
  },
  link: {
    color: "#999",
    fontSize: 15,
    textAlign: "center",
  },
});

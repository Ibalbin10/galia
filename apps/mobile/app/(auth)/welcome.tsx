import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";

export default function WelcomeScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.title}>Galia</Text>
        <Text style={styles.subtitle}>
          Tu coach digital de pareja
        </Text>
      </View>

      <View style={styles.buttons}>
        <Pressable
          style={styles.primaryButton}
          onPress={() => router.push("/(auth)/signup")}
        >
          <Text style={styles.primaryButtonText}>Empezar</Text>
        </Pressable>

        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.push("/(auth)/login")}
        >
          <Text style={styles.secondaryButtonText}>Ya tengo cuenta</Text>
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
    justifyContent: "space-between",
    paddingTop: 120,
    paddingBottom: 60,
  },
  hero: {
    alignItems: "center",
  },
  title: {
    fontSize: 48,
    fontWeight: "700",
    color: "#E8927C",
  },
  subtitle: {
    fontSize: 18,
    color: "#666",
    marginTop: 12,
    textAlign: "center",
  },
  buttons: {
    gap: 12,
  },
  primaryButton: {
    backgroundColor: "#E8927C",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
  secondaryButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E8927C",
  },
  secondaryButtonText: {
    color: "#E8927C",
    fontSize: 17,
    fontWeight: "600",
  },
});

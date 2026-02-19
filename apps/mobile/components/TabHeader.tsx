import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { supabase } from "../lib/supabase";

export function TabHeader() {
  const [noPair, setNoPair] = useState(false);

  useEffect(() => {
    checkPair();
  }, []);

  async function checkPair() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase
      .from("profiles")
      .select("relationship_id")
      .eq("id", user.id)
      .single();

    if (!profile?.relationship_id) {
      setNoPair(true);
      return;
    }

    const { data: rel } = await supabase
      .from("relationships")
      .select("partner_1_id, partner_2_id")
      .eq("id", profile.relationship_id)
      .single();

    setNoPair(!rel?.partner_1_id || !rel?.partner_2_id);
  }

  return (
    <View style={styles.header}>
      <View style={styles.spacer} />
      <Text style={styles.brand}>GALIA</Text>
      {noPair ? (
        <Pressable
          style={styles.inviteBtn}
          onPress={() => router.push("/pair/create")}
        >
          <Text style={styles.inviteBtnText}>+ Invite</Text>
        </Pressable>
      ) : (
        <View style={styles.spacer} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  spacer: {
    width: 80,
  },
  brand: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 3,
    color: "#E8927C",
  },
  inviteBtn: {
    backgroundColor: "#E8927C",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  inviteBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
});

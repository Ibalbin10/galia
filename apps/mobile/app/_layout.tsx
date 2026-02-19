import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import "react-native-reanimated";

export { ErrorBoundary } from "expo-router";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
    ...FontAwesome.font,
  });
  const [session, setSession] = useState<Session | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setInitialized(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setOnboardingDone(null);
      return;
    }

    fetchOnboardingStatus();
  }, [session]);

  function fetchOnboardingStatus() {
    if (!session) return;
    supabase
      .from("profiles")
      .select("onboarding_completed")
      .eq("id", session.user.id)
      .single()
      .then(({ data, error }) => {
        if (error) {
          setOnboardingDone(false);
          return;
        }
        setOnboardingDone(data?.onboarding_completed ?? false);
      });
  }

  useEffect(() => {
    if (!initialized || !loaded) return;

    const inAuthGroup = segments[0] === "(auth)";
    const inOnboardingGroup = segments[0] === "(onboarding)";

    if (!session && !inAuthGroup) {
      router.replace("/(auth)/welcome");
    } else if (session && inAuthGroup) {
      if (onboardingDone === false) {
        router.replace("/(onboarding)/commitment");
      } else if (onboardingDone === true) {
        router.replace("/(tabs)");
      }
    } else if (session && !inOnboardingGroup && onboardingDone === false) {
      fetchOnboardingStatus();
    }
  }, [session, initialized, loaded, segments, onboardingDone]);

  useEffect(() => {
    if (loaded && initialized) {
      SplashScreen.hideAsync();
    }
  }, [loaded, initialized]);

  if (!loaded || !initialized) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(onboarding)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="pair/create" options={{ presentation: "modal" }} />
      <Stack.Screen name="pair/join" options={{ presentation: "modal" }} />
    </Stack>
  );
}

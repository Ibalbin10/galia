import { Stack } from "expo-router";

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="commitment" />
      <Stack.Screen name="motivation" />
      <Stack.Screen name="reminder" />
      <Stack.Screen name="profile-setup" />
      <Stack.Screen name="create-pair" />
      <Stack.Screen name="join-pair" />
    </Stack>
  );
}

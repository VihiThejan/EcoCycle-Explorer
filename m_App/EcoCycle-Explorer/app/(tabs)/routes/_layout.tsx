import { Stack } from "expo-router";

export default function RoutesLayout() {
  
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
        }
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="ResultScreen" />
      <Stack.Screen name="RouteDetailsScreen" />
    </Stack>
  );
}
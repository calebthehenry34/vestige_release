import { Stack } from 'expo-router';

export default function AppWebLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="admin-dashboard" />
      <Stack.Screen name="web-dashboard" />
    </Stack>
  );
}

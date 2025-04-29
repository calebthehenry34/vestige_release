import { Stack } from 'expo-router';

export default function StackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(main)" />
      {/* added create post stack here to enable modal presentation */}
      <Stack.Screen
        name="create-post/index"
        options={{
          presentation: 'modal',
        }}
      />
    </Stack>
  );
}

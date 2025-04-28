import { Slot, Stack } from 'expo-router';
import React from 'react';

// Basic fallback layout for the (app) group.
// Platform-specific layouts (_layout.web.tsx / _layout.native.tsx)
// will override this for their respective platforms.
export default function AppLayout() {
  // Using Slot renders the child route determined by the platform-specific layout
  return <Stack screenOptions={{ headerShown: false }} />;
  // Alternatively, a basic Stack could be used if Slot causes issues:
  // import { Stack } from 'expo-router';
  // return <Stack screenOptions={{ headerShown: false }} />;
}

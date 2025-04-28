import React from 'react';
import { Slot, Stack } from 'expo-router'; // Import useRouter
import { SettingsProvider } from '../../../../src/context/SettingsContext'; // Corrected path

export default function MainLayout() {
  // The Stack component will automatically render the child routes
  // defined by files in the app/(main)/ directory.
  return (
    <SettingsProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          animationDuration: 200,
        }}
      >
        <Stack.Screen name="chat-list" />
        <Stack.Screen name="post" />
        <Stack.Screen name="drafts" />
        <Stack.Screen name="createPost" />
        <Stack.Screen name="admin-dashboard" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="text-post-detail" />
        <Stack.Screen name="sixes-viewer" />
        <Stack.Screen name="short-form-video" />
        <Stack.Screen name="microblog-detail" />
        <Stack.Screen name="hashtag-results" />
        <Stack.Screen name="hashtag-search" />
        <Stack.Screen name="dispatches" />
        <Stack.Screen name="user-search" />
        <Stack.Screen name="saved-posts" />
        <Stack.Screen name="scheduled-posts" />
        <Stack.Screen name="subscrption-required" />
        <Stack.Screen name="(settings)" />
      </Stack>
    </SettingsProvider>
  );
}

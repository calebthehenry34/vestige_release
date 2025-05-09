import React from 'react';
import { Stack } from 'expo-router'; // Import useRouter
import { SettingsProvider } from '../../../../src/context/SettingsContext'; // Corrected path

export default function MainLayout() {
  // The Stack component will automatically render the child routes
  // defined by files in the app/(main)/ directory.
  return (
    <SettingsProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(settings)" />
        <Stack.Screen name="chat-list" />
        <Stack.Screen name="post" />
        <Stack.Screen name="drafts" />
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
        <Stack.Screen name="subscription-required" />
        <Stack.Screen name="sixes-creator" />
        <Stack.Screen name="text-post-creator" />
        <Stack.Screen name="short-form-video-creator" />
        <Stack.Screen name="share-video" />
        <Stack.Screen name="post-review" />
        <Stack.Screen name="photo-editor" />
        <Stack.Screen name="image-editor-options" />
        <Stack.Screen name="sixes-screen" />
        <Stack.Screen name="image-picker" />
        <Stack.Screen name="long-form-post-creator" />
        <Stack.Screen name="post-edit" />
        <Stack.Screen name="chat" />
      </Stack>
    </SettingsProvider>
  );
}

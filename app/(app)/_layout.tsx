import { Slot, Stack } from 'expo-router';
import React from 'react';

// Basic fallback layout for the (app) group.
// Platform-specific layouts (_layout.web.tsx / _layout.native.tsx)
// will override this for their respective platforms.
export default function AppLayout() {
  // Using Slot renders the child route determined by the platform-specific layout
  return (
    <Slot />
    // <Stack>
    //   <Stack.Screen name="index" />
    //   <Stack.Screen name="(main)" />
    //   <Stack.Screen name="(tabs)" />
    //   <Stack.Screen name="(settings)" />
    //   <Stack.Screen name="admin-dashboard" />
    //   <Stack.Screen name="createPost" />
    //   <Stack.Screen name="drafts" />
    //   <Stack.Screen name="imageEditorOptions" />
    //   <Stack.Screen name="PhotoEditor" />
    //   <Stack.Screen name="PostReview" />
    //   <Stack.Screen name="saved-posts" />
    //   <Stack.Screen name="scheduled-posts" />
    //   <Stack.Screen name="ShareVideoScreen" />
    //   <Stack.Screen name="ShortFormVideoCreator" />
    //   <Stack.Screen name="SixesCreator" />
    //   <Stack.Screen name="TextPostCreator" />
    //   <Stack.Screen name="web-dashboard" />
    // </Stack>
  );
  // Alternatively, a basic Stack could be used if Slot causes issues:
  // import { Stack } from 'expo-router';
  // return <Stack screenOptions={{ headerShown: false }} />;
}

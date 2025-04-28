import React from 'react';
import { Stack } from 'expo-router'; // Import useRouter
import { SettingsProvider } from '../../../../src/context/SettingsContext'; // Corrected path

export default function MainLayout() {
  // The Stack component will automatically render the child routes
  // defined by files in the app/(main)/ directory.
  return (
    <SettingsProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          gestureEnabled: true, // Enable swipe-back gestures globally for this stack
        }}
      >
        {/* 
          You can define specific screen options here if needed.
          For example, to set a title for the post screen:
          <Stack.Screen name="post" options={{ title: 'Post Detail', headerShown: true }} /> 
          
          Or for the microblog detail screen:
          <Stack.Screen name="microblog-detail" options={{ title: 'Microblog', headerShown: true }} /> 
          
          Add similar entries for other screens in app/(main)/ if you want 
          to customize their appearance or behavior in the stack navigator.
          By default, headerShown is false as set in screenOptions above.
        */}
        <Stack.Screen name="post" />
        <Stack.Screen name="microblog-detail" />

        <Stack.Screen name="chat-list" />
        <Stack.Screen name="hash-detail" />
        <Stack.Screen name="hash-search" />
        <Stack.Screen name="dispatches" />
        <Stack.Screen name="short-form-video" />
        <Stack.Screen name="sizes-viewer" />
        <Stack.Screen name="text-post-detail" />
        <Stack.Screen name="user-search" />
      </Stack>
    </SettingsProvider>
  );
}

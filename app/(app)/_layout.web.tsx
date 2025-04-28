import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useTheme } from '../../src/context/ThemeContext'; // Adjust path if needed
import { useSettingsSync } from '../../src/hooks/useSettingsSync'; // Import our settings sync hook

// This layout is specifically for the web platform
export default function AppWebLayout() {
  const { isDarkMode } = useTheme(); // Although not used here, keep for consistency if needed later

  // Initialize settings sync when user is in the main app flow
  // This ensures we're already authenticated
  const { checkForChanges } = useSettingsSync(true);

  // Check for settings changes when component mounts
  useEffect(() => {
    // Initial check is already handled by the hook (autoCheck = true)
    console.log('[AppWebLayout] Initialized settings sync service');
  }, []);

  // For web, use a Stack navigator with WebDashboard as the initial screen
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Apply default options here */}
      <Stack.Screen
        name="(web)" // This refers to the file web-dashboard.tsx
        // options={{ headerShown: false }} // Option moved to default
      />
      {/*
        This Stack navigator provides the context for web-dashboard.
        Navigating from web-dashboard to routes defined within app/(app)/settings/
        should now work correctly because settings/_layout.tsx defines its own Stack.
      */}
      {/* <Stack.Screen
        name="settings" // Refers to the settings directory/stack
        // options={{ headerShown: false }} // Option moved to default
      />
      <Stack.Screen
        name="admin-dashboard" // Refers to the admin-dashboard.tsx file
        options={{ title: 'Admin Dashboard', headerShown: true }} // Keep header shown for admin if needed
      /> */}
      {/* Add other potential top-level screens within (app) for web if needed */}
    </Stack>
  );
}

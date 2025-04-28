import React from 'react';
import { Stack } from 'expo-router';
import { useTheme } from '../../../../../src/context/ThemeContext'; // Adjust path if needed
import { SettingsProvider } from '../../../../../src/context/SettingsContext'; // Import SettingsProvider

export default function SettingsLayout() {
  const { isDarkMode } = useTheme();
  const isDark = isDarkMode;

  return (
    <SettingsProvider>
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: isDark ? '#1a1a1a' : '#ffffff',
          },
          headerTintColor: isDark ? '#ffffff' : '#000000',
          headerTitleStyle: {
            fontFamily: 'Roobert-Medium', // Assuming you have this font
          },
          headerShown: false, // Hide the header since screens implement their own headers
        }}
      >
        {/* Define screens within the stack to customize options */}
        <Stack.Screen name="account" />
        <Stack.Screen name="blocked" />
        <Stack.Screen name="change-password" />
        <Stack.Screen name="delete-account" />
        <Stack.Screen name="edit-profile" />
        <Stack.Screen name="followers" />
        <Stack.Screen name="notifications-and-email" />
        <Stack.Screen name="subscription" />
        <Stack.Screen name="update-email" />
        <Stack.Screen name="profile" />
        {/* Add other settings screens here if needed */}
      </Stack>
    </SettingsProvider>
  );
}

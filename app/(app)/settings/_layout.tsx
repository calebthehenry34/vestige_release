import React from 'react';
import { Stack } from 'expo-router';
import { useTheme } from '../../../src/context/ThemeContext'; // Adjust path if needed
import { SettingsProvider } from '../../../src/context/SettingsContext'; // Import SettingsProvider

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
      <Stack.Screen name="account" options={{ title: 'Account Settings' }} />
      <Stack.Screen name="blocked" options={{ title: 'Blocked Accounts' }} />
      <Stack.Screen name="change-password" options={{ title: 'Change Password' }} />
      <Stack.Screen name="delete-account" options={{ title: 'Delete Account' }} />
      <Stack.Screen name="edit-profile" options={{ title: 'Edit Profile' }} />
      <Stack.Screen name="followers" options={{ title: 'Manage Followers' }} />
      <Stack.Screen name="notifications-and-email" options={{ title: 'Notifications & Email' }} />
      <Stack.Screen name="subscription" options={{ title: 'Manage Subscription' }} />
      <Stack.Screen name="update-email" options={{ title: 'Update Email' }} />
      {/* Add other settings screens here if needed */}
      </Stack>
    </SettingsProvider>
  );
}

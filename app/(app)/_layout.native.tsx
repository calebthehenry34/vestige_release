import React, { useEffect } from 'react';
import { Drawer } from 'expo-router/drawer';
import { StatusBar, View, StyleSheet } from 'react-native';
import DrawerContent from '../../src/navigation/DrawerContent'; // Adjust path if needed
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useTheme } from '../../src/context/ThemeContext'; // Adjust path if needed
import { useSettingsSync } from '../../src/hooks/useSettingsSync'; // Import our settings sync hook
import { Stack } from 'expo-router';

// This layout is specifically for native platforms (iOS, Android)
export default function AppNativeLayout() {
  const { isDarkMode } = useTheme();

  // Initialize settings sync when user is in the main app flow
  // This ensures we're already authenticated
  const { checkForChanges } = useSettingsSync(true);

  // Check for settings changes when component mounts
  useEffect(() => {
    // Initial check is already handled by the hook (autoCheck = true)
    console.log('[AppNativeLayout] Initialized settings sync service');
  }, []);

  // Set status bar transparent for native layout based on theme

  useEffect(() => {
    StatusBar.setBarStyle(isDarkMode ? 'light-content' : 'dark-content', true);
    StatusBar.setBackgroundColor('transparent', true);
    StatusBar.setTranslucent(true);
  }, [isDarkMode]);

  return (
    <Drawer
      drawerContent={(props) => <DrawerContent {...props} />}
      screenOptions={{
        headerShown: false, // Hide header for all screens in the drawer by default
        drawerType: 'front',
        swipeEdgeWidth: 50,
        swipeEnabled: true,
        drawerStyle: {
          backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
          width: '80%', // Adjust width as needed
        },
        drawerPosition: 'right', // Match AppNavigator setting
      }}
    >
      <Drawer.Screen name="index" />
      <Drawer.Screen name="(main)/chat-list" />

      <Drawer.Screen name="(tabs)" />
      <Drawer.Screen name="(settings)" />
      <Drawer.Screen name="admin-dashboard" />
      <Drawer.Screen name="createPost" />
      <Drawer.Screen name="drafts" />
      <Drawer.Screen name="imageEditorOptions" />
      <Drawer.Screen name="PhotoEditor" />
      <Drawer.Screen name="PostReview" />
      <Drawer.Screen name="saved-posts" />
      <Drawer.Screen name="scheduled-posts" />
      <Drawer.Screen name="ShareVideoScreen" />
      <Drawer.Screen name="ShortFormVideoCreator" />
      <Drawer.Screen name="SixesCreator" />
      <Drawer.Screen name="TextPostCreator" />
      <Drawer.Screen name="web-dashboard" />

      {/* 
          Screens within the drawer are defined by files/folders in app/(app)/
          Expo Router automatically includes routes like (main) and (tabs) here.
          We might need to add specific Drawer.Screen entries if we want to 
          customize options for specific routes within the drawer context.
          For example, to ensure the (tabs) layout is the initial route:
          <Drawer.Screen name="(tabs)" options={{ title: 'Home' }} /> 
        */}
    </Drawer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // Extend to full screen height including status bar area
    paddingTop: 0,
  },
});

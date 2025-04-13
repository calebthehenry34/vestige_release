import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useTheme } from '../../src/context/ThemeContext';
import { StatusBar } from 'expo-status-bar';
import { StatusBar as RNStatusBar, Platform, StyleSheet, View } from 'react-native';

export default function OnboardingLayout() {
  const { isDarkMode } = useTheme();

  // Set status bar to transparent for native platforms
  useEffect(() => {
    if (Platform.OS !== 'web') {
      RNStatusBar.setBarStyle(isDarkMode ? 'light-content' : 'dark-content', true);
      RNStatusBar.setBackgroundColor('transparent', true);
      RNStatusBar.setTranslucent(true);
    }
  }, [isDarkMode]);

  return (
    <View style={[styles.container, { backgroundColor: isDarkMode ? '#121212' : '#FFFFFF' }]}>
      <StatusBar style={isDarkMode ? "light" : "dark"} translucent />
      <Stack 
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: isDarkMode ? '#121212' : '#FFFFFF'
          },
          animation: 'slide_from_right',
          fullScreenGestureEnabled: true
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  }
});

import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StatusBar as RNStatusBar, Platform, StyleSheet, View } from 'react-native';

export default function AuthLayout() {
  // Set status bar to transparent for native platforms
  useEffect(() => {
    if (Platform.OS !== 'web') {
      RNStatusBar.setBarStyle('light-content', true);
      RNStatusBar.setBackgroundColor('transparent', true);
      RNStatusBar.setTranslucent(true);
    }
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar style="light" translucent />
      <Stack 
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: '#000000'
          },
          animation: 'fade',
          fullScreenGestureEnabled: true,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  }
});

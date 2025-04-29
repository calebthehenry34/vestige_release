import React, { useEffect } from 'react';
import { View, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useTheme } from '../../../../src/context/ThemeContext';
import { usePostCreator } from '../../../../src/context/PostCreatorContext';

/**
 * This is the Expo Router route file for the ShareVideoScreen,
 * which handles sharing videos from external platforms like YouTube/Vimeo.
 */
export default function ShareVideoScreen() {
  const { isDarkMode } = useTheme();
  const router = useRouter();
  const { isMenuVisible } = usePostCreator();

  // When loaded directly, redirect if the menu isn't visible
  useEffect(() => {
    if (!isMenuVisible) {
      console.log(
        '[ShareVideoScreen] Menu not visible, redirecting to main app'
      );
      router.replace('/(app)/(stacks)/(tabs)');
    } else {
      console.log(
        '[ShareVideoScreen] Menu visible, showing share video screen'
      );
    }
  }, [isMenuVisible, router]);

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Share Video',
          headerShown: false,
        }}
      />
      <View
        style={[
          styles.container,
          { backgroundColor: isDarkMode ? '#000' : '#fff' },
        ]}
      >
        {/* This route is needed for the Expo Router navigation structure, 
            but the actual ShareVideo component is rendered through 
            the React Navigation stack as navigated to from the PostCreatorMenu */}
        <ActivityIndicator size="large" color="#ae52e4" />
        <Text style={[styles.text, { color: isDarkMode ? '#fff' : '#000' }]}>
          Loading video sharing...
        </Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    marginTop: 12,
    fontSize: 16,
  },
});

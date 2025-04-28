import React, { useEffect } from 'react';
import { View, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../../../src/context/ThemeContext';
import { usePostCreator } from '../../../../src/context/PostCreatorContext';

/**
 * This is the Expo Router route file for the SixesCreator screen.
 * It serves as a bridge between Expo Router and the React Navigation stack
 * for the 6-second video creation flow.
 */
export default function SixesCreatorScreen() {
  const { isDarkMode } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { isMenuVisible } = usePostCreator();

  const videoUri = params.videoUri as string;
  const isSix = params.isSix === 'true';
  const userId = params.userId as string;

  // When loaded directly with no URI, redirect to the post creator
  useEffect(() => {
    if (!videoUri && !isMenuVisible) {
      console.log(
        '[SixesCreatorScreen] No video URI provided, redirecting to post creator'
      );
      router.replace('/(app)/createPost');
    }
  }, [videoUri, router, isMenuVisible]);

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Create Sixes',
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
            but the actual SixesCreator component is rendered through 
            the React Navigation stack as navigated to from the PostCreatorMenu */}
        <ActivityIndicator size="large" color="#ae52e4" />
        <Text style={[styles.text, { color: isDarkMode ? '#fff' : '#000' }]}>
          Loading Sixes creator...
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

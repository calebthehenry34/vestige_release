import React, { useEffect } from 'react';
import { View, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../../../src/context/ThemeContext';
import { usePostCreator } from '../../../../src/context/PostCreatorContext';

/**
 * This is the Expo Router route file for the ShortFormVideoCreator screen.
 * It serves as a bridge between Expo Router and the React Navigation stack
 * for the short video creation flow.
 */
export default function ShortFormVideoCreatorScreen() {
  const { isDarkMode } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { isMenuVisible } = usePostCreator();

  const videoUri = params.videoUri as string;
  const isStory = params.isStory === 'true';

  // When loaded directly with no URI, redirect to the post creator
  useEffect(() => {
    if (!videoUri && !isMenuVisible) {
      console.log(
        '[ShortFormVideoCreatorScreen] No video URI provided, redirecting to post creator'
      );
      router.replace('/create-post');
    }
  }, [videoUri, router, isMenuVisible]);

  return (
    <>
      {/* <Stack.Screen
        options={{
          title: isStory ? 'Create Story' : 'Create Short Video',
          headerShown: false,
        }}
      /> */}
      <View
        style={[
          styles.container,
          { backgroundColor: isDarkMode ? '#000' : '#fff' },
        ]}
      >
        {/* This route is needed for the Expo Router navigation structure, 
            but the actual ShortFormVideoCreator component is rendered through 
            the React Navigation stack as navigated to from the PostCreatorMenu */}
        <ActivityIndicator size="large" color="#ae52e4" />
        <Text style={[styles.text, { color: isDarkMode ? '#fff' : '#000' }]}>
          Loading video creator...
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

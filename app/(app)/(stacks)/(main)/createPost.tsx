import React, { useEffect } from 'react';
import { Stack, useRouter } from 'expo-router';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useTheme } from '../../../../src/context/ThemeContext';
import ImageEditorOptions from '../../../../src/components/PhotoUploader/screens/ImageEditorOptions';
import { usePostCreator } from '../../../../src/context/PostCreatorContext';

/**
 * This component serves as the Expo Router entry point for the post creation flow.
 * It renders the ImageEditorOptions screen which is the first step in creating a post.
 */
export default function CreatePostScreen() {
  const { isDarkMode } = useTheme();
  const router = useRouter();
  const { isMenuVisible } = usePostCreator();

  // When loaded directly, redirect to the main app since this should be
  // accessed through the post creator menu
  useEffect(() => {
    if (!isMenuVisible) {
      console.log(
        '[CreatePostScreen] Menu not visible, redirecting to main app'
      );
      router.replace('/(app)/(tabs)');
    } else {
      console.log('[CreatePostScreen] Menu visible, showing post creator');
    }
  }, [isMenuVisible, router]);

  if (!isMenuVisible) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: isDarkMode ? '#000' : '#fff' },
        ]}
      >
        <ActivityIndicator size="large" color="#ae52e4" />
        <Text style={[styles.text, { color: isDarkMode ? '#fff' : '#000' }]}>
          Loading post creator...
        </Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Create Post',
          headerShown: false,
        }}
      />
      {/* The ImageEditorOptions component is the entry point to the post creation flow */}
      <View style={styles.container}>
        {/* This is just a placeholder as the actual ImageEditorOptions component 
            requires route/navigation from React Navigation. The PostCreatorMenu
            will handle the actual navigation to the ImageEditorOptions screen. */}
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

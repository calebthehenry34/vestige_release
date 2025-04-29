import React, { useEffect } from 'react';
import { View, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../../../src/context/ThemeContext';
import { usePostCreator } from '../../../../src/context/PostCreatorContext';

/**
 * This is the Expo Router route file for the Post Review screen.
 * It serves as a bridge between Expo Router and the React Navigation stack
 * for the final step in the post creation flow.
 */
export default function PostReviewScreen() {
  const { isDarkMode } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { isMenuVisible } = usePostCreator();

  // Handle both serialized JSON string and direct object array for 'images'
  const imagesParam = params.images;
  const caption = params.caption as string;
  const location = params.location as string;
  const taggedUsers = params.taggedUsers as string;

  // Parse images properly handling both formats
  const parsedImages = React.useMemo(() => {
    console.log(
      '[PostReviewScreen] Processing images param type:',
      typeof imagesParam
    );

    // If it's a string, try to parse as JSON
    if (typeof imagesParam === 'string') {
      try {
        return JSON.parse(imagesParam);
      } catch (error) {
        console.error('[PostReviewScreen] Failed to parse images JSON:', error);
        return [];
      }
    }

    // If it's already an array, use it directly
    if (Array.isArray(imagesParam)) {
      return imagesParam;
    }

    // If it's an object (non-array), wrap in array
    if (imagesParam && typeof imagesParam === 'object') {
      return [imagesParam];
    }

    // Fallback to empty array
    return [];
  }, [imagesParam]);

  // When loaded directly with no images, redirect to the post creator
  useEffect(() => {
    if ((!parsedImages || parsedImages.length === 0) && !isMenuVisible) {
      console.log(
        '[PostReviewScreen] No images provided, redirecting to post creator'
      );
      router.push({
        pathname: '/(app)/(stacks)/(main)/create-post',
      });
    }
  }, [parsedImages, router, isMenuVisible]);

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Review Post',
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
            but the actual PostReview component is rendered through 
            the React Navigation stack as navigated to from the post creation flow */}
        <ActivityIndicator size="large" color="#ae52e4" />
        <Text style={[styles.text, { color: isDarkMode ? '#fff' : '#000' }]}>
          Loading post review...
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

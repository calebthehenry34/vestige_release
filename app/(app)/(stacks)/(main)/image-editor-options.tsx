import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { usePostCreator } from '../../../../src/context/PostCreatorContext';
import ImageEditorOptions from '@/src/components/PhotoUploader/screens/ImageEditorOptions';

/**
 * This is the Expo Router route file for the ImageEditorOptions screen.
 * It serves as a bridge between Expo Router and the React Navigation stack
 * for the image editor flow.
 */
export default function ImageEditorOptionsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { isMenuVisible } = usePostCreator();

  const uri = params.uri as string;

  // When loaded directly with no URI, redirect to the post creator
  useEffect(() => {
    if (!uri && !isMenuVisible) {
      router.push({
        pathname: '/(app)/(stacks)/(main)/create-post',
      });
    }
  }, [uri, router, isMenuVisible]);

  return (
    <>
      <ImageEditorOptions />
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

import React, { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { usePostCreator } from '../../../../src/context/PostCreatorContext';
import SixesCreator from '@/src/screens/SixesCreator';

/**
 * This is the Expo Router route file for the SixesCreator screen.
 * It serves as a bridge between Expo Router and the React Navigation stack
 * for the 6-second video creation flow.
 */
export default function SixesCreatorScreen() {
  // const { isDarkMode } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { isMenuVisible } = usePostCreator();

  const videoUri = params.videoUri as string;
  // const isSix = params.isSix === 'true';
  // const userId = params.userId as string;

  // When loaded directly with no URI, redirect to the post creator
  useEffect(() => {
    if (!videoUri && !isMenuVisible) {
      console.log(
        '[SixesCreatorScreen] No video URI provided, redirecting to post creator'
      );
      router.push({
        pathname: '/(app)/(stacks)/(main)/create-post',
      });
    }
  }, [videoUri, router, isMenuVisible]);

  return (
    <>
      <SixesCreator />
    </>
  );
}

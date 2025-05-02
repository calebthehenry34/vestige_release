import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { usePostCreator } from '../../../../src/context/PostCreatorContext';
import ShareVideoScreen from '@/src/screens/ShareVideoScreen';

/**
 * This is the Expo Router route file for the ShareVideoScreen,
 * which handles sharing videos from external platforms like YouTube/Vimeo.
 */
export default function ShareVideo() {
  const router = useRouter();

  return (
    <>
      <ShareVideoScreen />
    </>
  );
}

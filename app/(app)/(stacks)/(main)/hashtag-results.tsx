import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import HashtagResultsScreen from '../../../../src/screens/search/HashtagResultsScreen'; // Corrected path

/**
 * Expo Router route wrapper for HashtagResultsScreen.
 */
export default function HashtagResultsRoute() {
  const router = useRouter();
  // Get the 'tag' parameter passed in the route
  const { tag } = useLocalSearchParams<{ tag?: string }>(); 

  // Basic adapter for React Navigation compatibility
  const navigationAdapter = {
    navigate: (name: string, params?: any) => {
      console.log('[HashtagResultsRoute] Navigate:', name, params);
      // Map React Navigation screen name to Expo Router path including (app) group
      let path = name;
      if (name === 'Post') {
        // Assuming post detail screen is at /(app)/(main)/post
        path = '/(app)/(main)/post'; 
      }
      // Add other mappings if needed

      try {
        router.push({ pathname: path, params: params });
      } catch (e) {
        console.error(`[HashtagResultsRoute] Failed to push route ${path}:`, e);
      }
    },
    goBack: () => router.back(),
    setParams: () => {},
    setOptions: () => {},
    dispatch: () => true,
    addListener: () => ({ remove: () => {} }),
    getParent: () => undefined, 
    getState: () => undefined, 
  };

  // Create a route object with the necessary 'tag' parameter
  const routeAdapter = {
    key: 'hashtag-results-route', 
    name: 'HashtagResults', 
    params: { tag: tag || '' }, // Pass the extracted tag
  };

  // Pass the adapters and route params as props
  return <HashtagResultsScreen navigation={navigationAdapter as any} route={routeAdapter as any} />;
}

import React from 'react';
import { useRouter } from 'expo-router';
import HashtagSearchScreen from '../../../../src/screens/search/HashtagSearchScreen'; // Corrected path

/**
 * Expo Router route wrapper for HashtagSearchScreen.
 */
export default function HashtagSearchRoute() {
  const router = useRouter();

  // Basic adapter for React Navigation compatibility
  const navigationAdapter = {
    navigate: (name: string, params?: any) => {
      console.log('[HashtagSearchRoute] Navigate:', name, params);
      // Map React Navigation screen name to Expo Router path including (app) group
      let path = name;
      if (name === 'HashtagResults') {
        path = '/(app)/(main)/hashtag-results'; // Corrected path
      } 
      // Add other mappings here if HashtagSearchScreen navigates elsewhere
      
      try {
        router.push({ pathname: path, params: params });
      } catch (e) {
        console.error(`[HashtagSearchRoute] Failed to push route ${path}:`, e);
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

  // Create a mock route object
  const routeAdapter = {
    key: 'hashtag-search-route', 
    name: 'HashtagSearch', 
    params: {}, 
  };

  // Pass the adapters as props
  return <HashtagSearchScreen navigation={navigationAdapter as any} route={routeAdapter as any} />;
}

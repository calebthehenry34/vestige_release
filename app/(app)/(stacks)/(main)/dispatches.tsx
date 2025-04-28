import React from 'react';
import { useRouter } from 'expo-router';
import DispatchesScreen from '../../../../src/screens/DispatchesScreen'; // Corrected path

/**
 * Expo Router route wrapper for DispatchesScreen.
 */
export default function DispatchesRoute() {
  const router = useRouter();

  // Basic adapter for React Navigation compatibility
  const navigationAdapter = {
    navigate: (name: string, params?: any) => {
      console.log('[DispatchesRoute] Navigate:', name, params);
      // Map React Navigation screen name to Expo Router path including (app) group
      let path = name;
      if (name === 'MicroblogDetail') {
        path = '/(app)/(main)/microblog-detail'; // Corrected path
      } else if (name === 'Post') {
        path = '/(app)/(main)/post'; // Corrected path
      } else if (name === 'Profile') {
        path = '/(app)/(tabs)/profile'; // Corrected path
      } else if (name === 'HashtagResults') {
        path = '/(app)/(main)/hashtag-results'; // Corrected path
      }
      // Add other mappings if DispatchesScreen navigates elsewhere

      try {
        router.push({ pathname: path, params: params });
      } catch (e) {
        console.error(`[DispatchesRoute] Failed to push route ${path}:`, e);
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
    key: 'dispatches-route', 
    name: 'Dispatches', 
    params: {}, 
  };

  // Pass the adapters as props
  return <DispatchesScreen navigation={navigationAdapter as any} route={routeAdapter as any} />;
}

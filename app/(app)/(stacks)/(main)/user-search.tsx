import React from 'react';
import { useRouter } from 'expo-router';
import UserSearchScreen from '../../../../src/screens/search/UserSearchScreen'; // Corrected path

/**
 * Expo Router route wrapper for UserSearchScreen.
 */
export default function UserSearchRoute() {
  const router = useRouter();

  // Basic adapter for React Navigation compatibility
  const navigationAdapter = {
    navigate: (name: string, params?: any) => {
      console.log('[UserSearchRoute] Navigate:', name, params);
      // Map React Navigation screen name to Expo Router path including (app) group
      let path = name;
      if (name === 'Profile') {
        // Assuming profile screen is at /(app)/(tabs)/profile
        path = '/(app)/(tabs)/profile';
      }
      // Add other mappings if UserSearchScreen navigates elsewhere

      try {
        router.push({ pathname: path, params: params });
      } catch (e) {
        console.error(`[UserSearchRoute] Failed to push route ${path}:`, e);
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

  // Create a mock route object (if UserSearchScreen needs route.params)
  const routeAdapter = {
    key: 'user-search-route',
    name: 'UserSearch',
    params: {},
  };

  // Pass the adapters as props
  return (
    <UserSearchScreen
      navigation={navigationAdapter as any}
      route={routeAdapter as any}
    />
  );
}

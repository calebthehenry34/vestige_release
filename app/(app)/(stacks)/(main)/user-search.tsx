import React from 'react';
import { Href, useRouter } from 'expo-router';
import UserSearchScreen from '../../../../src/screens/search/UserSearchScreen'; // Corrected path

/**
 * Expo Router route wrapper for UserSearchScreen.
 */
export default function UserSearchRoute() {
  // Pass the adapters as props
  return <UserSearchScreen />;
}

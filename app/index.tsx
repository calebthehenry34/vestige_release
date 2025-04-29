import { useAuth } from '@/src/context/AuthContext';
import { Redirect } from 'expo-router';
import { View, Text, ActivityIndicator } from 'react-native';

// Since this app uses a router, we need to supply a redirect to a valid path
// We'll redirect to the main app flow or auth flow based on auth state (handled by layout)
export default function Index() {
  const { isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  // Redirect is handled by _layout.tsx auth state check
  return (
    <Redirect href={isAuthenticated ? '/(app)/(stacks)/(tabs)' : '/(auth)'} />
  );
}

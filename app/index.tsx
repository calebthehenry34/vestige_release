import { Redirect } from 'expo-router';

// Since this app uses a router, we need to supply a redirect to a valid path
// We'll redirect to the main app flow or auth flow based on auth state (handled by layout)
export default function Index() {
  // Redirect is handled by _layout.tsx auth state check
  return <Redirect href="/(auth)" />;
}

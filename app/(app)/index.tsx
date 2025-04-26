import { Redirect, Slot } from 'expo-router';

export default function AppIndex() {
  return <Redirect href="/(app)/(tabs)" />;
}

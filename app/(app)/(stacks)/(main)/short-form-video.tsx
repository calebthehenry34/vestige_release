import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../../src/context/ThemeContext'; // Corrected path
import { SafeAreaView } from 'react-native-safe-area-context';
import ShortFormVideoScreen from '../../../../src/screens/ShortFormVideoScreen'; // Corrected path
import { useLocalSearchParams, router } from 'expo-router';

export default function ShortFormVideo() {
  const { isDarkMode } = useTheme();
  const params = useLocalSearchParams();
  
  // Create an adapter to convert Expo Router to React Navigation
  const navigationAdapter = {
    navigate: (name: string, params?: any) => {
      // Handle different navigation routes
      if (name === 'Profile') {
        router.push({
          pathname: '/(main)/profile',
          params: params
        });
      } else {
        console.log('Navigate to:', name, params);
        router.push(name as any);
      }
    },
    goBack: () => router.back(),
    setParams: () => {},
    setOptions: () => {},
    dispatch: () => true,
    addListener: () => ({ remove: () => {} }),
  };
  
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#000000' : '#FFFFFF' }]}>
      <View style={styles.contentContainer}>
        {/* ShortFormVideoScreen doesn't accept navigation props directly */}
        <ShortFormVideoScreen />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
  },
});

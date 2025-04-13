import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../src/context/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import VideoGridScreen from '../../src/screens/VideoGridScreen';
import { useRouter } from 'expo-router';

export default function VideoScreen() {
  const { isDarkMode } = useTheme();
  const router = useRouter();
  
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#121212' : '#FFFFFF' }]}>
      <View style={styles.contentContainer}>
        <VideoGridScreen />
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

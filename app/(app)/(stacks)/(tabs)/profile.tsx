import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../../src/context/ThemeContext'; // Corrected path
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../../src/context/AuthContext'; // Corrected path
import { useRouter } from 'expo-router';
import ProfileScreenContent from '../../../../src/screens/profile/ProfileScreen'; // Corrected path

export default function ProfileScreen() {
  const { isDarkMode } = useTheme(); // Destructure isDarkMode instead of theme

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#121212' : '#FFFFFF' },
      ]}
    >
      {/* Use isDarkMode here */}
      <View style={styles.contentContainer}>
        <ProfileScreenContent />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, // Add flex: 1 back to SafeAreaView
  },
  contentContainer: {
    flex: 1, // Add flex: 1 back to contentContainer
  },
});

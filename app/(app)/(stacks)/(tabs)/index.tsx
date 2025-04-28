import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../../src/context/ThemeContext'; // Corrected path
import { SafeAreaView } from 'react-native-safe-area-context';
import HomeScreenContent from '../../../../src/screens/HomeScreen'; // Corrected path
import { useNavigation } from '@react-navigation/native'; // Import useNavigation

/**
 * Expo Router route wrapper for the Home screen within the (tabs) layout.
 * Uses the useNavigation hook to get the correct navigation context,
 * which should include the parent Drawer navigator.
 */
export default function HomeScreenRoute({ route }: any) {
  // Accept route prop, get navigation via hook
  const { isDarkMode } = useTheme();

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#121212' : '#FFFFFF' },
      ]}
    >
      <View style={styles.contentContainer}>
        {/* Pass the navigation object from the hook and the guaranteed route prop */}
        <HomeScreenContent />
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

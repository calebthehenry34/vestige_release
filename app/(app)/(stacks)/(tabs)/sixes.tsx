import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../../src/context/ThemeContext'; // Corrected path
import { SafeAreaView } from 'react-native-safe-area-context';
import SixesScreenContent from '../../../../src/screens/SixesScreen'; // Corrected path

export default function SixesScreen() {
  const { isDarkMode } = useTheme(); // Use isDarkMode
  const isDark = isDarkMode; // Assign isDarkMode to isDark

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
      ]}
    >
      <View style={styles.contentContainer}>
        <SixesScreenContent />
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

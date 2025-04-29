import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../../src/context/ThemeContext'; // Corrected path
import { SafeAreaView } from 'react-native-safe-area-context';
import ShortFormVideoScreen from '../../../../src/screens/ShortFormVideoScreen'; // Corrected path

export default function ShortFormVideo() {
  const { isDarkMode } = useTheme();

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#000000' : '#FFFFFF' },
      ]}
    >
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

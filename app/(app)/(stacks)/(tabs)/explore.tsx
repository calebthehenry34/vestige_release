import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../../src/context/ThemeContext'; // Corrected path
import { SafeAreaView } from 'react-native-safe-area-context';
import ExploreScreenContent from '../../../../src/screens/ExploreScreen'; // Corrected path
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TabParamList } from '../../../../src/types/navigation'; // Corrected path again

// Define the props type using NativeStackScreenProps
type ExploreScreenProps = NativeStackScreenProps<TabParamList, 'Explore'>;

export default function ExploreScreen({ navigation, route }: ExploreScreenProps) { // Accept navigation and route props
  const { isDarkMode } = useTheme(); // Use isDarkMode for the check

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#121212' : '#FFFFFF' }]}>
      <View style={styles.contentContainer}>
        {/* Pass both navigation and route props down */}
        <ExploreScreenContent
          navigation={navigation as any} // Cast as any for now due to complex type
          route={route}
        />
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

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../../src/context/ThemeContext'; // Corrected path
import { SafeAreaView } from 'react-native-safe-area-context';
import ActivityScreenContent from '../../../../src/screens/ActivityScreen'; // Corrected path

export default function ActivityScreen() {
  const { isDarkMode } = useTheme();
  
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#121212' : '#FFFFFF' }]}>
      <View style={styles.contentContainer}>
        <ActivityScreenContent 
          navigation={{
            navigate: (name: any, params?: any) => {
              console.log('Navigate to:', name, params);
            },
            dispatch: () => true,
            addListener: () => ({ remove: () => {} }),
            setParams: () => {},
            setOptions: () => {},
            isFocused: () => true,
            goBack: () => {},
            canGoBack: () => false,
            getParent: () => null,
            getState: () => ({ routes: [], index: 0, key: '', routeNames: [], type: '', stale: false }),
          } as any}
          route={{
            key: 'activity',
            name: 'Activity',
            params: undefined
          } as any}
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

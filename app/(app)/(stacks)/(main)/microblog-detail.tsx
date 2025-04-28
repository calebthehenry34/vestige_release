import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../../src/context/ThemeContext'; // Corrected path
import { SafeAreaView } from 'react-native-safe-area-context';
import MicroblogDetailScreen from '../../../../src/screens/MicroblogDetailScreen'; // Corrected path
import { useLocalSearchParams, router } from 'expo-router';

export default function MicroblogDetail() {
  const { theme, isDarkMode } = useTheme();
  const isDark = isDarkMode;
  const params = useLocalSearchParams();
  
  // Create an adapter to convert Expo Router to React Navigation
  // const navigationAdapter = {
  //   navigate: (name: string, params?: any) => {
  //     // Handle different navigation routes
  //     if (name === 'Profile') {
  //       router.push({
  //         pathname: '/profile',
  //         params: params
  //       });
  //     } else {
  //       console.log('Navigate to:', name, params);
  //       router.push(name as any);
  //     }
  //   },
  //   goBack: () => router.back(),
  //   setParams: () => {},
  //   setOptions: () => {},
  //   dispatch: () => true,
  //   addListener: () => ({ remove: () => {} }),
  // };
  
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#000000' : '#FFFFFF' }]}>
      <View style={styles.contentContainer}>
        <MicroblogDetailScreen 
          // navigation={navigationAdapter as any}
          route={{
            key: 'microblog-detail',
            name: 'MicroblogDetail',
            params: {
              postId: params.postId
            }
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

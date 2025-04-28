import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../../src/context/ThemeContext'; // Corrected path
import { SafeAreaView } from 'react-native-safe-area-context';
import PostScreen from '../../../../src/screens/PostScreen'; // Corrected path
import { useLocalSearchParams, router } from 'expo-router';

export default function Post() {
  const { isDarkMode } = useTheme();
  const params = useLocalSearchParams();

  // // Create an adapter to convert Expo Router to React Navigation
  // const navigationAdapter = {
  //   navigate: (name: string, params?: any) => {
  //     // Handle different navigation routes, updating paths for (app) group
  //     if (name === 'Profile') {
  //       router.push({
  //         pathname: '/(app)/(tabs)/profile', // Corrected path
  //         params: params
  //       });
  //     } else if (name === 'MicroblogDetail') {
  //       router.push({
  //         pathname: '/(app)/(main)/microblog-detail', // Corrected path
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
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#000000' : '#FFFFFF' },
      ]}
    >
      <View style={styles.contentContainer}>
        <PostScreen
        // navigation={navigationAdapter as any}
        // route={{
        //   key: 'post',
        //   name: 'Post',
        //   params: {
        //     postId: params.postId
        //   }
        // } as any}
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

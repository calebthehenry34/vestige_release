import React, { useEffect } from 'react';
import { View, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { router, Stack, useRouter } from 'expo-router';
import { useTheme } from '../../../../src/context/ThemeContext';
import { usePostCreator } from '../../../../src/context/PostCreatorContext';
import CreateScreen from '@/src/screens/CreateScreen';

/**
 * This is the Expo Router route file for the TextPostCreator screen.
 * It serves as a bridge between Expo Router and the React Navigation stack
 * for the text post creation flow.
 */
export default function TextPostCreatorScreen() {
  const { isDarkMode } = useTheme();

  const { isMenuVisible } = usePostCreator();

  // When loaded directly, redirect if the menu isn't visible
  // useEffect(() => {
  //   if (!isMenuVisible) {
  //     console.log(
  //       '[TextPostCreatorScreen] Menu not visible, redirecting to main app'
  //     );
  //     router.replace('/(app)/(stacks)/(tabs)');
  //   } else {
  //     console.log(
  //       '[TextPostCreatorScreen] Menu visible, showing text post creator'
  //     );
  //   }
  // }, [isMenuVisible, router]);

  return (
    <>
      {/* <Stack.Screen
        options={{
          title: 'Write Post',
          headerShown: false,
        }}
      /> */}
      {/* This route is needed for the Expo Router navigation structure, 
              but the actual TextPostCreator component is rendered through 
              the React Navigation stack as navigated to from the PostCreatorMenu */}
      <View
        style={[
          styles.container,
          { backgroundColor: isDarkMode ? '#000' : '#fff' },
        ]}
      >
        <CreateScreen />
        {/* <ActivityIndicator size="large" color="#ae52e4" />
        <Text style={[styles.text, { color: isDarkMode ? '#fff' : '#000' }]}>
          Loading text post creator...
        </Text> */}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    marginTop: 12,
    fontSize: 16,
  },
});

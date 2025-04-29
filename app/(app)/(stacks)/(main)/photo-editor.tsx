import React, { useEffect } from 'react';
import { View, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../../../src/context/ThemeContext';

/**
 * This is the Expo Router route file for the PhotoEditor screen.
 * It will serve as a bridge to the PinturaEditor component used in the
 * traditional React Navigation setup.
 */
export default function PhotoEditorScreen() {
  const { isDarkMode } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();

  const uri = params.uri as string;
  const theme = params.theme as string;
  const utils = params.utils as string | undefined;
  const quickMode = params.quickMode === 'true';

  useEffect(() => {
    if (!uri) {
      console.error('[PhotoEditorScreen] No URI provided, redirecting back');
      router.back();
    }
  }, [uri, router]);

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Photo Editor',
          headerShown: false,
        }}
      />
      <View
        style={[
          styles.container,
          { backgroundColor: isDarkMode ? '#000' : '#fff' },
        ]}
      >
        {/* This route is needed for the Expo Router navigation structure, 
            but the actual PinturaEditor component is rendered through 
            the React Navigation stack as navigated to from the PostCreatorMenu */}
        <ActivityIndicator size="large" color="#ae52e4" />
        <Text style={[styles.text, { color: isDarkMode ? '#fff' : '#000' }]}>
          Loading photo editor...
        </Text>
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

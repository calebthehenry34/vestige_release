import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../src/context/ThemeContext'; // Corrected path
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../src/context/AuthContext'; // Corrected path
import { useRouter } from 'expo-router';
import ProfileScreenContent from '../../../src/screens/profile/ProfileScreen'; // Corrected path

export default function ProfileScreen() {
  const { isDarkMode } = useTheme(); // Destructure isDarkMode instead of theme
  const { user } = useAuth();
  const router = useRouter();
  // const isDark = theme === 'dark'; // Remove this line
  
  // Create navigation adapter for the old screen component
  const adaptedNavigation: any = {
    navigate: (name: string, params?: any) => {
      console.log('Navigating to:', name, params);
      
      // Map old navigation routes to new Expo Router paths including (app) group
      switch (name) {
        case 'EditProfile':
          router.push('/(app)/(main)/profile/edit'); // Assuming edit profile is in main
          break;
        case 'Settings':
           router.push('/(app)/(main)/settings'); // Assuming settings is in main
          break;
        case 'UserProfile':
           // Assuming dynamic profile route is /(app)/(main)/profile/[username]
          router.push(`/(app)/(main)/profile/${params?.username}`); 
          break;
        case 'Post':
          // Use pathname and params for query parameters
          router.push({ pathname: '/(app)/(main)/post', params: { postId: params?.postId } }); // Corrected path
          break;
        default:
          // For any other routes, just log them for debugging
          console.log(`[Profile] Unmapped route: ${name}`, params);
          break;
      }
    },
    dispatch: () => true,
    addListener: () => ({ remove: () => {} }),
    setParams: () => {},
    setOptions: () => {},
    isFocused: () => true,
    goBack: () => router.back(),
    canGoBack: () => true,
    getParent: () => null,
    getState: () => ({ routes: [], index: 0, key: '', routeNames: [], type: '', stale: false }),
  };
  
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#121212' : '#FFFFFF' }]}> {/* Use isDarkMode here */}
      <View style={styles.contentContainer}>
        <ProfileScreenContent 
          navigation={adaptedNavigation}
          route={{
            key: 'profile',
            name: 'Profile',
            params: { 
              userId: user?._id ?? '',  // Using userId instead of username
              username: user?.username ?? '', // Cast to any to bypass type checking
              showBackButton: false, // Don't show back button on main profile tab
            } as any
          }}
        />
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

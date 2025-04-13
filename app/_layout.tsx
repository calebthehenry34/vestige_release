import React, { useEffect } from 'react';
import { Platform, View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { StatusBar as RNStatusBar } from 'react-native';
import { ThemeProvider as RneThemeProvider } from '@rneui/themed'; // Import RNE UI ThemeProvider
import { theme as rneTheme } from '../src/theme/theme'; // Import the RNE UI theme object
import { ThemeProvider, useTheme } from '../src/context/ThemeContext'; // Keep our custom provider
import WebThemeProvider from '../src/components/Web/WebThemeProvider'; // Import WebThemeProvider for web support
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { UploadProvider } from '../src/context/UploadContext';
import { NotificationProvider } from '../src/context/NotificationContext'; // Import NotificationProvider
import { ScrollProvider } from '../src/context/ScrollContext'; // Import ScrollProvider
import { PostCreatorProvider } from '../src/context/PostCreatorContext'; // Import PostCreatorProvider
import { SystemStatusProvider } from '../src/contexts/SystemStatusContext'; // Import SystemStatusProvider
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { Text } from '@rneui/themed';
import { useRouter, useSegments, Slot } from 'expo-router'; // Import useRouter, useSegments, and Slot
import Toast from '../src/components/Common/Toast';
import PostCreatorContainer from '../src/components/Post/PostCreatorContainer';
import settingsSyncService from '../src/services/settingsSyncService';

/**
 * Main layout component that wraps the entire application
 * Provides all context providers and global styling.
 * Also handles initial auth state checking and redirection via useEffect.
 */
function RootLayoutNav() {
  // Get isVerificationPending from useAuth
  const { isAuthenticated, isLoading, user, subscriptionStatus, isVerificationPending } = useAuth();
  const { isDarkMode } = useTheme();
  const router = useRouter();
  const segments = useSegments(); // Get current route segments

  // Effect for auth state and routing
  useEffect(() => {
    // Wait until loading is complete before attempting to redirect
    if (isLoading) {
       return;
     }

     const inAuthGroup = segments[0] === '(auth)';

     console.log(`[Layout Guard] Checking: isLoading=${isLoading}, isAuthenticated=${isAuthenticated}, isVerificationPending=${isVerificationPending}, user=${!!user}, onboardingComplete=${user?.onboardingComplete}, segments=${JSON.stringify(segments)}, inAuthGroup=${inAuthGroup}`);

     // Perform redirects based on auth state *after* initial mount
     // Add !isVerificationPending to the condition
     if (!isAuthenticated && !inAuthGroup && !isVerificationPending) {
       // Redirect to login only if not authenticated, not in auth flow, AND not pending verification
       console.log("[Layout Guard] Condition met: !isAuthenticated && !inAuthGroup && !isVerificationPending. Redirecting to /(auth)...");
       router.replace('/(auth)');
     } else if (isAuthenticated && subscriptionStatus && ['past_due', 'unpaid', 'canceled', 'incomplete_expired'].includes(subscriptionStatus)) {
       // Ensure user is authenticated before checking subscription
       console.log("[Layout Guard] Condition met: subscription issue. Redirecting to /subscription-required...");
       router.replace('/subscription-required');
     } else if (isAuthenticated && !user?.onboardingComplete) {
       // Ensure user is authenticated before checking onboarding
       console.log("[Layout Guard] Condition met: !onboardingComplete. Redirecting to /(onboarding)...");
       router.replace('/(onboarding)');
     } else if (isAuthenticated && user?.onboardingComplete) {
        // User is authenticated and onboarded, redirect based on platform
        console.log("[Layout Guard] Condition met: authenticated & onboarded.");
       // Check if we are already in the target app group to prevent loops
       const inAppGroup = segments[0] === '(app)';
       if (Platform.OS === 'web') {
         const inAppGroup = segments[0] === '(app)'; // Check if already in the app group

         // Redirect to web-dashboard only if authenticated, onboarded, AND NOT already in the app group
         if (!inAppGroup) {
           console.log("[Layout Guard] Web: Not in (app) group. Redirecting to /web-dashboard...");
           router.replace('/(app)/web-dashboard');
         } else {
           console.log("[Layout Guard] Web: Already in (app) group. No redirect needed.");
         }
       } else { // Native platform
         const inAppGroup = segments[0] === '(app)'; // Re-check for native consistency
         if (!inAppGroup) { // Avoid redirect loop if already in app group
           console.log("[Layout Guard] Native: Not in (app) group. Redirecting to /(app)...");
            router.replace('/(app)'); // Redirect native users to the app group
          } else {
            console.log("[Layout Guard] Already in /(app) group.");
          }
        }
     } else {
        // This else block logs if none of the redirect conditions were met
        console.log("[Layout Guard] No redirect condition met or verification pending.");
     }
   }, [isLoading, isAuthenticated, isVerificationPending, user, subscriptionStatus, segments, router]); // Add isVerificationPending to dependency array
   
  // Effect to initialize services after authentication is confirmed
  useEffect(() => {
    if (!isLoading && isAuthenticated && user?.onboardingComplete) {
      console.log('[RootLayoutNav] User authenticated and onboarded, initializing services');
      
        // Start the settings sync service once the user is authenticated
        try {
          console.log('[RootLayoutNav] Starting settings sync service');
          settingsSyncService.startPeriodicSync();
        } catch (e) {
          console.error('[RootLayoutNav] Failed to start settings sync service:', e);
        }
    }
  }, [isLoading, isAuthenticated, user?.onboardingComplete]);
  // Removed duplicated block from here


  // --- Render Logic ---

  // Optionally return a loading indicator while isLoading is true
  // This prevents rendering the Stack before auth state is known, but doesn't block navigation itself
  if (isLoading) {
     // You could return a global loading spinner here if desired
     return null;
  }

  // Always render the navigator structure. The useEffect handles redirection.
  return (
    <UploadProvider>
      <PostCreatorProvider> {/* Add PostCreatorProvider */}
        {/* Top-level Stack navigator */}
        <Stack
        screenOptions={{
          headerShown: false,
          autoHideHomeIndicator: true,
          // Adapt to platform needs
          ...Platform.select({
            web: {
              animation: 'none',
            },
            default: {
              animation: 'fade',
            },
          }),
        }}
        />
        {/* Add PostCreatorContainer inside PostCreatorProvider */}
        <PostCreatorContainer />
      </PostCreatorProvider> {/* Close PostCreatorProvider */}
    </UploadProvider>
  );
}


export default function RootLayout() {
  // Keep track of initialization errors (Keep existing state)
  const [error, setError] = React.useState<string | null>(null);

  // Initialize app (Moved error handling back here)
  useEffect(() => {
    console.log(`Initializing app for platform: ${Platform.OS}`);
    // Set up any one-time initialization logic here
    try {
      // For web-specific initialization:
      if (Platform.OS === 'web') {
        if (typeof document !== 'undefined') {
          document.title = 'Vestige';
        }
      }
      
      // Don't start the settings sync service immediately
      // We'll manage this separately after auth is confirmed
    } catch (e) {
      console.error('Initialization error:', e);
      // Set error state if initialization fails
      setError(`Failed to initialize app: ${e instanceof Error ? e.message : String(e)}`);
    }
  }, []);

  // Show error screen if initialization failed (Keep existing error handling)
  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Initialization Error</Text>
        <Text style={styles.errorMessage}>{error}</Text>
      </View>
    );
  }

  // Set status bar to transparent and configure it based on theme
  const { isDarkMode } = useTheme();
  
  useEffect(() => {
    // Configure status bar on native platforms
    if (Platform.OS !== 'web') {
      RNStatusBar.setBarStyle(isDarkMode ? 'light-content' : 'dark-content', true);
      RNStatusBar.setBackgroundColor('transparent', true);
      RNStatusBar.setTranslucent(true);
    }
  }, [isDarkMode]);

  // Wrap RootLayoutNav with all providers
  return (
    <SafeAreaProvider>
      <StatusBar 
        hidden={false} 
        translucent={true} 
        style={isDarkMode ? "light" : "dark"} 
        animated={true} 
      />
      {/* GestureHandlerRootView needs to be high up */}
      <GestureHandlerRootView style={{ flex: 1 }}>
        {/* Our custom ThemeProvider for managing mode toggle/transition */}
        <ThemeProvider>
          {/* RNE UI ThemeProvider providing the actual theme object */}
          <RneThemeProvider theme={rneTheme}>
            {/* Add WebThemeProvider for web-specific theme handling */}
            {Platform.OS === 'web' ? (
              <WebThemeProvider>
                <AuthProvider>
                  <SystemStatusProvider>
                    <NotificationProvider>
                      <ScrollProvider>
                        <RootLayoutNav />
                        {/* Add Toast component for notifications */}
                        <Toast />
                      </ScrollProvider>
                    </NotificationProvider>
                  </SystemStatusProvider>
                </AuthProvider>
              </WebThemeProvider>
            ) : (
              <AuthProvider>
                <SystemStatusProvider>
                  <NotificationProvider>
                    <ScrollProvider>
                      <RootLayoutNav />
                      {/* Add Toast component for notifications */}
                      <Toast />
                    </ScrollProvider>
                  </NotificationProvider>
                </SystemStatusProvider>
              </AuthProvider>
            )}
          </RneThemeProvider>
        </ThemeProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

// Styles
const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 20,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#dc3545',
    marginBottom: 12,
  },
  errorMessage: {
    fontSize: 16,
    color: '#6c757d',
    textAlign: 'center',
    maxWidth: 300,
  },
});

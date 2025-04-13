import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native'; // Add TouchableOpacity
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router'; // Import useFocusEffect and useRouter
import { useAuth } from '../../src/context/AuthContext'; // Import useAuth
import { AuthContextType } from '../../src/types/auth'; // Import AuthContextType

// Explicitly type useAuth to include the simulation function with correct signature
const useAuthWithDev = useAuth as () => AuthContextType & { simulateSuccessfulVerification: (email: string | null | undefined) => Promise<void> };

const PostSignupVerificationScreen = () => {
  const router = useRouter(); // Need router for potential fallback navigation if needed
  const { simulateSuccessfulVerification } = useAuthWithDev(); // Use the typed hook
  const [email, setEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch email from storage when the screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      let isActive = true;
      const fetchEmail = async () => {
        setIsLoading(true);
        try {
          const storedEmail = await AsyncStorage.getItem('pendingVerificationEmail');
          if (isActive) {
            setEmail(storedEmail);
            if (!storedEmail) {
              console.error("No pending verification email found in storage on focus.");
            }
          }
        } catch (e) {
          console.error("Error fetching email from storage:", e);
        } finally {
          if (isActive) {
            setIsLoading(false);
          }
        }
      };
      fetchEmail();

      return () => {
        isActive = false; // Cleanup function to prevent setting state on unmounted component
      };
    }, [])
  );

  // The user stays on this screen. The root layout (_layout.tsx)
  // listens for authentication changes via the Supabase listener.
  // When the user clicks the email link and Supabase confirms authentication,
  // the listener in AuthContext updates the state, and the root layout's
  // useEffect hook will automatically redirect the authenticated user.

  return (
    <View style={styles.container}>
      <Ionicons name="mail-unread-outline" size={80} color="#906EF0" style={styles.icon} />
      <Text style={styles.title}>Check Your Email</Text>
      {isLoading ? (
         <ActivityIndicator size="large" color="#FFFFFF" />
      ) : email ? (
        <Text style={styles.message}>
          We have sent a confirmation link to <Text style={styles.emailText}>{email}</Text>.
          Please click the link in the email to activate your account and continue.
        </Text>
      ) : (
        <Text style={styles.message}>
           Please check your email for a confirmation link to activate your account.
        </Text>
      )}
       <Text style={styles.infoText}>
         You will be redirected automatically after confirming your email.
       </Text>

       {/* --- DEV ONLY BUTTON --- */}
       {__DEV__ && (
         <TouchableOpacity
           style={styles.devSkipButton}
           onPress={async () => {
             console.log("DEV: Skip button pressed");
             // Ensure simulateSuccessfulVerification is available and email is loaded
             if (typeof simulateSuccessfulVerification === 'function' && email) {
               try {
                 await simulateSuccessfulVerification(email);
                 // Navigation should happen automatically via the root layout guard
                 // after the state update. Explicit navigation might cause race conditions.
                 console.log("DEV: Simulation complete, relying on layout guard for redirect.");
                 // As a fallback, if auto-redirect fails, uncomment below:
                 // router.replace('/(app)/settings');
               } catch (simError) {
                 console.error("DEV: Simulation error:", simError);
                 // Handle simulation error if necessary
               }
             } else {
               console.warn("DEV: Cannot skip, simulation function or email not ready.");
             }
           }}
         >
           <Text style={styles.devSkipButtonText}>DEV: Skip to Settings</Text>
         </TouchableOpacity>
       )}
       {/* --- END DEV ONLY BUTTON --- */}

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  icon: {
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 15,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    color: '#CCCCCC',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  emailText: {
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
   infoText: {
    fontSize: 14,
    color: '#AAAAAA',
    textAlign: 'center',
    marginTop: 20,
  },
  devSkipButton: {
    marginTop: 40,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#555', // Different color for dev button
    borderRadius: 5,
  },
  devSkipButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default PostSignupVerificationScreen;

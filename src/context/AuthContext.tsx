import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import {
  AuthContextType,
  AuthState,
  ApiError,
  SubscriptionStatus,
} from '../types/auth';
import { User as AppUser } from '../types/user'; // Rename imported User to avoid conflict
import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import userService from '../services/userService'; // Import userService to fetch profile
import settingsSyncService from '../services/settingsSyncService'; // Import settingsSyncService
import { supabase } from '../services/supabaseClient'; // Import Supabase client
import { Session, User as SupabaseUser } from '@supabase/supabase-js';
// Removed axiosService import - token update handled by serviceManager
// import axiosService from '../services/AxiosService';
import { storyPreloadingService } from '../services/storyPreloadingService';
import { updateAllServicesTokens } from '../services/serviceManager'; // Ensure this import exists
import * as Device from 'expo-device';
import Constants from 'expo-constants';

const AuthContext = createContext<AuthContextType | null>(null);

// Hard-coded list of admin emails that will bypass onboarding
const ADMIN_EMAILS = ['official@vestige.com', 'admin@vestige.com'];

// Helper to map Supabase user and backend profile to our AppUser type
const mapUserAndProfileToAppUser = (
  supabaseUser: SupabaseUser | null,
  backendProfile: AppUser | null
): AppUser | null => {
  if (!supabaseUser) return null;

  // Use backend profile data if available, otherwise fallback to Supabase data
  // Ensure profileData is treated correctly if backendProfile is null
  const profileData = backendProfile ?? ({} as Partial<AppUser>);

  // Ensure _id and profileId are correctly assigned
  const mongoId = profileData._id ?? null; // Get MongoDB ID if profile exists
  const supabaseId = supabaseUser.id;

  // Check if user's email is in the admin emails list
  const isAdminEmail = supabaseUser.email
    ? ADMIN_EMAILS.includes(supabaseUser.email)
    : false;
  // Force admin status for admin emails
  const isAdmin = isAdminEmail
    ? true
    : (profileData.isAdmin ??
      supabaseUser.app_metadata?.roles?.includes('admin') ??
      false);

  // Force onboarding complete for ALL admin users, regardless of how they got admin status
  // This ensures admins always have full access to the platform
  const forceOnboardingComplete = isAdmin
    ? true
    : (profileData.onboardingComplete ??
      supabaseUser.user_metadata?.onboardingComplete ??
      false);

  console.log(
    `[AuthContext] Processing user ${supabaseUser.email}: isAdminEmail=${isAdminEmail}, isAdmin=${isAdmin}, onboardingComplete=${forceOnboardingComplete}`
  );

  // Extract names, prioritizing backend profile, then Supabase metadata
  const firstName =
    profileData.firstName ?? supabaseUser.user_metadata?.firstName ?? '';
  const lastName =
    profileData.lastName ?? supabaseUser.user_metadata?.lastName ?? '';
  const displayName =
    profileData.displayName ??
    supabaseUser.user_metadata?.displayName ??
    `${firstName} ${lastName}`.trim() ??
    supabaseUser.email?.split('@')[0] ??
    '';
  const bio = profileData.bio ?? supabaseUser.user_metadata?.bio ?? ''; // Get current bio

  return {
    _id: mongoId ?? supabaseId, // Use Mongo ID if available, else Supabase ID as fallback _id
    id: supabaseId, // Always store Supabase ID here
    profileId: mongoId, // Store MongoDB ID here, explicitly null if not found
    email: supabaseUser.email ?? '',
    username:
      profileData.username ??
      supabaseUser.user_metadata?.username ??
      supabaseUser.email?.split('@')[0] ??
      '',
    displayName: displayName,
    profilePicture:
      profileData.profilePicture ??
      supabaseUser.user_metadata?.avatar_url ??
      'https://vestige-app.s3.amazonaws.com/default-avatar.png',
    isAdmin: isAdmin, // Use forced admin status
    accountStatus: profileData.accountStatus ?? 'active',
    onboardingComplete: forceOnboardingComplete, // Use forced onboarding status
    followers: profileData.followers ?? [],
    following: profileData.following ?? [],
    followersCount: profileData.followersCount ?? 0,
    followingCount: profileData.followingCount ?? 0,
    postsCount: profileData.postsCount ?? 0,
    createdAt:
      profileData.createdAt ??
      supabaseUser.created_at ??
      new Date().toISOString(),
    updatedAt:
      profileData.updatedAt ??
      supabaseUser.updated_at ??
      new Date().toISOString(),
    subscriptionStatus: profileData.subscriptionStatus ?? 'none',
    subscriptionTier: profileData.subscriptionTier ?? null,
    stripeCustomerId: profileData.stripeCustomerId ?? null,
    stripeSubscriptionId: profileData.stripeSubscriptionId ?? null,
    firstName: firstName,
    lastName: lastName,
    settings: profileData.settings ?? {
      // Use backend settings or default
      notifications: { push: true, email: true, inApp: true },
      privacy: {
        profileVisibility: 'public',
        showFollowersFollowing: true,
        showLikesModal: true,
      },
      theme: 'system',
      language: 'en',
    },
    bio: bio, // Use potentially updated bio
  };
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    user: null,
    accessToken: null,
    subscriptionStatus: 'active',
    isVerificationPending: false, // Initialize new state
  });

  // --- Supabase Auth Listener ---
  useEffect(() => {
    // Function to fetch backend profile and update state
    const fetchProfileAndSetState = async (session: Session | null) => {
      const supabaseUser = session?.user ?? null;
      const token = session?.access_token ?? null;
      let backendProfile: AppUser | null = null;

      // Update all services with the new token and WAIT for it to complete
      try {
        console.log('[AuthContext] Updating service tokens...');
        await updateAllServicesTokens(token); // Await the token update
        console.log('[AuthContext] Service tokens updated.');
      } catch (tokenUpdateError) {
        console.error(
          '[AuthContext] Failed to update service tokens:',
          tokenUpdateError
        );
        // Decide how to handle this - maybe prevent profile fetch?
        // For now, we'll log and continue, but this might hide issues.
      }

      if (supabaseUser) {
        try {
          console.log(
            `[AuthContext] Fetching backend profile for Supabase user: ${supabaseUser.id}`
          );
          backendProfile = await userService.getProfile();
          console.log(
            `[AuthContext] Fetched backend profile:`,
            backendProfile
              ? `ID: ${backendProfile._id}, Username: ${backendProfile.username}`
              : 'Not found'
          );

          // --- Temporarily comment out automatic bio update logic ---
          // if (backendProfile && !backendProfile.bio) {
          //   const firstName = backendProfile.firstName ?? supabaseUser.user_metadata?.firstName ?? '';
          //   const lastName = backendProfile.lastName ?? supabaseUser.user_metadata?.lastName ?? '';
          //   const fullName = `${firstName} ${lastName}`.trim();
          //
          //   if (fullName) {
          //     console.log(`[AuthContext] Backend profile bio is empty. Attempting to update bio with name: ${fullName}`);
          //     try {
          //       // This was likely calling the removed updateUserMetadata or failing for other reasons
          //       // await userService.updateUserMetadata({ bio: fullName }); // Assuming this was the call
          //       console.log(`[AuthContext] Successfully updated backend profile bio.`);
          //       backendProfile.bio = fullName;
          //     } catch (updateError) {
          //       console.error('[AuthContext] Failed to update backend profile bio:', updateError);
          //     }
          //   }
          // }
          // --- End commented out bio update logic ---

          if (backendProfile?._id) {
            await AsyncStorage.setItem('userId', backendProfile._id); // Store MongoDB ID
          } else {
            console.warn(
              '[AuthContext] Backend profile fetched but missing _id.'
            );
            await AsyncStorage.removeItem('userId'); // Remove if profile or _id not found
          }
        } catch (profileError) {
          console.error(
            '[AuthContext] Failed to fetch backend profile:',
            profileError
          );
          await AsyncStorage.removeItem('userId');
        }
      } else {
        await AsyncStorage.removeItem('userId');
      }

      const appUser = mapUserAndProfileToAppUser(supabaseUser, backendProfile);

      console.log(
        '[AuthContext] AppUser object before setting state:',
        JSON.stringify(appUser, null, 2)
      );

      // Set state including isLoading: false
      setState((prevState) => ({
        ...prevState,
        user: appUser,
        accessToken: token,
        isAuthenticated: !!session,
        isLoading: false, // Mark loading as false after processing session/profile
        subscriptionStatus: (appUser?.subscriptionStatus ||
          'none') as SubscriptionStatus,
        isVerificationPending: false, // Reset pending flag when auth state is confirmed
      }));

      if (session) {
        console.log('[AuthContext] Triggering story preload.');
        storyPreloadingService.preloadStoryFeed();
      }
    };
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        console.log(
          '[AuthContext] Initial Supabase session:',
          session ? 'Exists' : 'None'
        );
        return fetchProfileAndSetState(session); // This will set isLoading: false
      })
      .catch((error) => {
        console.error(
          '[AuthContext] Error getting initial Supabase session:',
          error
        );
        setState((prev) => ({ ...prev, isLoading: false })); // Ensure loading stops on initial error
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log(
        '[AuthContext] Supabase onAuthStateChange event:',
        _event,
        session ? 'Session updated' : 'No session'
      );
      fetchProfileAndSetState(session); // This will set isLoading: false when session changes
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  // --- Auth Actions using Supabase ---

  // Helper function to get basic device info for logging
  const getDeviceInfo = () => {
    // Handle different manifest structures in various Expo versions
    const appVersion =
      // @ts-ignore - Handle different Expo manifest structures
      Constants.manifest?.version ||
      // @ts-ignore - For Expo SDK 46+
      Constants.manifest?.runtimeVersion ||
      Constants.expoConfig?.version ||
      'Unknown';

    return {
      platform: Platform.OS,
      platformVersion: Platform.Version,
      device: Device.modelName || 'Unknown',
      brand: Device.brand || 'Unknown',
      appVersion,
    };
  };

  const login = async (emailOrUsername: string, password: string) => {
    // Get device information for security logging
    const deviceInfo = getDeviceInfo();
    const userAgent = `Vestige App ${deviceInfo.appVersion} (${deviceInfo.platform} ${deviceInfo.platformVersion}; ${deviceInfo.brand} ${deviceInfo.device})`;

    if (!emailOrUsername.includes('@')) {
      Alert.alert('Error', 'Please log in using your email address.');

      // Log failed login attempt (invalid format)
      try {
        await fetch('https://api.vestigeapp.com/api/auth/log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'login_failure',
            email: emailOrUsername,
            userAgent,
            success: false,
            errorCode: 'INVALID_EMAIL_FORMAT',
          }),
        });
      } catch (logError) {
        // Silent fail for logging, should not affect login flow
        console.error('Failed to log auth event:', logError);
      }

      throw new Error('Username login not directly supported by Supabase SDK.');
    }

    setState((prev) => ({ ...prev, isLoading: true })); // Set loading true for login attempt

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailOrUsername,
        password: password,
      });

      if (error) {
        // Log failed login attempt
        try {
          await fetch('https://api.vestigeapp.com/api/auth/log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'login_failure',
              email: emailOrUsername,
              userAgent,
              success: false,
              errorCode: error.code || 'AUTH_ERROR',
            }),
          });
        } catch (logError) {
          console.error('Failed to log auth event:', logError);
        }

        throw error;
      }

      if (!data.session) {
        throw new Error('Login successful but no session returned.');
      }
      const tokenStorage = await AsyncStorage.getItem('access_token');
      console.log(
        'data.session.access_token',
        data.session.access_token,
        tokenStorage
      );

      // await updateAllServicesTokens(data.session.access_token);
      // Log successful login
      try {
        await fetch('https://api.vestigeapp.com/api/auth/log', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${data.session.access_token}`,
          },
          body: JSON.stringify({
            type: 'login',
            email: emailOrUsername,
            userAgent,
            success: true,
            userId: data.user?.id,
          }),
        });
      } catch (logError) {
        console.error('Failed to log auth event:', logError);
      }

      console.log('Supabase login successful');

      // State update (including isLoading: false) handled by listener via fetchProfileAndSetState
    } catch (error) {
      console.error('Supabase login error:', error);
      const message =
        error instanceof Error ? error.message : 'Failed to log in';
      // Use generic error message for security
      Alert.alert('Login Error', 'Invalid credentials. Please try again.');
      setState((prev) => ({ ...prev, isLoading: false })); // Ensure loading stops on login error
      throw error;
    }
  };

  // Modified signup function with security logging
  const signup = async (
    email: string,
    password: string,
    name: string,
    username: string,
    validationToken?: string /* Unused */
  ) => {
    // isLoading state will be managed by the calling component (RegisterScreen)

    // Get device information for security logging
    const deviceInfo = getDeviceInfo();
    const userAgent = `Vestige App ${deviceInfo.appVersion} (${deviceInfo.platform} ${deviceInfo.platformVersion}; ${deviceInfo.brand} ${deviceInfo.device})`;

    const nameParts = name.split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    try {
      // This call might throw an error (network, Supabase issue, etc.)
      const { data, error } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            username: username, // Pass the (potentially empty) username
            firstName: firstName,
            lastName: lastName,
            onboardingComplete: false,
          },
        },
      });

      // If Supabase returns an error object, handle it
      if (error) {
        // Log signup failure
        try {
          await fetch('https://api.vestigeapp.com/api/auth/log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'signup_failure',
              email: email,
              userAgent,
              success: false,
              errorCode: error.code || 'SIGNUP_ERROR',
              metadata: {
                error: error.message,
              },
            }),
          });
        } catch (logError) {
          console.error('Failed to log auth event:', logError);
        }

        throw error;
      }

      // Log successful signup
      try {
        await fetch('https://api.vestigeapp.com/api/auth/log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'signup',
            email: email,
            userAgent,
            success: true,
            userId: data.user?.id,
            metadata: {
              verificationRequired: !data.session,
            },
          }),
        });
      } catch (logError) {
        console.error('Failed to log auth event:', logError);
      }

      // Check if email verification is required (user exists, but no session)
      if (data.user && !data.session) {
        console.log('Supabase signup initiated, email verification required.');
        // Throw a specific error that the RegisterScreen can catch
        throw new Error(
          'Email verification required. Please check your email.'
        );
      }

      // If we reach here, signup was successful AND verification is likely disabled or instant.
      // The onAuthStateChange listener will handle the state update (isLoading=false, isVerificationPending=false).
      console.log(
        'Supabase signup successful (or verification disabled):',
        data.user?.id
      );
      // No explicit setState needed here for the success case without verification.
    } catch (error) {
      // Re-throw error to be handled by the RegisterScreen
      throw error;
    }
  };

  // DEV ONLY: Function to simulate successful verification
  const simulateSuccessfulVerification = async (
    email: string | null | undefined
  ) => {
    // Allow null/undefined input
    if (!email) {
      console.error(
        '[AuthContext] DEV ONLY: Cannot simulate verification without an email.'
      );
      // Optionally throw an error or return early
      return;
    }
    console.warn(
      `[AuthContext] DEV ONLY: Simulating successful verification for ${email}`
    );
    // Create a minimal user object for the simulation
    // IMPORTANT: Set onboardingComplete to true to bypass onboarding guard
    const simulatedUser: AppUser = {
      _id: 'simulated-user-id', // Placeholder ID
      id: 'simulated-supabase-id', // Placeholder Supabase ID
      profileId: 'simulated-user-id',
      email: email,
      username: email.split('@')[0], // Simple username generation
      displayName: email.split('@')[0],
      profilePicture: 'https://vestige-app.s3.amazonaws.com/default-avatar.png',
      isAdmin: false,
      accountStatus: 'active',
      onboardingComplete: true, // CRITICAL: Set to true to bypass onboarding
      followers: [],
      following: [],
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      subscriptionStatus: 'none',
      subscriptionTier: null,
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      firstName: '',
      lastName: '',
      settings: {
        notifications: { push: true, email: true, inApp: true },
        privacy: {
          profileVisibility: 'public',
          showFollowersFollowing: true,
          showLikesModal: true,
        },
        theme: 'system',
        language: 'en',
      },
      bio: '',
    };

    // Manually set the state to authenticated, not pending, not loading, with the simulated user
    setState({
      user: simulatedUser,
      isAuthenticated: true,
      isLoading: false,
      isVerificationPending: false,
      accessToken: 'simulated-token', // Placeholder token
      subscriptionStatus: 'none', // Or appropriate default
    });
    // Store minimal info needed by other parts if necessary
    // Ensure simulatedUser._id is treated as a string here
    await AsyncStorage.setItem('userId', simulatedUser._id as string);
    await AsyncStorage.removeItem('pendingVerificationEmail'); // Clean up pending email
    // The navigation guard in _layout.tsx should now redirect based on this state
  };

  // Function to resend verification email
  const resendVerificationEmail = async (email: string) => {
    console.log(
      `[AuthContext] Attempting to resend verification email to: ${email}`
    );
    // Use the new resend function for user invitations/signups
    const { error } = await supabase.auth.resend({
      type: 'signup', // Correct type for resending signup verification
      email: email,
    });

    if (error) {
      console.error('[AuthContext] Resend verification email error:', error);
      // Throw a more user-friendly error message
      throw new Error(error.message || 'Failed to resend verification email.');
    }

    console.log(
      `[AuthContext] Resend verification email request successful for: ${email}`
    );
    // No state change needed here, just confirmation
  };

  const logout = async () => {
    setState((prev) => ({ ...prev, isLoading: true }));
    const { error } = await supabase.auth.signOut();
    // if (error) {
    //   console.error('Supabase logout error:', error);
    //   Alert.alert('Logout Error', error.message);
    // }
    await AsyncStorage.removeItem('userId');
    // Reset pending flag on logout
    setState((prev) => ({
      ...prev,
      isLoading: false,
      isVerificationPending: false,
    }));
    // State update handled by listener, which will set isLoading false
  };

  const resetPassword = async (email: string) => {
    setState((prev) => ({ ...prev, isLoading: true }));
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        // redirectTo: 'com.vestige://reset-password-callback', // Example redirect
      });
      if (error) throw error;
      Alert.alert(
        'Password Reset',
        'If an account exists for this email, a password reset link has been sent.'
      );
    } catch (error) {
      console.error('Supabase password reset error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to send password reset email.';
      Alert.alert('Password Reset Error', message);
      throw error;
    } finally {
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  };

  const updateProfilePicture = async (imageUrl: string) => {
    if (!state.user) throw new Error('No user logged in');
    setState((prev) => ({ ...prev, isLoading: true }));

    try {
      const { data, error: updateError } = await supabase.auth.updateUser({
        data: { avatar_url: imageUrl },
      });

      if (updateError) throw updateError;
      if (!data.user)
        throw new Error('Failed to update user metadata in Supabase.');

      let backendProfile: AppUser | null = null;
      try {
        backendProfile = await userService.getProfile();
      } catch (profileError) {
        console.error(
          '[AuthContext] Failed to fetch backend profile after picture update:',
          profileError
        );
      }

      const updatedAppUser = mapUserAndProfileToAppUser(
        data.user,
        backendProfile
      );
      if (updatedAppUser) {
        setState((prev) => ({
          ...prev,
          user: updatedAppUser,
          isLoading: false,
        }));
        return updatedAppUser;
      } else {
        throw new Error('Failed to map updated Supabase user.');
      }
    } catch (error) {
      console.error('Failed to update profile picture:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Could not update profile picture.';
      Alert.alert('Error', message);
      setState((prev) => ({ ...prev, isLoading: false }));
      throw error;
    }
  };

  const value: AuthContextType = {
    ...state, // Includes isVerificationPending now
    login,
    signup,
    logout,
    refreshToken: async () => {
      console.warn('refreshToken called but handled by Supabase');
      return !!state.accessToken;
    },
    resetPassword,
    setState,
    updateProfilePicture,
    resendVerificationEmail,
    simulateSuccessfulVerification, // Add simulation function to context value
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Add resendVerificationEmail to the returned context type
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  // Add simulation function to the returned context type, matching the implementation signature
  return context as AuthContextType & {
    resendVerificationEmail: (email: string) => Promise<void>;
    simulateSuccessfulVerification: (
      email: string | null | undefined
    ) => Promise<void>; // Corrected signature
  };
};

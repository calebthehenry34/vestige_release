import React, { useState, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Dimensions,
  Image,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useLayoutEffect } from 'react';
import { MainStackNavigationProp } from '../../types/navigation';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import userService from '../../services/userService';
import { getDefaultAvatar, getMediaUrl } from '../../utils/imageUtils';
import { User } from '../../types/user';
import { router } from 'expo-router';

const { width } = Dimensions.get('window');

// Define a default User structure for initialization if needed
const defaultUser: User = {
  id: '',
  _id: '',
  username: '',
  email: '',
  createdAt: '',
  updatedAt: '',
  onboardingComplete: false, // Default onboarding state
};

export const EditProfileScreen = () => {
  const navigation = useNavigation<MainStackNavigationProp<'EditProfile'>>();
  const { user, setState: setAuthState, isLoading: isAuthLoading } = useAuth();
  const { isDarkMode } = useTheme(); // Get theme state
  const isDark = isDarkMode; // Use consistent variable name if preferred

  // Keep displayImage state to show the current image
  const [displayImage, setDisplayImage] = useState<string | null>(null);
  const [isImageLoading, setIsImageLoading] = useState(false);
  const [username, setUsername] = useState<string>('');
  const [bio, setBio] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [initialUsername, setInitialUsername] = useState<string>('');
  const [initialBio, setInitialBio] = useState<string>('');
  const [usernameError, setUsernameError] = useState<string>('');

  // Add ref for image loading timeout
  const imageLoadingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Create a stable ref that only changes when the image URL changes
  // This prevents the image from reloading when typing in input fields
  const imageSourceRef = useRef<string | null>(null);

  // Validate username on change
  const validateUsername = (value: string) => {
    if (!value.trim()) {
      setUsernameError('Username cannot be empty');
      return false;
    }

    if (value.length < 3) {
      setUsernameError('Username must be at least 3 characters');
      return false;
    }

    if (value.length > 30) {
      setUsernameError('Username must be less than 30 characters');
      return false;
    }

    // Only allow letters, numbers, underscores, and periods
    if (!/^[a-zA-Z0-9_.]+$/.test(value)) {
      setUsernameError(
        'Username can only contain letters, numbers, underscores and periods'
      );
      return false;
    }

    setUsernameError('');
    return true;
  };

  const handleUsernameChange = (value: string) => {
    setUsername(value);
    validateUsername(value);
  };

  // Helper functions to work with timeout
  const clearImageTimeout = useCallback(() => {
    if (imageLoadingTimeoutRef.current) {
      clearTimeout(imageLoadingTimeoutRef.current);
      imageLoadingTimeoutRef.current = null;
    }
  }, []);

  const startImageLoadingTimeout = useCallback(() => {
    clearImageTimeout();
    imageLoadingTimeoutRef.current = setTimeout(() => {
      console.log('Image loading timed out after 10 seconds');
      setIsImageLoading(false);
    }, 10000);
  }, [clearImageTimeout]);

  // Image event handlers - defined with useCallback to prevent recreating on every render
  const handleImageLoadStart = useCallback(() => {
    setIsImageLoading(true);
    startImageLoadingTimeout();
  }, [startImageLoadingTimeout]);

  const handleImageLoadEnd = useCallback(() => {
    clearImageTimeout();
    setIsImageLoading(false);
  }, [clearImageTimeout]);

  const handleImageError = useCallback(
    (e: any) => {
      console.error('Error loading profile image:', e.nativeEvent.error);
      clearImageTimeout();
      setIsImageLoading(false);
    },
    [clearImageTimeout]
  );

  // Use useFocusEffect to initialize state when screen focuses
  useFocusEffect(
    useCallback(() => {
      // Set display image from user context or default
      // Get the processed URL through getMediaUrl if available
      if (user?.profilePicture) {
        const processedUrl = getMediaUrl(user.profilePicture);
        console.log('Setting processed profile image URL:', processedUrl);
        setDisplayImage(processedUrl);
        imageSourceRef.current = processedUrl;

        // We'll handle loading state in the Image component
        // rather than here, to prevent image reloading on text input
      } else {
        const defaultAvatar = getDefaultAvatar();
        setDisplayImage(defaultAvatar);
        imageSourceRef.current =
          typeof defaultAvatar === 'string' ? defaultAvatar : null;
      }

      const currentUsername = user?.username || '';
      const currentBio = user?.bio || '';

      setUsername(currentUsername);
      setBio(currentBio);

      // Store initial values to check for changes later
      setInitialUsername(currentUsername);
      setInitialBio(currentBio);

      // Cleanup function
      return () => {
        clearImageTimeout();
      };
    }, [user?.profilePicture, user?.username, user?.bio, clearImageTimeout]) // Depend on user fields
  );

  // Handle back navigation safely
  const handleBackNavigation = useCallback(() => {
    try {
      // Try going back, otherwise navigate to a known route
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        // Platform-specific navigation for the web dashboard
        if (Platform.OS === 'web') {
          // For web, navigate to web-dashboard which is the root screen in web layout
          router.push('/web-dashboard');
        } else {
          // For native, use the app group
          router.push('/(app)/(stacks)/(tabs)');
        }
      }
    } catch (error) {
      console.log('Navigation error:', error);

      // Ultimate fallback: platform-specific navigation
      try {
        if (Platform.OS === 'web') {
          router.push('/web-dashboard');
        } else {
          router.push('/(app)/(stacks)/(tabs)');
        }
      } catch (fallbackError) {
        console.log('Final fallback navigation failed:', fallbackError);
      }
    }
  }, [navigation]);

  // --- Simplified Save Changes Logic (Text Only) ---
  const handleSaveChanges = useCallback(async () => {
    if (isSaving) return;

    // Validate username before submission
    if (!validateUsername(username)) {
      Alert.alert('Invalid Username', usernameError);
      return;
    }

    const usernameChanged = username !== initialUsername;
    const bioChanged = bio !== initialBio;

    // Only proceed if username or bio changed
    if (!usernameChanged && !bioChanged) {
      Alert.alert('No Changes', "You haven't made any changes to save.");
      return;
    }

    setIsSaving(true);

    try {
      const textUpdatePayload: { username?: string; bio?: string } = {};
      if (usernameChanged) textUpdatePayload.username = username;
      if (bioChanged) textUpdatePayload.bio = bio;

      console.log(
        'Attempting to update profile text fields:',
        textUpdatePayload
      );
      const updatedUserProfile =
        await userService.updateUserProfile(textUpdatePayload);
      console.log('Profile text update successful:', updatedUserProfile);

      // Update Auth Context with the result from the text update
      setAuthState((prevState) => {
        const baseUser: User = prevState.user || defaultUser;
        const newUserState: User = {
          ...baseUser,
          ...updatedUserProfile, // Spread the updated fields
          onboardingComplete: true,
        };
        // Basic validation
        if (!newUserState.id || !newUserState.email || !newUserState.username) {
          console.error(
            'Critical user information missing after update merge:',
            newUserState
          );
          return prevState;
        }
        console.log('Updated AuthContext user data:', newUserState);
        return { ...prevState, user: newUserState };
      });

      Alert.alert('Success', 'Profile updated successfully!');

      // Navigate after successful update - safely with platform-specific routes
      try {
        if (updatedUserProfile?.id) {
          // Platform-specific navigation after save
          if (Platform.OS === 'web') {
            // For web, navigate to web-dashboard
            navigation.getParent()?.navigate('web-dashboard' as any);
          } else {
            // For native, navigate to the app group
            navigation.getParent()?.navigate('/(app)' as any);
          }
        } else {
          console.error('User ID not found after profile update');
          router.back();
        }
      } catch (navError) {
        console.error('Navigation error after save:', navError);
        // Try a basic fallback with platform-specific routes
        try {
          if (Platform.OS === 'web') {
            router.push('/web-dashboard');
          } else {
            router.push('/(app)/(stacks)/(tabs)');
          }
        } catch (e) {
          console.error('Even basic navigation failed:', e);
        }
      }
    } catch (saveError: any) {
      console.error('Failed to save profile changes:', saveError);
      const errorMessage =
        saveError?.response?.data?.error ||
        saveError?.message ||
        'Failed to save profile. Please try again.';

      // Check for specific username error
      if (errorMessage.includes('Username already taken')) {
        setUsernameError('Username already taken');
        Alert.alert(
          'Save Failed',
          'This username is already taken. Please choose a different one.'
        );
      } else {
        Alert.alert('Save Failed', errorMessage);
      }
    } finally {
      setIsSaving(false);
    }
  }, [
    isSaving,
    username,
    bio,
    initialUsername,
    initialBio,
    setAuthState,
    navigation,
    usernameError,
    validateUsername,
  ]);

  // --- Add Save Button to Header ---
  useLayoutEffect(() => {
    // Determine if username is valid for save button enabling
    const isValidUsername = username.trim() !== '' && !usernameError;

    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={handleSaveChanges}
          disabled={isSaving || !isValidUsername}
          style={[styles.saveButton, !isValidUsername && { opacity: 0.5 }]}
        >
          {isSaving ? (
            <ActivityIndicator
              size="small"
              color={isDark ? '#FFFFFF' : '#000000'}
            /> // Themed indicator
          ) : (
            <Text style={styles.saveButtonText}>Save</Text>
          )}
        </TouchableOpacity>
      ),
      // Ensure header is shown and styled correctly
      headerShown: true,
      headerTitle: 'Edit Profile',
      // Apply theme to header
      headerStyle: { backgroundColor: isDark ? '#0d0d0d' : '#ffffff' },
      headerTitleStyle: {
        color: isDark ? '#ffffff' : '#000000',
        fontWeight: '600',
      },
      headerTintColor: isDark ? '#ffffff' : '#000000', // Color for back button arrow
      headerLeft: () => (
        <TouchableOpacity
          onPress={handleBackNavigation}
          style={{ marginLeft: 10 }}
        >
          <Text style={{ fontSize: 24, color: isDark ? '#ffffff' : '#000000' }}>
            ←
          </Text>
        </TouchableOpacity>
      ),
    });
    // Update dependency array
  }, [
    navigation,
    isSaving,
    username,
    bio,
    isDark,
    usernameError,
    handleSaveChanges,
    handleBackNavigation,
  ]);

  // Create styles
  const styles = useMemo(() => createStyles(isDark), [isDark]);

  // Use imageSourceRef for stability (won't change during text input)
  const imageSource = imageSourceRef.current || getDefaultAvatar();

  // Profile image rendering with error fallback
  const profileImageDisplay = useMemo(
    () => (
      <View style={styles.imageContainer}>
        <Image
          source={
            typeof imageSource === 'string' ? { uri: imageSource } : imageSource
          }
          style={styles.profileImage}
          resizeMode="cover"
          onLoadStart={handleImageLoadStart}
          onLoadEnd={handleImageLoadEnd}
          onError={handleImageError}
          defaultSource={getDefaultAvatar()} // Add fallback default source
        />
        {isImageLoading && (
          <ActivityIndicator
            size="large"
            color={isDark ? '#FFFFFF' : '#000000'}
            style={{ position: 'absolute' }}
          />
        )}
      </View>
    ),
    [
      imageSource,
      styles.imageContainer,
      styles.profileImage,
      handleImageLoadStart,
      handleImageLoadEnd,
      handleImageError,
      isImageLoading,
      isDark,
    ]
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.contentWrapper}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {/* Profile Image - Memoized to prevent re-renders */}
            {profileImageDisplay}

            {/* Username Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Username</Text>
              <TextInput
                style={[styles.input, usernameError ? styles.inputError : null]}
                value={username}
                onChangeText={handleUsernameChange}
                placeholder="Enter your username"
                placeholderTextColor={isDark ? '#666666' : '#999999'}
                autoCapitalize="none"
                editable={!isSaving}
              />
              {usernameError ? (
                <Text style={styles.errorText}>{usernameError}</Text>
              ) : null}
            </View>

            {/* Bio Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Bio</Text>
              <TextInput
                style={[styles.input, styles.bioInput]}
                value={bio}
                onChangeText={setBio}
                placeholder="Tell us about yourself"
                placeholderTextColor={isDark ? '#666666' : '#999999'}
                multiline
                numberOfLines={4}
                maxLength={150}
                editable={!isSaving}
              />
              <Text style={styles.charCount}>{bio.length} / 150</Text>
            </View>

            {/* Loading Overlay - Reuse for Saving */}
            {isSaving ? (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator
                  size="large"
                  color={isDark ? '#FFFFFF' : '#000000'}
                />
                <Text style={styles.loadingText}>Saving...</Text>
              </View>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
};

// Make styles a function that accepts theme state
const createStyles = (isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#0d0d0d' : '#ffffff', // Use themed background
      alignItems: 'center', // Center the contentWrapper on web
    },
    contentWrapper: {
      flex: 1,
      width: '100%',
      ...(Platform.OS === 'web' && {
        // Apply maxWidth only on web
        maxWidth: 900,
      }),
    },
    // Removed header style, now handled by navigation options
    saveButton: {
      marginRight: 15,
      paddingVertical: 5,
      paddingHorizontal: 10,
    },
    saveButtonText: {
      color: isDark ? '#ffffff' : '#000000', // Match header tint color
      fontSize: 16,
      fontWeight: '600',
    },
    scrollContent: {
      flexGrow: 1, // Allow content to grow
      alignItems: 'center', // Center items horizontally
      paddingTop: 20, // Add some padding at the top
      paddingBottom: 50, // Add padding at the bottom
      paddingHorizontal: 20, // Add horizontal padding
    },
    imageContainer: {
      width: width * 0.95, // Keep the original width or adjust as needed
      height: width * 0.95 * (14 / 9), // Calculate height for 14:9 ratio based on width
      borderRadius: 10,
      overflow: 'hidden', // Enable overflow hidden for proper image containment
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: isDark ? '#2a2a2a' : '#e0e0e0', // Themed background
      position: 'relative',
      marginBottom: 20,
    },
    // Added Input Styles
    inputContainer: {
      width: '100%', // Take full width
      marginBottom: 20,
    },
    label: {
      color: isDark ? '#e0e0e0' : '#333333', // Themed label color
      fontSize: 14,
      fontWeight: '600',
      marginBottom: 8,
    },
    input: {
      backgroundColor: isDark ? '#1d1d1d' : '#f0f0f0', // Themed input background
      color: isDark ? '#ffffff' : '#000000', // Themed input text color
      borderRadius: 8,
      paddingHorizontal: 15,
      paddingVertical: 12,
      fontSize: 16,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#ccc', // Themed border color
    },
    inputError: {
      borderColor: '#ff3b30', // Error color - red
      borderWidth: 1,
    },
    errorText: {
      color: '#ff3b30', // Error color - red
      fontSize: 12,
      marginTop: 4,
    },
    bioInput: {
      height: 100, // Fixed height for bio
      textAlignVertical: 'top', // Align text to top for multiline
    },
    charCount: {
      color: isDark ? '#a0a0a0' : '#666666', // Themed char count color
      fontSize: 12,
      textAlign: 'right',
      marginTop: 4,
    },
    // --- End Input Styles ---
    profileImage: {
      // Use percentage dimensions to ensure it fits properly within the container
      width: '100%',
      height: '100%',
      // Add a background color to make image placeholder visible
      backgroundColor: isDark ? '#3a3a3a' : '#f0f0f0',
    },
    editIconOverlay: {
      // Keep style definition even if unused for now
      position: 'absolute',
      bottom: 10,
      right: 10,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      padding: 8,
      borderRadius: 20,
    },
    loadingOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 10,
    },
    loadingText: {
      color: isDark ? '#FFFFFF' : '#000000', // Themed loading text color
      marginTop: 10,
      fontSize: 16,
    },
  });

export default EditProfileScreen;

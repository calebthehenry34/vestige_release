import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Keyboard,
  ActivityIndicator,
  Modal,
} from "react-native";
// Replace useNavigation with useRouter from Expo Router
import { Href, useRouter } from "expo-router";

import { useAuth } from "../../context/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Define the brand purple color from the logo
const PURPLE_ACCENT = "#906EF0";

// Simple Checkbox Component using TouchableOpacity
const CustomCheckbox = ({
  value,
  onValueChange,
}: {
  value: boolean;
  onValueChange: (newValue: boolean) => void;
}) => (
  <TouchableOpacity
    style={[styles.checkboxBase, value && styles.checkboxChecked]}
    onPress={() => onValueChange(!value)}
  >
    {value && <Ionicons name="checkmark" size={16} color="white" />}
  </TouchableOpacity>
);

// Saved profile interface
interface SavedProfile {
  id: string;
  username: string;
  displayName?: string;
  email: string;
  profilePicture?: string;
  expiresAt: number; // Timestamp when the profile should expire
}

const LoginScreen = () => {
  // Use Expo Router"s useRouter hook
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("official@vestige.com");
  const [password, setPassword] = useState("test123");
  const [showPassword, setShowPassword] = useState(false);
  // State to track input focus
  const [focusedInput, setFocusedInput] = useState<string | null>(null);
  const [keepMeSignedIn, setKeepMeSignedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showLoadingOverlay, setShowLoadingOverlay] = useState(false);
  const [loginError, setLoginError] = useState(""); // Renamed error state
  const [selectedProfile, setSelectedProfile] = useState<SavedProfile | null>(
    null
  );

  // Load saved profiles on component mount
  useEffect(() => {
    // Load saved profiles from storage
    const loadSavedProfiles = async () => {
      try {
        const savedProfilesJson = await AsyncStorage.getItem("savedProfiles");
        if (savedProfilesJson) {
          const profiles: SavedProfile[] = JSON.parse(savedProfilesJson);

          // Filter out expired profiles (older than 7 days)
          const now = Date.now();
          const validProfiles = profiles.filter(
            (profile) => profile.expiresAt > now
          );

          // If profiles were filtered out (expired), update storage
          if (validProfiles.length < profiles.length) {
            await AsyncStorage.setItem(
              "savedProfiles",
              JSON.stringify(validProfiles)
            );
          }
        }
      } catch (error) {
        console.log("Error loading saved profiles:", error);
      }
    };
    loadSavedProfiles();
  }, []);

  // Save profile to storage
  const saveProfile = async (user: any) => {
    try {
      // Create expiration date (7 days from now)
      const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;

      const profile: SavedProfile = {
        id: user.id,
        username: user.username || "user",
        displayName: user.displayName,
        email: user.email,
        profilePicture: user.profilePicture,
        expiresAt,
      };

      // Get existing profiles
      const savedProfilesJson = await AsyncStorage.getItem("savedProfiles");
      let profiles: SavedProfile[] = savedProfilesJson
        ? JSON.parse(savedProfilesJson)
        : [];

      // Remove any existing profile with the same ID
      profiles = profiles.filter((p) => p.id !== profile.id);

      // Add the new profile
      profiles.push(profile);

      // Save back to storage
      await AsyncStorage.setItem("savedProfiles", JSON.stringify(profiles));
    } catch (error) {
      console.log("Error saving profile:", error);
    }
  };

  // Handle profile selection
  const handleProfileSelect = (profile: SavedProfile) => {
    setSelectedProfile(profile);
    setEmail(profile.email);
    // No need to set password as we"ll use a different login method
  };

  // Handle login with credential (one-click)
  const handleCredentialLogin = async (profile: SavedProfile) => {
    setIsLoading(true);
    setShowLoadingOverlay(true);
    setLoginError("");

    try {
      // This would need to be implemented in your auth service
      // You might need a special token-based or session-based login
      await login(profile.email, ""); // Pass a flag to indicate credential login

      router.replace("/(app)/(web)/admin-dashboard");
      // setIsLoading(false);
      // setShowLoadingOverlay(false);
      // setTimeout(() => {
      //   setTimeout(() => {
      //   }, 500);
      // }, 1000);
    } catch (err: any) {
      setLoginError("Saved login expired. Please log in with your password.");
      setSelectedProfile(null);
    } finally {
      setIsLoading(false);
      setShowLoadingOverlay(false);
    }
  };

  // Track consecutive failed login attempts
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [lastAttemptTime, setLastAttemptTime] = useState<number | null>(null);

  // Rate limiting enforcement
  useEffect(() => {
    // Check if we need to enforce a rate limit (3+ failed attempts)
    if (failedAttempts >= 3) {
      setIsRateLimited(true);

      // Set a timer to clear the rate limit after a delay
      // Scale the delay based on number of failed attempts (exponential backoff)
      const delayMs = Math.min(2000 * Math.pow(2, failedAttempts - 3), 30000); // Max 30 seconds

      const timerId = setTimeout(() => {
        setIsRateLimited(false);
      }, delayMs);

      return () => clearTimeout(timerId);
    }
  }, [failedAttempts]);

  // Reset failed attempts after successful login or after 1 hour
  useEffect(() => {
    if (lastAttemptTime) {
      const ONE_HOUR = 60 * 60 * 1000;
      const resetTimer = setTimeout(() => {
        setFailedAttempts(0);
        setLastAttemptTime(null);
      }, ONE_HOUR);

      return () => clearTimeout(resetTimer);
    }
  }, [lastAttemptTime]);

  const handleLogin = async () => {
    Keyboard.dismiss();

    // Prevent login if rate limited
    if (isRateLimited) {
      const remainingTimeMs = Math.min(
        2000 * Math.pow(2, failedAttempts - 3),
        30000
      );
      const remainingSecs = Math.ceil(remainingTimeMs / 1000);
      setLoginError(
        `Too many failed attempts. Please try again in ${remainingSecs} seconds.`
      );
      return;
    }

    // Update last attempt time for rate limit calculations
    setLastAttemptTime(Date.now());

    // Check if we"re using a saved profile for one-click login
    if (selectedProfile) {
      await handleCredentialLogin(selectedProfile);
      return;
    }

    // Enhanced validation of inputs
    if (!email || !password) {
      setLoginError("Please enter both email and password.");
      return;
    }

    // Simple email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setLoginError("Please enter a valid email address.");
      return;
    }

    // Sanitize inputs - trim whitespace
    const sanitizedEmail = email.trim();

    setLoginError("");
    setIsLoading(true);

    // Show the loading overlay
    setShowLoadingOverlay(true);

    try {
      // Use the actual login function from AuthContext
      const user = await login(sanitizedEmail, password);

      // Reset failed attempts counter on success
      setFailedAttempts(0);

      // If keep me signed in is checked, save the profile
      if (keepMeSignedIn && user) {
        await saveProfile(user);
      }
      router.replace("/(app)/(stacks)/(tabs)");
      // router.replace("/(app)/web-dashboard");

      // Navigate to web dashboard after successful login
      // We use a slight delay to allow time for user data to load
      // setTimeout(() => {

      //   // After navigation, hide the loading overlay with a delay
      //   setTimeout(() => {
      //     setIsLoading(false);
      //     setShowLoadingOverlay(false);
      //   }, 500);
      // }, 1000);
    } catch (err: any) {
      // Increment failed attempts counter
      setFailedAttempts((prev) => prev + 1);
      // Generic error message for security
      setLoginError("Invalid email or password. Please try again.");
    } finally {
      setIsLoading(false);
      setShowLoadingOverlay(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      {/* Loading Overlay */}
      <Modal
        visible={showLoadingOverlay}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.overlayContainer}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color="#FFFFFF" />
            <Text style={styles.loadingText}>Logging in...</Text>
            <Text style={styles.loadingSubText}>
              Please wait while we prepare your account
            </Text>
          </View>
        </View>
      </Modal>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.cardContainer}>
          {/* Logo Header */}
          <View style={styles.logoContainer}>
            <BlurView intensity={20} style={styles.blurContainer} tint="dark">
              <Image
                source={require("../../../assets/logov.png")}
                style={styles.logo}
                resizeMode="contain"
              />
            </BlurView>
          </View>

          {/* Form */}
          <View style={styles.formContainer}>
            <Text style={styles.label}>Email Address</Text>
            <View
              style={[
                styles.inputContainer,
                focusedInput === "email" ? styles.inputFocused : null,
              ]}
            >
              <TextInput
                style={styles.textInput}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (loginError) setLoginError("");
                }}
                placeholder="hello@example.com"
                placeholderTextColor="#666666" // Medium gray
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                onFocus={() => setFocusedInput("email")}
                onBlur={() => setFocusedInput(null)}
              />
            </View>

            <Text style={styles.label}>Password</Text>
            <View
              style={[
                styles.passwordInputContainer,
                focusedInput === "password" ? styles.inputFocused : null,
              ]}
            >
              <TextInput
                style={styles.passwordInput}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (loginError) setLoginError("");
                }}
                placeholder="**********"
                placeholderTextColor="#666666" // Medium gray
                secureTextEntry={!showPassword}
                autoComplete="password"
                onFocus={() => setFocusedInput("password")}
                onBlur={() => setFocusedInput(null)}
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color="#AAAAAA" // Light gray
                />
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.forgotPasswordButton}
              onPress={() =>
                router.push("/(auth)/?screen=forgot-password" as Href)
              }
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            <View style={styles.checkboxRow}>
              <CustomCheckbox
                value={keepMeSignedIn}
                onValueChange={setKeepMeSignedIn}
              />
              <Text style={styles.checkboxLabel}>Keep me signed in</Text>
            </View>

            {loginError ? (
              <Text style={styles.errorText}>{loginError}</Text>
            ) : null}

            {/* White Login Button with Black Text */}
            <TouchableOpacity
              style={[styles.button, styles.loginButton]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#000000" />
              ) : (
                <Text style={styles.loginButtonText}>Login</Text>
              )}
            </TouchableOpacity>

            {/* White Create Account Button - Direct file-based routing */}
            <TouchableOpacity
              style={[styles.button, styles.createAccountButton]}
              onPress={() => {
                console.log(
                  "Create account button pressed - using direct file route"
                );
                // Use direct file-based routing (matches our new register.tsx file)
                router.push("/(auth)/register");
              }}
            >
              <Text style={styles.createAccountButtonText}>
                Create an account
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

// Get screen dimensions for responsive sizing
const maxCardWidth = 450; // Maximum width of the card on larger screens

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000", // Black background
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center", // Center content vertically
    alignItems: "center", // Center content horizontally
    paddingHorizontal: 16,
    paddingVertical: 40,
  },
  cardContainer: {
    width: "100%",
    maxWidth: maxCardWidth,
    backgroundColor: "#121212", // Slightly lighter black for card
    borderRadius: 16,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.44,
    shadowRadius: 10.32,
    elevation: 16,
  },
  logoContainer: {
    marginBottom: 40,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  blurContainer: {
    padding: 30,
    borderRadius: 15,
    overflow: "hidden",
    backgroundColor: "rgba(40, 40, 40, 0.7)",
  },
  logo: {
    width: 150,
    height: 45,
  },
  formContainer: {
    width: "100%",
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#E5E5E5", // Light gray for dark theme
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#1A1A1A", // Dark gray for input background
    borderWidth: 1,
    borderColor: "#333333", // Slightly lighter border
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#FFFFFF", // White text
    marginBottom: 16,
  },
  inputContainer: {
    backgroundColor: "#1A1A1A", // Dark gray for input background
    borderWidth: 1,
    borderColor: "#333333", // Slightly lighter border
    borderRadius: 8,
    marginBottom: 16,
  },
  textInput: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#FFFFFF", // White text
  },
  inputFocused: {
    borderColor: PURPLE_ACCENT, // Use our brand color
    borderWidth: 2,
    // Remove background change
  },
  passwordInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1A1A1A", // Dark gray for input background
    borderWidth: 1,
    borderColor: "#333333", // Slightly lighter border
    borderRadius: 8,
    marginBottom: 8,
  },

  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#FFFFFF",
  },
  eyeIcon: {
    padding: 12,
  },
  forgotPasswordButton: {
    alignSelf: "flex-end",
    marginBottom: 24,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: "#CCCCCC", // Light gray text
    fontWeight: "500",
    // fontFamily: "Roobert-Medium",
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  checkboxBase: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#666666", // Medium gray
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
    backgroundColor: "#1A1A1A", // Dark gray background
  },
  checkboxChecked: {
    backgroundColor: "#FFFFFF", // White background when checked
    borderColor: "#FFFFFF", // White border when checked
  },
  checkboxLabel: {
    fontSize: 14,
    color: "#CCCCCC", // Light gray text
    // fontFamily: "Roobert-Regular",
  },
  button: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  loginButton: {
    backgroundColor: "#FFFFFF", // White background
    marginBottom: 24,
  },
  loginButtonText: {
    color: "#000000", // Black text
    fontSize: 16,
    fontWeight: "600",
    // fontFamily: "Roobert-Bold",
  },
  createAccountButton: {
    backgroundColor: "#121212", // White background
    marginBottom: 0,
  },
  createAccountButtonText: {
    color: "#f1f1f2", // Black text
    fontSize: 15,
    fontWeight: "400",
    // fontFamily: "Roobert-Bold",
  },
  errorText: {
    color: "#FF6B6B", // Red for dark theme
    fontSize: 14,
    marginBottom: 16,
    textAlign: "center",
    // fontFamily: "Roobert-Regular",
  },
  overlayContainer: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingCard: {
    backgroundColor: "#333333",
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.5,
    shadowRadius: 13,
    elevation: 20,
    minWidth: 200,
  },
  loadingText: {
    color: "#FFFFFF",
    marginTop: 16,
    fontSize: 16,
    fontWeight: "500",
  },
  loadingSubText: {
    color: "#AAAAAA",
    marginTop: 8,
    fontSize: 14,
    fontWeight: "400",
    textAlign: "center",
  },
});

export default LoginScreen;

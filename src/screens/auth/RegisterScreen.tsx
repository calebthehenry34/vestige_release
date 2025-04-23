import React, { useState, useEffect, useRef } from "react";
import { Animated } from "react-native";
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
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BlurView } from "expo-blur";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import validationService from "../../services/validationService";

const RegisterScreen = () => {
  const router = useRouter();
  // Get setState from useAuth to manage isVerificationPending
  const { signup, setState: setAuthState } = useAuth();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState(""); // Added confirm password state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false); // Added state for confirm password visibility
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(""); // General error
  const [errors, setErrors] = useState<{
    firstName?: string;
    lastName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  // State to track input focus
  const [focusedInput, setFocusedInput] = useState<string | null>(null);

  // State for registration rate limiting
  const [registrationAttempts, setRegistrationAttempts] = useState(0);
  const [lastRegistrationTime, setLastRegistrationTime] = useState<
    number | null
  >(null);
  const [isRateLimited, setIsRateLimited] = useState(false);

  // Apply rate limiting for registration
  useEffect(() => {
    // Check if we need to enforce a rate limit after multiple attempts
    if (registrationAttempts >= 3) {
      setIsRateLimited(true);

      // Exponential backoff for rate limiting
      const delayMs = Math.min(
        3000 * Math.pow(2, registrationAttempts - 3),
        60000
      ); // Max 1 minute

      const timerId = setTimeout(() => {
        setIsRateLimited(false);
      }, delayMs);

      return () => clearTimeout(timerId);
    }
  }, [registrationAttempts]);

  // Reset registration attempts after 2 hours
  useEffect(() => {
    if (lastRegistrationTime) {
      const TWO_HOURS = 2 * 60 * 60 * 1000;
      const resetTimer = setTimeout(() => {
        setRegistrationAttempts(0);
        setLastRegistrationTime(null);
      }, TWO_HOURS);

      return () => clearTimeout(resetTimer);
    }
  }, [lastRegistrationTime]);

  // Animation value for password requirements panel
  const requirementsAnimation = useRef(new Animated.Value(0)).current;

  // Show/hide password requirements with animation
  useEffect(() => {
    if (focusedInput === "password") {
      Animated.timing(requirementsAnimation, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
      }).start();
    } else {
      Animated.timing(requirementsAnimation, {
        toValue: 0,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }
  }, [focusedInput, requirementsAnimation]);

  // Password requirements state
  const [passwordRequirements, setPasswordRequirements] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false,
  });

  // Update password requirements when password changes
  useEffect(() => {
    setPasswordRequirements({
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
    });
  }, [password]);

  // Enhanced form validation
  const validateForm = () => {
    const newErrors: {
      firstName?: string;
      lastName?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
    } = {};

    // Name validation - check for empty values and length constraints
    if (!firstName.trim()) {
      newErrors.firstName = "First name is required.";
    } else if (firstName.trim().length > 50) {
      newErrors.firstName = "First name must be less than 50 characters.";
    }

    if (!lastName.trim()) {
      newErrors.lastName = "Last name is required.";
    } else if (lastName.trim().length > 50) {
      newErrors.lastName = "Last name must be less than 50 characters.";
    }

    // Email validation with more robust regex
    if (!email.trim()) {
      newErrors.email = "Email is required.";
    } else {
      // More comprehensive email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        newErrors.email = "Please enter a valid email address.";
      }
    }

    // Password validation using validation service
    const passwordValidation = validationService.validatePassword(password);
    if (!passwordValidation.isValid) {
      newErrors.password = passwordValidation.message;
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Removed registrationSuccess state and useEffect for delayed navigation
  const registeredEmail = useRef<string>("");

  const handleRegister = async () => {
    Keyboard.dismiss();

    // Check for rate limiting
    if (isRateLimited) {
      const delayMs = Math.min(
        3000 * Math.pow(2, registrationAttempts - 3),
        60000
      );
      const delaySecs = Math.ceil(delayMs / 1000);
      setError(
        `Too many registration attempts. Please try again in ${delaySecs} seconds.`
      );
      return;
    }

    // Form validation
    if (!validateForm()) {
      // Increment attempt counter (even for validation failures to prevent brute forcing)
      setRegistrationAttempts((prev) => prev + 1);
      setLastRegistrationTime(Date.now());
      return;
    }

    // Clear general error if validation passes
    setError("");
    setIsLoading(true);

    // Sanitize inputs
    const sanitizedFirstName = firstName.trim();
    const sanitizedLastName = lastName.trim();
    const sanitizedEmail = email.trim().toLowerCase(); // Normalize email to lowercase

    try {
      // Combine first and last name for the signup method
      const fullName = `${sanitizedFirstName} ${sanitizedLastName}`;

      // Pass required fields to signup (empty username since it's handled in onboarding)
      await signup(sanitizedEmail, password, fullName, "");

      // Reset attempt counter on success
      setRegistrationAttempts(0);

      // Store email in AsyncStorage to be used by VerificationScreen
      try {
        await AsyncStorage.setItem("pendingVerificationEmail", sanitizedEmail);
      } catch (storageError) {
        console.log("Failed to store email for verification:", storageError);
        // Continue anyway, as the session might still have the email
      }

      // Store email for navigation in the success handler
      registeredEmail.current = sanitizedEmail;

      // If signup completes without error (e.g., verification disabled), navigate immediately

      // Navigate to the main app area or onboarding if needed
      router.replace("/(app)"); // Or potentially '/(onboarding)/'
    } catch (err: any) {
      // Increment attempt counter on failure
      setRegistrationAttempts((prev) => prev + 1);
      setLastRegistrationTime(Date.now());

      // If we get an error, handle it appropriately
      console.log("Registration error:", err);

      // Check if the error message indicates email verification is required
      if (err.message && err.message.includes("Email verification required")) {
        // This is the expected flow for email verification

        // Set the verification pending flag in AuthContext state
        setAuthState((prev) => ({ ...prev, isVerificationPending: true }));
        try {
          await AsyncStorage.setItem(
            "pendingVerificationEmail",
            sanitizedEmail
          );
        } catch (storageError) {}

        // Store the email just in case the target screen needs it (though it might refetch)
        registeredEmail.current = sanitizedEmail;

        // No Alert, navigate directly to the post-signup screen

        router.replace("/(auth)/post-signup-verification");
      } else if (err.message && err.message.includes("already exists")) {
        // Provide a generic error for security (avoid confirming account existence)
        setError(
          "Registration failed. Please check your information and try again."
        );
        setAuthState((prev) => ({ ...prev, isVerificationPending: false }));
      } else {
        // Other error - display a generic message for security
        setError("Registration failed. Please try again later.");
        setAuthState((prev) => ({ ...prev, isVerificationPending: false })); // Reset flag on other errors
      }
    } finally {
      // Ensure loading indicator stops in all cases, regardless of success or error type
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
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

          {/* Title */}
          <View style={styles.headerContainer}>
            <Text style={styles.title}>Create an account</Text>
          </View>

          {/* Form */}
          <View style={styles.formContainer}>
            <Text style={styles.label}>First Name</Text>
            <View
              style={[
                styles.inputContainer,
                errors.firstName ? styles.inputError : null,
                focusedInput === "firstName" ? styles.inputFocused : null,
              ]}
            >
              <TextInput
                style={styles.textInput}
                value={firstName}
                onChangeText={(text) => {
                  setFirstName(text);
                  if (errors.firstName)
                    setErrors((prev) => ({ ...prev, firstName: undefined }));
                }}
                placeholder="John"
                placeholderTextColor="#666666" // Medium gray to match login screen
                autoCapitalize="words"
                autoComplete="given-name"
                onFocus={() => setFocusedInput("firstName")}
                onBlur={() => setFocusedInput(null)}
              />
            </View>
            {errors.firstName && (
              <Text style={styles.errorTextInline}>{errors.firstName}</Text>
            )}

            <Text style={styles.label}>Last Name</Text>
            <View
              style={[
                styles.inputContainer,
                errors.lastName ? styles.inputError : null,
                focusedInput === "lastName" ? styles.inputFocused : null,
              ]}
            >
              <TextInput
                style={styles.textInput}
                value={lastName}
                onChangeText={(text) => {
                  setLastName(text);
                  if (errors.lastName)
                    setErrors((prev) => ({ ...prev, lastName: undefined }));
                }}
                placeholder="Doe"
                placeholderTextColor="#666666" // Medium gray to match login screen
                autoCapitalize="words"
                autoComplete="family-name"
                onFocus={() => setFocusedInput("lastName")}
                onBlur={() => setFocusedInput(null)}
              />
            </View>
            {errors.lastName && (
              <Text style={styles.errorTextInline}>{errors.lastName}</Text>
            )}

            <Text style={styles.label}>Email Address</Text>
            <View
              style={[
                styles.inputContainer,
                errors.email ? styles.inputError : null,
                focusedInput === "email" ? styles.inputFocused : null,
              ]}
            >
              <TextInput
                style={styles.textInput}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (errors.email)
                    setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="hello@example.com"
                placeholderTextColor="#666666" // Medium gray to match login screen
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                onFocus={() => setFocusedInput("email")}
                onBlur={() => setFocusedInput(null)}
              />
            </View>
            {errors.email && (
              <Text style={styles.errorTextInline}>{errors.email}</Text>
            )}

            <Text style={styles.label}>Password</Text>
            <View
              style={[
                styles.passwordInputContainer,
                errors.password ? styles.inputError : null,
                focusedInput === "password" ? styles.inputFocused : null,
              ]}
            >
              <TextInput
                style={styles.passwordInput}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (errors.password)
                    setErrors((prev) => ({ ...prev, password: undefined }));
                }}
                placeholder="**********"
                placeholderTextColor="#666666" // Medium gray to match login screen
                secureTextEntry={!showPassword}
                autoComplete="new-password" // Use new-password for registration
                onFocus={() => setFocusedInput("password")}
                onBlur={() => setFocusedInput(null)}
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"} // Use outline icons to match login
                  size={20}
                  color="#AAAAAA" // Light gray to match login
                />
              </TouchableOpacity>
            </View>
            {errors.password && (
              <Text style={styles.errorTextInline}>{errors.password}</Text>
            )}

            {/* Password Requirements - Animated */}
            <Animated.View
              style={[
                styles.requirementsContainer,
                {
                  maxHeight: requirementsAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 200],
                  }),
                  opacity: requirementsAnimation,
                  overflow: "hidden",
                },
              ]}
            >
              <Text style={styles.requirementsTitle}>
                Password Requirements:
              </Text>
              <View style={styles.requirementRow}>
                <Ionicons
                  name={
                    passwordRequirements.length
                      ? "checkmark-circle"
                      : "ellipse-outline"
                  }
                  size={16}
                  color={passwordRequirements.length ? "#10B981" : "#AAAAAA"}
                />
                <Text
                  style={[
                    styles.requirementText,
                    passwordRequirements.length && styles.requirementMet,
                  ]}
                >
                  At least 8 characters
                </Text>
              </View>
              <View style={styles.requirementRow}>
                <Ionicons
                  name={
                    passwordRequirements.uppercase
                      ? "checkmark-circle"
                      : "ellipse-outline"
                  }
                  size={16}
                  color={passwordRequirements.uppercase ? "#10B981" : "#AAAAAA"}
                />
                <Text
                  style={[
                    styles.requirementText,
                    passwordRequirements.uppercase && styles.requirementMet,
                  ]}
                >
                  At least one uppercase letter
                </Text>
              </View>
              <View style={styles.requirementRow}>
                <Ionicons
                  name={
                    passwordRequirements.lowercase
                      ? "checkmark-circle"
                      : "ellipse-outline"
                  }
                  size={16}
                  color={passwordRequirements.lowercase ? "#10B981" : "#AAAAAA"}
                />
                <Text
                  style={[
                    styles.requirementText,
                    passwordRequirements.lowercase && styles.requirementMet,
                  ]}
                >
                  At least one lowercase letter
                </Text>
              </View>
              <View style={styles.requirementRow}>
                <Ionicons
                  name={
                    passwordRequirements.number
                      ? "checkmark-circle"
                      : "ellipse-outline"
                  }
                  size={16}
                  color={passwordRequirements.number ? "#10B981" : "#AAAAAA"}
                />
                <Text
                  style={[
                    styles.requirementText,
                    passwordRequirements.number && styles.requirementMet,
                  ]}
                >
                  At least one number
                </Text>
              </View>
              <View style={styles.requirementRow}>
                <Ionicons
                  name={
                    passwordRequirements.special
                      ? "checkmark-circle"
                      : "ellipse-outline"
                  }
                  size={16}
                  color={passwordRequirements.special ? "#10B981" : "#AAAAAA"}
                />
                <Text
                  style={[
                    styles.requirementText,
                    passwordRequirements.special && styles.requirementMet,
                  ]}
                >
                  At least one special character
                </Text>
              </View>
            </Animated.View>

            <Text style={styles.label}>Confirm Password</Text>
            <View
              style={[
                styles.passwordInputContainer,
                errors.confirmPassword ? styles.inputError : null,
                focusedInput === "confirmPassword" ? styles.inputFocused : null,
              ]}
            >
              <TextInput
                style={styles.passwordInput}
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  if (errors.confirmPassword)
                    setErrors((prev) => ({
                      ...prev,
                      confirmPassword: undefined,
                    }));
                }}
                placeholder="Re-enter your password"
                placeholderTextColor="#666666" // Medium gray to match login screen
                secureTextEntry={!showConfirmPassword}
                autoComplete="new-password" // Use new-password
                onFocus={() => setFocusedInput("confirmPassword")}
                onBlur={() => setFocusedInput(null)}
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                <Ionicons
                  name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} // Use outline icons to match login
                  size={20}
                  color="#AAAAAA" // Light gray to match login
                />
              </TouchableOpacity>
            </View>
            {errors.confirmPassword && (
              <Text style={styles.errorTextInline}>
                {errors.confirmPassword}
              </Text>
            )}

            <Text style={styles.disclaimerText}>
              By continuing, you agree to our{" "}
              <Text
                style={styles.linkText}
                onPress={() => console.log("Terms pressed")}
              >
                terms of service
              </Text>
              .
            </Text>

            {error ? (
              <Text style={styles.errorTextGeneral}>{error}</Text>
            ) : null}

            <TouchableOpacity
              style={[styles.button, styles.signupButton]}
              onPress={handleRegister}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.buttonText}>Sign up</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerPrompt}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push("/(auth)/")}>
              <Text style={styles.footerLink}>Sign in here</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

// Get screen dimensions for responsive sizing

const maxCardWidth = 450; // Maximum width of the card on larger screens

// Define the brand purple color
const PURPLE_ACCENT = "#906EF0";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000", // Dark background to match login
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
  headerContainer: {
    marginBottom: 20,
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFFFFF", // White text
    // fontFamily: 'Roobert-Bold',
  },
  formContainer: {
    width: "100%",
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#E5E5E5", // Light gray for dark theme
    marginBottom: 10, // Increased spacing
    marginTop: 10, // Added top margin for spacing between fields
    // fontFamily: 'Roobert-Medium',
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
    marginBottom: 8, // Increased spacing
    // fontFamily: 'Roobert-Regular',
  },
  inputContainer: {
    backgroundColor: "#1A1A1A", // Dark gray for input background
    borderWidth: 1,
    borderColor: "#333333", // Slightly lighter border
    borderRadius: 8,
    marginBottom: 8, // Increased spacing
  },
  textInput: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#FFFFFF", // White text
  },
  inputError: {
    borderColor: "#FF6B6B", // red color for errors
  },
  passwordInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1A1A1A", // Dark gray for input background
    borderWidth: 1,
    borderColor: "#333333", // Slightly lighter border
    borderRadius: 8,
    marginBottom: 8, // Increased spacing
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#FFFFFF", // White text
    // fontFamily: 'Roobert-Regular',
  },
  eyeIcon: {
    padding: 12,
  },
  disclaimerText: {
    fontSize: 14,
    color: "#CCCCCC", // Light gray text for dark theme
    marginTop: 16, // Space above disclaimer
    marginBottom: 24,
    textAlign: "center",
    // fontFamily: 'Roobert-Regular',
  },
  linkText: {
    color: "#60A5FA", // Light blue for dark theme
    fontWeight: "500",
    // fontFamily: 'Roobert-Medium',
  },
  button: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  signupButton: {
    backgroundColor: "#FFFFFF", // White button
    marginBottom: 24,
  },
  buttonText: {
    color: "#000000", // Black text on white button
    fontSize: 16,
    fontWeight: "600",
    // fontFamily: 'Roobert-Bold',
  },
  footer: {
    marginTop: 20,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  footerPrompt: {
    fontSize: 14,
    color: "#CCCCCC", // Light gray text for dark theme
    // fontFamily: 'Roobert-Regular',
  },
  footerLink: {
    fontSize: 14,
    color: "#60A5FA", // Light blue for dark theme
    fontWeight: "500",
    marginLeft: 4,
    // fontFamily: 'Roobert-Medium',
  },
  errorTextInline: {
    color: "#FF6B6B", // Red for dark theme
    fontSize: 12,
    marginTop: 4, // Space below input
    marginBottom: 16, // Increased space before next label
    // fontFamily: 'Roobert-Regular',
  },
  errorTextGeneral: {
    color: "#FF6B6B", // Red for dark theme
    fontSize: 14,
    marginBottom: 16,
    textAlign: "center",
    // fontFamily: 'Roobert-Regular',
  },
  // Purple focus state for inputs
  inputFocused: {
    borderColor: PURPLE_ACCENT,
    borderWidth: 2,
  },
  // Password requirements styles
  requirementsContainer: {
    backgroundColor: "#1A1A1A",
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  requirementsTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 8,
  },
  requirementRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  requirementText: {
    color: "#AAAAAA",
    fontSize: 12,
    marginLeft: 8,
  },
  requirementMet: {
    color: "#10B981", // Green color for met requirements
  },
});

export default RegisterScreen;

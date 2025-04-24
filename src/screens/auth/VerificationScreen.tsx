import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Linking,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../../services/supabaseClient";
import { useAuth } from "../../context/AuthContext";

const VerificationScreen = () => {
  const router = useRouter();
  const [verificationCode, setVerificationCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);

  // Store the email from AsyncStorage
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    console.log("VerificationScreen Mounted");

    // Fetch the email stored during registration
    const fetchStoredEmail = async () => {
      try {
        const storedEmail = await AsyncStorage.getItem(
          "pendingVerificationEmail"
        );
        if (storedEmail) {
          console.log("Found stored email for verification:", storedEmail);
          setUserEmail(storedEmail);
        } else {
          console.log("No stored email found, trying to get from session");
          // Try to get email from Supabase session as fallback
          const { data: sessionData } = await supabase.auth.getSession();
          const sessionEmail = sessionData?.session?.user?.email;

          if (sessionEmail) {
            console.log("Using email from session:", sessionEmail);
            setUserEmail(sessionEmail);
          } else {
            console.warn("No email found for verification");
          }
        }
      } catch (error) {
        console.error("Error retrieving stored email:", error);
      }
    };

    fetchStoredEmail();
  }, []);

  // Import necessary dependencies
  const { signup } = useAuth();

  const handleVerifyCode = async () => {
    if (!verificationCode.trim()) {
      setError("Please enter the verification code");
      return;
    }

    if (!userEmail) {
      setError("No email found. Please try registering again.");
      return;
    }

    setIsVerifying(true);
    setError("");

    try {
      console.log(
        `Attempting to verify email ${userEmail} with code ${verificationCode}`
      );

      // Try first as signup OTP verification
      const { data, error } = await supabase.auth.verifyOtp({
        email: userEmail,
        token: verificationCode,
        type: "signup",
      });

      // If there's an error, log it but continue (might be a configuration issue)
      if (error) {
        console.warn("OTP verification error:", error.message);

        // Try with email_change type as a fallback
        try {
          const { error: linkError } = await supabase.auth.verifyOtp({
            email: userEmail,
            token: verificationCode,
            type: "email_change", // Using valid type
          });

          if (linkError) throw linkError;
        } catch (linkErr: any) {
          console.error("Email verification failed:", linkErr.message);
          throw new Error(
            linkErr.message || "Verification failed with both methods"
          );
        }
      }

      // Clean up the stored email after successful verification
      try {
        await AsyncStorage.removeItem("pendingVerificationEmail");
        console.log("Cleaned up stored verification email");
      } catch (cleanupError) {
        console.error("Error cleaning up stored email:", cleanupError);
      }

      setVerified(true);
      console.log("Email verification successful:", data);
    } catch (error: any) {
      console.error("Verification error:", error);
      setError(error.message || "Failed to verify email. Please try again.");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    if (!userEmail) {
      setError("No email found. Please try registering again.");
      return;
    }

    setIsResending(true);
    setError("");

    try {
      console.log(`Attempting to resend verification email to ${userEmail}`);

      // Try first with signup type
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: userEmail,
      });

      if (error) {
        console.warn("Error resending signup verification:", error.message);

        // Try alternative approach - just alert them to check their email or try again
        console.log(
          "Signup resend failed, but this might be expected if the email was already sent"
        );

        // Just show an alert anyway - the email might have been sent already
        Alert.alert(
          "Check Your Email",
          `A verification email was previously sent to ${userEmail}. Please check your inbox and spam folders.\n\nIf you don't see it, try registering again.`
        );

        // Return early to avoid the success message below
        return;
      }

      console.log("Verification email resent successfully");
      Alert.alert(
        "Email Sent",
        `Verification email has been sent to ${userEmail}. Please check your inbox and spam folders.`
      );
    } catch (error: any) {
      console.error("Error resending code:", error);
      setError(error.message || "Failed to resend verification code.");
    } finally {
      setIsResending(false);
    }
  };

  // Before verification is complete
  if (!verified) {
    return (
      <View style={styles.container}>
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

          <Text style={styles.title}>Verify Your Email</Text>

          <Text style={styles.message}>
            We've sent a verification code to{" "}
            {userEmail ? (
              <Text style={styles.emailText}>{userEmail}</Text>
            ) : (
              "your email address"
            )}
            . Please check your inbox (including spam folder) and enter the code
            below.
          </Text>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.codeInput}
              value={verificationCode}
              onChangeText={setVerificationCode}
              placeholder="Enter verification code"
              placeholderTextColor="#666666"
              keyboardType="number-pad"
              maxLength={6}
            />
          </View>

          {error && <Text style={styles.errorText}>{error}</Text>}

          <TouchableOpacity
            style={styles.verifyButton}
            onPress={handleVerifyCode}
            disabled={isVerifying}
          >
            {isVerifying ? (
              <ActivityIndicator color="#000000" />
            ) : (
              <Text style={styles.verifyButtonText}>Verify Code</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.resendContainer}
            onPress={handleResendCode}
            disabled={isResending}
          >
            {isResending ? (
              <ActivityIndicator size="small" color="#60A5FA" />
            ) : (
              <Text style={styles.resendText}>Resend code</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.push("/(auth)/")}
          >
            <Text style={styles.signInLink}>Back to Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // After verification is complete
  return (
    <View style={styles.container}>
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
        <View style={styles.successContainer}>
          <Ionicons name="checkmark-circle" size={60} color="#10B981" />
          <Text style={styles.successTitle}>Email Verified</Text>
          <Text style={styles.successMessage}>
            Your email has been successfully verified. Please return to the
            Vestige app to complete your setup.
          </Text>
        </View>
        <TouchableOpacity
          style={styles.returnButton}
          onPress={async () => {
            try {
              // Use the app deep link to return to the mobile app
              const APP_DEEP_LINK = "vestige://app";
              const supported = await Linking.canOpenURL(APP_DEEP_LINK);
              if (supported) {
                await Linking.openURL(APP_DEEP_LINK);
              } else {
                console.warn(
                  `Cannot open deep link: ${APP_DEEP_LINK}. App might not be installed.`
                );
                // Show the store buttons instead
                Alert.alert(
                  "App Not Installed",
                  "The Vestige app doesn't appear to be installed on your device."
                );
              }
            } catch (error) {
              console.error("Failed to open deep link:", error);
            }
          }}
        >
          <Text style={styles.returnButtonText}>Back to Vestige App</Text>
        </TouchableOpacity>

        <View style={styles.storeButtonsContainer}>
          <Text style={styles.orText}>Or download the app</Text>

          <View style={styles.storeButtons}>
            <TouchableOpacity
              style={styles.storeButton}
              onPress={() => {
                // Will be linked later
                console.log("App Store button pressed");
                Alert.alert(
                  "Coming Soon",
                  "App Store link will be available soon."
                );
              }}
            >
              <Text style={styles.storeButtonText}>App Store</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.storeButton}
              onPress={() => {
                // Will be linked later
                console.log("Google Play button pressed");
                Alert.alert(
                  "Coming Soon",
                  "Google Play link will be available soon."
                );
              }}
            >
              <Text style={styles.storeButtonText}>Google Play</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};

// Get screen dimensions for responsive sizing
const maxCardWidth = 450; // Maximum width of the card on larger screens

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000", // Dark background to match login
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },
  cardContainer: {
    width: "100%",
    maxWidth: maxCardWidth,
    backgroundColor: "#121212", // Slightly lighter black for card
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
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
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFFFFF", // white text for dark theme
    marginBottom: 24,
    textAlign: "center",
  },
  message: {
    fontSize: 16,
    color: "#CCCCCC", // Light gray for dark theme
    textAlign: "center",
    marginBottom: 30, // Reduced margin compared to original
    lineHeight: 24,
  },
  inputContainer: {
    width: "100%",
    marginBottom: 24,
  },
  codeInput: {
    backgroundColor: "#1A1A1A",
    borderWidth: 1,
    borderColor: "#333333",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#FFFFFF",
    textAlign: "center",
    letterSpacing: 2,
    fontWeight: "600",
  },
  errorText: {
    color: "#FF6B6B",
    fontSize: 14,
    marginBottom: 16,
    textAlign: "center",
  },
  verifyButton: {
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    marginBottom: 16,
  },
  verifyButtonText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "600",
  },
  resendContainer: {
    marginVertical: 16,
    padding: 8,
  },
  resendText: {
    color: "#60A5FA",
    fontSize: 14,
    fontWeight: "500",
  },
  backButton: {
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  signInLink: {
    fontSize: 16,
    color: "#60A5FA",
    fontWeight: "500",
  },
  // Success screen styles
  successContainer: {
    alignItems: "center",
    marginBottom: 32,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginTop: 16,
    marginBottom: 16,
  },
  successMessage: {
    fontSize: 16,
    color: "#CCCCCC",
    textAlign: "center",
    lineHeight: 24,
  },
  returnButton: {
    backgroundColor: "#3B82F6",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    marginBottom: 24,
  },
  returnButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  storeButtonsContainer: {
    width: "100%",
    alignItems: "center",
    marginTop: 16,
  },
  orText: {
    color: "#CCCCCC",
    fontSize: 14,
    marginBottom: 16,
  },
  storeButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
  },
  storeButton: {
    backgroundColor: "#1A1A1A",
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    width: "48%",
  },
  storeButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "500",
  },
  emailText: {
    color: "#60A5FA",
    fontWeight: "500",
  },
});

export default VerificationScreen;

import { Icon } from "@rneui/themed";
import { router } from "expo-router"; // Use Expo Router instead of React Navigation
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { supabase } from "../../services/supabaseClient"; // Import Supabase client

import axios from "axios";
import { getApiUrl } from "../../config/config";

const UpdateEmailScreen = () => {
  const { isDarkMode } = useTheme(); // Use isDarkMode directly
  const isDark = isDarkMode;
  const { user } = useAuth();
  const [newEmail, setNewEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState(""); // Keep for success feedback

  const handleUpdateEmail = async () => {
    try {
      setError(null);
      setSuccessMessage("");

      // Validate inputs
      if (!newEmail) {
        setError("Please enter your new email address");
        return;
      }

      // Basic email validation using regex
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(newEmail)) {
        setError("Please enter a valid email address");
        return;
      }

      // Check if email is the same as current
      if (user?.email === newEmail) {
        setError("New email must be different from your current email");
        return;
      }

      setLoading(true);

      // Step 1: Call Supabase to update the email (handles auth-level email change)
      const { error: updateError } = await supabase.auth.updateUser({
        email: newEmail,
      });

      if (updateError) {
        console.error("Supabase email update error:", updateError);
        // Handle specific errors, e.g., 'User needs to reauthenticate'
        if (updateError.message.includes("reauthenticate")) {
          setError(
            "Please log out and log back in before changing your email."
          );
        } else {
          setError(updateError.message || "Failed to initiate email update.");
        }
        throw updateError; // Throw to prevent success message
      }

      // Step 2: Trigger our custom transactional emails through backend API
      try {
        const currentEmail = user?.email;
        if (!currentEmail || !user?.id) {
          throw new Error("User information is missing");
        }

        // Get access token for API request
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token) {
          throw new Error("Authentication token is missing");
        }

        // Call our backend API to send customized email notifications
        await axios.post(
          getApiUrl("/auth/email-update-notification"),
          {
            userId: user.id,
            oldEmail: currentEmail,
            newEmail: newEmail,
          },
          {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              "Content-Type": "application/json",
            },
          }
        );

        console.log("Email update notifications triggered successfully");
      } catch (apiError) {
        // Log but don't block the process - Supabase emails will still work
        console.error(
          "Failed to trigger custom email notifications:",
          apiError
        );
        // We won't show this error to user since Supabase emails will still be sent
      }

      // Step 3: Inform user about the confirmation email
      Alert.alert(
        "Confirm New Email",
        `A confirmation email has been sent to ${newEmail}. Please click the link in both the old and new emails to complete the change.`,
        [
          {
            text: "OK",
            onPress: handleBackNavigation, // Use our custom navigation handler
          },
        ]
      );
      setNewEmail(""); // Clear input on success
    } catch (err) {
      // Error already set in the try block if it came from Supabase
      if (!error && err instanceof Error) {
        // Set error if not already set
        setError(err.message || "An unexpected error occurred.");
      }
      console.error("Email update caught error:", err);
    } finally {
      setLoading(false);
    }
  };

  // Handle back navigation safely for both web and native platforms
  const handleBackNavigation = () => {
    const isWeb = Platform.OS === "web";

    if (isWeb) {
      // On web platform, navigate back to account settings
      router.push("/settings/account");
    } else {
      // On native, try to navigate back if possible
      try {
        router.back();
      } catch (e) {
        // Fallback to account settings if going back fails
        router.push("/settings/account");
        console.log("Navigation error, redirecting to account settings");
      }
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDark ? "#121212" : "#FFFFFF" },
      ]}
    >
      {/* Header with back button */}
      <View
        style={[
          styles.header,
          { borderBottomColor: isDark ? "#1E1E1E" : "#E5E5E5" },
        ]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBackNavigation} // Use our custom navigation handler
        >
          <Icon
            name="chevron-left"
            type="feather"
            color={isDark ? "#F4F4F5" : "#000000"}
            size={24}
          />
        </TouchableOpacity>
        <Text style={[styles.title, { color: isDark ? "#F4F4F5" : "#000000" }]}>
          Update Email
        </Text>
      </View>

      <View style={styles.content}>
        <Text style={[styles.label, { color: isDark ? "#F4F4F5" : "#000000" }]}>
          Current Email
        </Text>
        <View
          style={[
            styles.currentEmailContainer,
            {
              backgroundColor: isDark ? "#1E1E1E" : "#F4F4F5",
              borderColor: isDark ? "#2A2A2A" : "#E5E5E5",
              borderWidth: 1,
            },
          ]}
        >
          <Text
            style={[
              styles.currentEmail,
              { color: isDark ? "#A1A1AA" : "#71717A" },
            ]}
          >
            {user?.email || "Loading..."}
          </Text>
        </View>

        <Text style={[styles.label, { color: isDark ? "#F4F4F5" : "#000000" }]}>
          New Email
        </Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: isDark ? "#1E1E1E" : "#F4F4F5",
              color: isDark ? "#F4F4F5" : "#000000",
              borderColor:
                error && !error.includes("password")
                  ? "#EF4444"
                  : isDark
                  ? "#2A2A2A"
                  : "#E5E5E5",
              borderWidth: 1,
            },
          ]}
          value={newEmail}
          onChangeText={(text) => {
            setNewEmail(text);
            if (error) setError(null); // Clear error on input change
            if (successMessage) setSuccessMessage("");
          }}
          placeholder="Enter your new email address"
          placeholderTextColor={isDark ? "#71717A" : "#A1A1AA"}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        {error && (
          <Text
            style={[
              styles.errorText,
              { color: isDark ? "#FF6B6B" : "#EF4444" },
            ]}
          >
            {error}
          </Text>
        )}

        <TouchableOpacity
          style={[
            styles.updateButton,
            {
              backgroundColor: "#ae25c3", // Match theme color of app
              opacity: loading || !newEmail ? 0.5 : 1,
            },
          ]}
          onPress={handleUpdateEmail}
          disabled={loading || !newEmail}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.updateButtonText}>Update Email</Text>
          )}
        </TouchableOpacity>

        <Text
          style={[styles.noteText, { color: isDark ? "#A1A1AA" : "#71717A" }]}
        >
          You will receive confirmation emails at both your old and new
          addresses. Click the links in both emails to complete the change.
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
  },
  backButton: {
    marginRight: 16,
  },
  title: {
    fontSize: 20,
    fontFamily: "Roobert-Medium",
  },
  content: {
    padding: 16,
    maxWidth: Platform.OS === "web" ? 900 : undefined,
    width: "100%",
    alignSelf: "center",
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    marginTop: 16,
    fontFamily: "Roobert-Medium",
  },
  currentEmailContainer: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  currentEmail: {
    fontSize: 16,
    fontFamily: "Roobert-Regular",
  },
  input: {
    height: 50,
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 8,
    fontFamily: "Roobert-Regular",
  },
  updateButton: {
    height: 50,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
  },
  updateButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Roobert-Medium",
  },
  errorText: {
    marginTop: 8,
    marginBottom: 8,
    fontSize: 14,
    fontFamily: "Roobert-Regular",
  },
  noteText: {
    marginTop: 16,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: "Roobert-Regular",
  },
});

export default UpdateEmailScreen;

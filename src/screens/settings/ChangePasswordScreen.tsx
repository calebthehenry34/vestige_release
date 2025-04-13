import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
// Removed api import from AxiosService
import validationService from '../../services/validationService';
import { useTheme } from '../../context/ThemeContext';
import { supabase } from '../../services/supabaseClient'; // Import Supabase client

export const ChangePasswordScreen = () => {
  const navigation = useNavigation();
  const { isDarkMode } = useTheme(); // Correctly get isDarkMode from useTheme
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    currentPassword: '', // Keep for UI validation if desired
    newPassword: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};

    // Keep current password validation for UI purposes if desired, but it's not sent to Supabase
    if (!formData.currentPassword) {
      // newErrors.currentPassword = 'Current password is required'; // Optional UI validation
    }

    if (formData.newPassword) {
      // Use Supabase's default password requirements (usually min 6 chars)
      // Or keep your custom validationService check
      const { isValid, message } = validationService.validatePassword(formData.newPassword);
      if (!isValid) {
        newErrors.newPassword = message || 'Invalid password';
      }
    } else {
      newErrors.newPassword = 'New password is required';
    }

    if (!formData.confirmPassword) {
       newErrors.confirmPassword = 'Please confirm new password';
    } else if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (isLoading) return;
    if (!validateForm()) return;

    setIsLoading(true);
    setErrors({}); // Clear errors on new attempt

    try {
      // Call Supabase to update the password
      const { error } = await supabase.auth.updateUser({
        password: formData.newPassword
      });

      if (error) {
        // Handle specific Supabase errors if needed
        console.error('Supabase password update error:', error);
        throw new Error(error.message || 'Failed to update password.');
      }

      Alert.alert('Success', 'Password updated successfully');
      navigation.goBack();

    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? '#000000' : '#FFFFFF' }]}>
      {/* Wrapper View for Max Width on Web */}
      <View style={styles.contentWrapper}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoidingContainer} // Use a separate style for KAV
        >
          <View style={[styles.header, { borderBottomColor: isDarkMode ? '#1A1A1A' : '#E0E0E0' }]}>
            <TouchableOpacity
              style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={isDarkMode ? "white" : "black"} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: isDarkMode ? '#FFFFFF' : '#000000' }]}>
            Change Password
          </Text>
        </View>

        <View style={styles.content}>
          <View style={styles.formSection}>
            {/* Keep Current Password field for UI confirmation if desired */}
            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: isDarkMode ? '#FFFFFF' : '#333333' }]}>
                Current Password (Optional Confirmation)
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDarkMode ? '#1A1A1A' : '#F5F5F5',
                    color: isDarkMode ? '#FFFFFF' : '#000000',
                  },
                  // errors.currentPassword && styles.inputError // Optional UI error style
                ]}
                value={formData.currentPassword}
                onChangeText={(text) => setFormData(prev => ({ ...prev, currentPassword: text }))}
                placeholder="Enter current password (optional)"
                placeholderTextColor={isDarkMode ? '#666666' : '#999999'}
                secureTextEntry
              />
              {/* {errors.currentPassword && <Text style={styles.errorText}>{errors.currentPassword}</Text>} */}
            </View>

            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: isDarkMode ? '#FFFFFF' : '#333333' }]}>
                New Password
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDarkMode ? '#1A1A1A' : '#F5F5F5',
                    color: isDarkMode ? '#FFFFFF' : '#000000',
                  },
                  errors.newPassword && styles.inputError
                ]}
                value={formData.newPassword}
                onChangeText={(text) => setFormData(prev => ({ ...prev, newPassword: text }))}
                placeholder="Enter new password"
                placeholderTextColor={isDarkMode ? '#666666' : '#999999'}
                secureTextEntry
              />
              {errors.newPassword && <Text style={styles.errorText}>{errors.newPassword}</Text>}
            </View>

            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: isDarkMode ? '#FFFFFF' : '#333333' }]}>
                Confirm New Password
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: isDarkMode ? '#1A1A1A' : '#F5F5F5',
                    color: isDarkMode ? '#FFFFFF' : '#000000',
                  },
                  errors.confirmPassword && styles.inputError
                ]}
                value={formData.confirmPassword}
                onChangeText={(text) => setFormData(prev => ({ ...prev, confirmPassword: text }))}
                placeholder="Confirm new password"
                placeholderTextColor={isDarkMode ? '#666666' : '#999999'}
                secureTextEntry
              />
              {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}
            </View>
          </View>
        </View>

        <View style={[
          styles.footer,
          { borderTopColor: isDarkMode ? '#1A1A1A' : '#E0E0E0' }
        ]}>
          <TouchableOpacity
            style={[styles.saveButton, (isLoading || Object.keys(errors).length > 0) && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={isLoading || Object.keys(errors).length > 0}
          >
            <LinearGradient
              colors={['#FF4B81', '#FF6B81']}
              style={styles.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveButtonText}>Save Changes</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
        </KeyboardAvoidingView>
      </View> 
      {/* End Wrapper View */}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor is set dynamically
    alignItems: 'center', // Center the contentWrapper on web
  },
  contentWrapper: {
    flex: 1,
    width: '100%',
    ...(Platform.OS === 'web' && { // Apply maxWidth only on web
      maxWidth: 900,
    }),
  },
  keyboardAvoidingContainer: { // Style for KAV to take flex: 1 within wrapper
    flex: 1,
    width: '100%', // Ensure KAV takes full width of wrapper
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    // borderBottomColor is set dynamically
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    // color is set dynamically
  },
  content: {
    flex: 1,
    padding: 24,
  },
  formSection: {
    marginBottom: 24,
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
    // color is set dynamically
  },
  input: {
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    // backgroundColor and color are set dynamically
  },
  inputError: {
    borderColor: '#FF4B81',
    borderWidth: 1,
  },
  errorText: {
    color: '#FF4B81',
    fontSize: 12,
    marginTop: 4,
  },
  footer: {
    padding: 24,
    borderTopWidth: 1,
    // borderTopColor is set dynamically
  },
  saveButton: {
    borderRadius: 30,
    overflow: 'hidden',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  gradient: {
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 30,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ChangePasswordScreen;

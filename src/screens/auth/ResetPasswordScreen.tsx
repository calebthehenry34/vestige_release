import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { AuthStackNavigationProp, AuthStackParamList } from '../../types/navigation';
import { useAuth } from '../../context/AuthContext'; // Assuming updateUser might be here or directly use supabase
import { Ionicons } from '@expo/vector-icons';
import validationService from '../../services/validationService';
import { supabase } from '../../services/supabaseClient'; // Import supabase client directly

// Define route prop type
type ResetPasswordScreenRouteProp = RouteProp<AuthStackParamList, 'ResetPassword'>;

const ResetPasswordScreen = () => {
  const navigation = useNavigation<AuthStackNavigationProp<'ResetPassword'>>();
  const route = useRoute<ResetPasswordScreenRouteProp>();
  // const { updatePassword } = useAuth(); // Or use supabase directly

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<{ newPassword?: string; confirmPassword?: string }>({});

  // Note: Supabase handles password reset via updateUser after the user follows the link.
  // The token from the email link usually creates a temporary session.
  // We might not need the token explicitly here if the user is implicitly logged in.

  // useEffect(() => {
  //   // Check if user session exists upon mounting (might be created by the reset link)
  //   const checkSession = async () => {
  //     const { data: { session } } = await supabase.auth.getSession();
  //     if (!session) {
  //       Alert.alert("Error", "Invalid or expired password reset link.");
  //       navigation.navigate('Login');
  //     }
  //   };
  //   checkSession();
  // }, [navigation]);

  const validateForm = () => {
    const newErrors: { newPassword?: string; confirmPassword?: string } = {};
    const passwordValidation = validationService.validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      newErrors.newPassword = passwordValidation.message;
    }
    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password.';
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleResetPassword = async () => {
    Keyboard.dismiss();
    if (!validateForm()) {
      return;
    }
    setError('');
    setIsLoading(true);

    try {
      // Use Supabase's updateUser method to set the new password
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        throw updateError;
      }

      Alert.alert('Success', 'Your password has been reset successfully.');
      navigation.navigate('Login'); // Navigate to Login screen after successful reset

    } catch (err: any) {
      setError(err.message || 'Failed to reset password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerContainer}>
          <Text style={styles.title}>Reset Password</Text>
          <Text style={styles.subtitle}>
            Enter your new password twice below to reset a new password
          </Text>
        </View>

        {/* Form */}
        <View style={styles.formContainer}>
          <Text style={styles.label}>Enter new password</Text>
          <View style={[styles.passwordInputContainer, errors.newPassword ? styles.inputError : null]}>
            <TextInput
              style={styles.passwordInput}
              value={newPassword}
              onChangeText={(text) => {
                setNewPassword(text);
                if (errors.newPassword) setErrors(prev => ({ ...prev, newPassword: undefined }));
              }}
              placeholder="**********"
              placeholderTextColor="#9CA3AF"
              secureTextEntry={!showNewPassword}
              autoComplete="new-password"
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowNewPassword(!showNewPassword)}
            >
              <Ionicons
                name={showNewPassword ? 'eye-off-outline' : 'eye-outline'}
                size={24}
                color="#6B7280"
              />
            </TouchableOpacity>
          </View>
          {errors.newPassword && <Text style={styles.errorTextInline}>{errors.newPassword}</Text>}

          <Text style={styles.label}>Re-enter new password</Text>
          <View style={[styles.passwordInputContainer, errors.confirmPassword ? styles.inputError : null]}>
            <TextInput
              style={styles.passwordInput}
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errors.confirmPassword) setErrors(prev => ({ ...prev, confirmPassword: undefined }));
              }}
              placeholder="**********"
              placeholderTextColor="#9CA3AF"
              secureTextEntry={!showConfirmPassword}
              autoComplete="new-password"
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              <Ionicons
                name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                size={24}
                color="#6B7280"
              />
            </TouchableOpacity>
          </View>
          {errors.confirmPassword && <Text style={styles.errorTextInline}>{errors.confirmPassword}</Text>}

          {error ? <Text style={styles.errorTextGeneral}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.button, styles.resetButton]}
            onPress={handleResetPassword}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>Reset Password</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Footer Link */}
        <View style={styles.footer}>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.footerText}>Create an account</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 80 : 60,
    paddingBottom: 40,
    justifyContent: 'space-between',
  },
  headerContainer: {
    marginBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  formContainer: {
    // Form container styles
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  inputError: {
    borderColor: '#EF4444', // red-500
  },
  passwordInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    marginBottom: 4, // Adjust margin for inline error
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  eyeIcon: {
    padding: 12,
  },
  button: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16, // Add margin above button
  },
  resetButton: {
    backgroundColor: '#3B82F6', // blue-500
    marginBottom: 24,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 16,
    color: '#3B82F6', // blue-500
    fontWeight: '500',
  },
  errorTextInline: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 12,
  },
  errorTextGeneral: {
    color: '#EF4444',
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
});

export default ResetPasswordScreen;

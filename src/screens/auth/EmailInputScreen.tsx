import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  SafeAreaView, 
  TextInput, 
  KeyboardAvoidingView, 
  Platform 
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AuthStackNavigationProp } from '../../types/navigation';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import validationService from '../../services/validationService';
import axios from 'axios';
import config from '../../config/config';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const EmailInputScreen = () => {
  const navigation = useNavigation<AuthStackNavigationProp<any>>();
  const [email, setEmail] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleNext = async () => {
    if (!email || !termsAccepted) return;

    setIsValidating(true);
    setErrorMessage('');

    try {
      // First, validate the email format
      const validationResult = await validationService.validateEmail(email);
      
      if (!validationResult.isValid) {
        setErrorMessage(validationResult.message || 'Invalid email address');
        return;
      }
      
      // Email format is valid, request verification code
      try {
        const response = await axios.create({
          baseURL: config.API_URL,
          timeout: config.AUTH_TIMEOUT || 30000,
          headers: {
            'Content-Type': 'application/json'
          }
        }).post('/auth/send-verification', { email });
        
        // Store token if provided for verification code screen
        if (response.data.token) {
          // Trim the email to avoid login issues later
          const trimmedEmail = email.trim();
          console.log('Storing email for verification:', trimmedEmail);
          
          await AsyncStorage.setItem('registrationData', JSON.stringify({
            email: trimmedEmail, // Store trimmed email
            token: response.data.token,
            expiresAt: Date.now() + ((response.data.expiresIn || 15 * 60) * 1000) // Default 15 min expiry
          }));
        }
        
        // Navigate to verification code screen
        // Also pass the trimmed email to the verification screen
        navigation.navigate('VerificationCode', { email: email.trim() });
      } catch (apiError: any) {
        console.error('Error sending verification code:', apiError);
        
        // Handle specific error codes
        if (apiError.response?.data) {
          const { code, error: errorMsg } = apiError.response.data;
          
          if (code === 'EMAIL_SERVICE_UNAVAILABLE') {
            setErrorMessage('Email service unavailable. Please try again later.');
          } else if (code === 'EMAIL_REJECTED') {
            setErrorMessage('This email cannot receive verification codes. Please use a different email.');
          } else if (code === 'EMAIL_THROTTLED') {
            setErrorMessage('Too many attempts. Please try again in a few minutes.');
          } else if (errorMsg) {
            setErrorMessage(errorMsg);
          } else {
            setErrorMessage('Failed to send verification code. Please try again.');
          }
        } else {
          setErrorMessage('Network error. Please check your connection and try again.');
        }
      }
    } catch (error) {
      console.error('Email validation error:', error);
      setErrorMessage('An error occurred. Please try again.');
    } finally {
      setIsValidating(false);
    }
  };

  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const isValid = isValidEmail(email) && termsAccepted && !isValidating;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>

        <View style={styles.content}>
          <View>
            <Text style={styles.title}>Let's get you signed up!</Text>
            <Text style={styles.subtitle}>Enter your email to get started</Text>

            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Email address"
                placeholderTextColor="#666666"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                autoFocus
              />
              {errorMessage ? (
                <Text style={styles.errorText}>{errorMessage}</Text>
              ) : null}
            </View>

            <View style={styles.termsContainer}>
              <TouchableOpacity 
                style={styles.checkbox}
                onPress={() => setTermsAccepted(!termsAccepted)}
              >
                {termsAccepted && <Ionicons name="checkmark" size={16} color="#FF4B81" />}
              </TouchableOpacity>
              <Text style={styles.termsText}>
                By continuing, you're agreeing to our{' '}
                <Text style={styles.termsLink}>Terms &</Text>
                {' '}
                <Text style={styles.termsLink}>Privacy Policy</Text>
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.nextButton, !isValid && styles.nextButtonDisabled]}
            onPress={handleNext}
            disabled={!isValid}
          >
            <LinearGradient
              colors={['#FF4B81', '#FF6B81']}
              style={styles.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.nextButtonText}>
                {isValidating ? 'Checking...' : 'Next'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  backButton: {
    padding: 16,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.7,
    marginBottom: 32,
  },
  inputContainer: {
    marginBottom: 24,
  },
  input: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 16,
    color: '#FFFFFF',
    fontSize: 16,
  },
  errorText: {
    color: '#FF4B81',
    fontSize: 14,
    marginTop: 8,
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FF4B81',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  termsText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
  },
  termsLink: {
    color: '#FF4B81',
    textDecorationLine: 'underline',
  },
  nextButton: {
    borderRadius: 30,
    overflow: 'hidden',
  },
  nextButtonDisabled: {
    opacity: 0.5,
  },
  gradient: {
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 30,
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default EmailInputScreen;

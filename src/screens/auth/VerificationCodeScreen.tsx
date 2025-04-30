import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import {
  AuthStackNavigationProp,
  AuthStackParamList,
} from '../../types/navigation';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import config from '../../config/config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';

const CODE_LENGTH = 6;

export const VerificationCodeScreen = () => {
  const { email } = useLocalSearchParams();

  const [code, setCode] = useState('');
  const [timer, setTimer] = useState(30);
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const timerRef = useRef<NodeJS.Timeout>();
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    startResendTimer();

    // Focus the input to open the keyboard automatically
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 100);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const startResendTimer = () => {
    setTimer(30);
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    timerRef.current = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          if (timerRef.current) {
            clearInterval(timerRef.current);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleResend = async () => {
    if (timer === 0) {
      try {
        setIsVerifying(true);

        // Create a new axios instance without auth interceptor for this public endpoint
        const response = await axios
          .create({
            baseURL: config.API_URL,
            timeout: config.AUTH_TIMEOUT || 30000,
            headers: {
              'Content-Type': 'application/json',
            },
          })
          .post('/auth/send-verification', { email });

        startResendTimer();
        setError('');

        // Show success message if provided
        if (response.data.message) {
          setError(''); // Clear any previous errors
        }
      } catch (error: any) {
        console.error('Error resending code:', error);

        // Handle specific error codes from the backend
        if (error.response?.data) {
          const { code, error: errorMessage } = error.response.data;

          if (code === 'EMAIL_SERVICE_UNAVAILABLE') {
            setError('Email service unavailable. Try again later.');
          } else if (code === 'EMAIL_REJECTED') {
            setError('This email address cannot receive verification codes.');
          } else if (code === 'EMAIL_THROTTLED') {
            setError('Too many attempts. Try again in a few minutes.');
          } else if (errorMessage) {
            setError(errorMessage);
          } else {
            setError('Failed to resend code. Please try again.');
          }
        } else {
          setError('Network error. Check your connection and try again.');
        }
      } finally {
        setIsVerifying(false);
      }
    }
  };

  const verifyCode = async (verificationCode: string) => {
    try {
      setIsVerifying(true);
      setError('');

      // Get registration data from AsyncStorage
      const registrationDataStr =
        await AsyncStorage.getItem('registrationData');
      if (!registrationDataStr) {
        throw new Error('Registration data not found');
      }

      const registrationData = JSON.parse(registrationDataStr);

      // Ensure we're using the trimmed email from registration data
      // rather than what might have been passed via route params
      const emailToUse = registrationData.email || email.trim();

      console.log('Verifying code:', {
        email: emailToUse,
        code: verificationCode,
        hasToken: !!registrationData.token,
      });

      // Include the token in the request and ensure code is sent as string
      const response = await axios.post(`${config.API_URL}/auth/verify-code`, {
        email: emailToUse, // Use the consistent email from registration data
        code: String(verificationCode), // Ensure code is sent as string
        token: registrationData.token, // Use the original token stored by RegisterScreen
      });

      console.log('Verification response:', {
        success: true,
        hasValidationToken: !!response.data.validationToken,
      });

      // Store the validation token if it's returned AND message indicates success
      if (
        response.data.validationToken &&
        response.data.message === 'Email verified successfully'
      ) {
        console.log('Preparing to update AsyncStorage with verified data.'); // Log before update
        const updatedData = {
          ...registrationData, // Start with data loaded at screen start
          validationToken: response.data.validationToken, // Overwrite/add token from response
          verified: true, // Set verified flag
        };
        console.log(
          'Data being saved to AsyncStorage:',
          JSON.stringify(updatedData, null, 2)
        ); // Log data being saved
        await AsyncStorage.setItem(
          'registrationData',
          JSON.stringify(updatedData)
        );
        console.log('AsyncStorage update complete.'); // Log after update

        // Navigate on success
        setError(''); // Clear any errors
        setTimeout(() => {
          router.push('/(auth)/age');
        }, 500);
      } else if (response.data.message === 'Email verified successfully') {
        // Handle case where verification succeeded but token was missing in response (shouldn't happen ideally)
        // This case might still need the 'verified' flag set in storage
        console.warn(
          'Verification successful but validationToken missing in response.'
        );
        const updatedData = {
          ...registrationData,
          verified: true, // Set verified flag even if token is missing
        };
        console.log(
          'Data being saved to AsyncStorage (no token in response):',
          JSON.stringify(updatedData, null, 2)
        );
        await AsyncStorage.setItem(
          'registrationData',
          JSON.stringify(updatedData)
        );
        console.log('AsyncStorage update complete (no token in response).');

        setError('');
        setTimeout(() => {
          router.push('/(auth)/age');
          // navigation.navigate('Age');
        }, 500);
      } else {
        // Handle unexpected success message or missing token if needed
        console.error('Unexpected verification response:', response.data);
        setError('Verification completed with unexpected status.');
      }
    } catch (error: any) {
      console.error('Verification error:', error);

      // Handle error responses with more specific messages
      if (error.response?.data) {
        const errorData = error.response.data;
        const errorCode = errorData.code;

        if (errorCode === 'CODE_EXPIRED') {
          setError('Code expired. Please request a new code.');
        } else if (errorCode === 'INVALID_CODE') {
          setError('Invalid code. Please try again.');
        } else if (errorCode === 'CODE_NOT_FOUND') {
          setError('Verification code not found. Please request a new one.');
        } else if (errorCode === 'VERIFICATION_FAILED') {
          setError('Verification failed. Please try again.');
        } else if (errorData.error) {
          setError(errorData.error);
        } else {
          setError('Invalid code. Please try again.');
        }
      } else if (error.message) {
        setError(error.message);
      } else {
        setError('Network error. Check your connection.');
      }

      setCode(''); // Clear code input on error
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCodeChange = (text: string) => {
    // Only allow numbers
    const numericText = text.replace(/[^0-9]/g, '');

    if (isVerifying) return;

    if (numericText.length <= CODE_LENGTH) {
      setCode(numericText);
      setError('');

      if (numericText.length === CODE_LENGTH) {
        verifyCode(numericText);
      }
    }
  };

  const maskEmail = (emailAddress: string): string => {
    if (!emailAddress || !emailAddress.includes('@')) {
      return emailAddress;
    }

    const parts = emailAddress.split('@');
    if (parts.length !== 2) {
      return emailAddress;
    }

    const username = parts[0];
    const domain = parts[1];

    if (!username || username.length <= 2) {
      return emailAddress;
    }

    const maskedUsername =
      username.substring(0, 2) + '*'.repeat(Math.max(1, username.length - 2));
    return `${maskedUsername}@${domain}`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color="white" />
      </TouchableOpacity>

      <View style={styles.content}>
        <View style={styles.headerContainer}>
          <Text style={styles.title}>Enter the code we just emailed you</Text>
          <Text style={styles.subtitle}>{maskEmail(email)}</Text>
        </View>

        <View style={styles.codeMainContainer}>
          <View style={styles.codeInputContainer}>
            {Array(CODE_LENGTH)
              .fill(0)
              .map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.codeInputBox,
                    code[index] ? styles.codeInputBoxFilled : null,
                  ]}
                >
                  <Text style={styles.codeInputText}>{code[index] || ''}</Text>
                </View>
              ))}
            <TextInput
              ref={inputRef}
              value={code}
              onChangeText={handleCodeChange}
              style={styles.hiddenInput}
              keyboardType="numeric"
              maxLength={CODE_LENGTH}
              autoFocus={true}
            />
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity
            style={styles.resendContainer}
            onPress={handleResend}
            disabled={timer > 0}
          >
            <Text
              style={[
                styles.resendText,
                timer > 0 && styles.resendTextDisabled,
              ]}
            >
              {timer > 0 ? `Tap to resend in ${timer}s` : 'Tap to resend'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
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
    justifyContent: 'flex-start',
    paddingBottom: 40,
  },
  headerContainer: {
    marginBottom: 40,
  },
  title: {
    fontFamily: 'Roobert-Medium',
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.7,
  },
  codeMainContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -40, // Offset to visually center in the screen
  },
  codeContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  codeInputContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 24,
  },
  codeInputBox: {
    width: 52,
    height: 70,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FF4B81',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  codeInputBoxFilled: {
    backgroundColor: 'rgba(255, 75, 129, 0.2)',
    borderColor: '#FF4B81',
  },
  codeInputText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '600',
  },
  errorText: {
    color: '#FF4B81',
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  resendContainer: {
    padding: 8,
  },
  resendText: {
    color: '#FF4B81',
    fontSize: 14,
  },
  resendTextDisabled: {
    opacity: 0.5,
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
});

export default VerificationCodeScreen;

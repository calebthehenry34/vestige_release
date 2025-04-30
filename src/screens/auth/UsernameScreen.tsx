import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { OnboardingScreenNavigationProp } from '../../types/navigation';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import validationService from '../../services/validationService';
import { debounce } from 'lodash';
import { CommonActions } from '@react-navigation/native';
import { router } from 'expo-router';

export const UsernameScreen = () => {
  const navigation = useNavigation<OnboardingScreenNavigationProp>();
  const { user } = useAuth();
  const [username, setUsername] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [validationMessage, setValidationMessage] = useState('');
  const [isValid, setIsValid] = useState(false);

  // --- Enhanced Admin Check with Debugging ---
  useEffect(() => {
    console.log(
      '[UsernameScreen] User Object:',
      JSON.stringify(
        {
          id: user?.id,
          email: user?.email,
          isAdmin: user?.isAdmin,
          profileId: user?.profileId,
          onboardingComplete: user?.onboardingComplete,
        },
        null,
        2
      )
    );

    // Only run the check if the user object is loaded (not null)
    if (user) {
      if (user.isAdmin) {
        console.log(
          '[UsernameScreen] Admin user detected, bypassing onboarding.'
        );
        // Force a slight delay to ensure state is stable
        setTimeout(() => {
          // Reset navigation stack to the main app (DrawerNavigator)
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: 'DrawerNavigator' }], // Target the main app navigator
            })
          );
        }, 250);
      } else {
        console.log(
          '[UsernameScreen] Non-admin user, continuing with onboarding.'
        );
      }
    } else {
      console.log('[UsernameScreen] User object not loaded yet.');
    }
  }, [user, navigation]);
  // --- End Enhanced Admin Check ---

  const validateUsername = debounce(async (value: string) => {
    if (!value.trim()) {
      setValidationMessage('');
      setIsValid(false);
      return;
    }

    setIsValidating(true);
    const result = await validationService.validateUsername(value);
    setIsValidating(false);
    setValidationMessage(result.message || '');
    setIsValid(result.isValid);
  }, 500);

  useEffect(() => {
    validateUsername(username);
    return () => validateUsername.cancel();
  }, [username]);

  const { signup } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const handleNext = async () => {
    if (!isValid || isLoading) return;

    try {
      setIsLoading(true);

      // Load registration data
      const registrationDataStr =
        await AsyncStorage.getItem('registrationData');

      if (!registrationDataStr) {
        throw new Error('Missing registration data');
      }

      const registrationData = JSON.parse(registrationDataStr);

      // Complete registration with collected data
      await signup(
        registrationData.email,
        registrationData.password,
        registrationData.name,
        username,
        registrationData.validationToken
      );

      // Clear stored data
      await AsyncStorage.removeItem('registrationData');

      router.push('/(auth)/terms-and-conditions');
      // Navigate to terms and conditions screen
      // navigation.navigate('TermsAndConditions');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to complete registration');
    } finally {
      setIsLoading(false);
    }
  };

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
          <Ionicons name="arrow-back" size={18} color="white" />
        </TouchableOpacity>

        <View style={styles.content}>
          <View>
            <Text style={styles.title}>Your username</Text>
            <Text style={styles.subtitle}>@{username || 'username'}</Text>

            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Choose a username"
                placeholderTextColor="#666666"
                value={username}
                onChangeText={setUsername}
                autoFocus
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={30}
              />
              <View style={styles.validationContainer}>
                {isValidating ? (
                  <View style={styles.validationRow}>
                    <ActivityIndicator
                      style={styles.validationIndicator}
                      color="#FF4B81"
                    />
                    <Text
                      style={[styles.validationMessage, styles.loadingMessage]}
                    >
                      Checking username availability...
                    </Text>
                  </View>
                ) : (
                  <View style={styles.validationRow}>
                    <Ionicons
                      name={isValid ? 'checkmark-circle' : 'alert-circle'}
                      size={20}
                      color={isValid ? '#4CAF50' : '#FF4B81'}
                      style={styles.validationIcon}
                    />
                    <Text
                      style={[
                        styles.validationMessage,
                        isValid ? styles.validMessage : styles.errorMessage,
                      ]}
                    >
                      {validationMessage || 'Enter a username to get started'}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.rulesContainer}>
              <Text style={styles.rulesTitle}>Username rules:</Text>
              <Text style={styles.rulesText}>• 3-15 characters long</Text>
              <Text style={styles.rulesText}>
                • Letters, numbers, dots, and underscores only
              </Text>
              <Text style={styles.rulesText}>• No inappropriate terms</Text>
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
              <Text style={styles.nextButtonText}>Next</Text>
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
    fontFamily: 'Roobert-Regular',
  },
  subtitle: {
    fontFamily: 'Roobert-Regular',
    fontSize: 32,
    color: '#FF4B81',
    fontWeight: '600',
    marginBottom: 32,
  },
  inputContainer: {
    marginBottom: 24,
  },
  input: {
    fontFamily: 'Roobert-Regular',
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 16,
    color: '#FFFFFF',
    fontSize: 16,
    marginBottom: 8,
  },
  validationContainer: {
    marginTop: 8,
    backgroundColor: '#1A1A1A',
    borderRadius: 8,
    padding: 12,
  },
  validationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  validationIcon: {
    marginRight: 8,
  },
  validationIndicator: {
    marginRight: 8,
  },
  validationMessage: {
    fontSize: 14,
    flex: 1,
  },
  loadingMessage: {
    color: '#FFFFFF',
    opacity: 0.7,
  },
  validMessage: {
    color: '#4CAF50',
  },
  errorMessage: {
    color: '#FF4B81',
  },
  rulesContainer: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 16,
  },
  rulesTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  rulesText: {
    color: '#FFFFFF',
    opacity: 0.7,
    fontSize: 14,
    marginBottom: 8,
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

export default UsernameScreen;

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LoginScreenContent from '../../src/screens/auth/LoginScreen';
import RegisterScreenContent from '../../src/screens/auth/RegisterScreen';
import ForgotPasswordScreenContent from '../../src/screens/auth/ForgotPasswordScreen';
import VerificationScreenContent from '../../src/screens/auth/VerificationScreen';
import { useAuth } from '../../src/context/AuthContext';
import { useRouter, useLocalSearchParams } from 'expo-router';

export default function AuthScreenRouter() {
  const { login } = useAuth();
  const router = useRouter();
  const { screen } = useLocalSearchParams<{ screen?: string }>();
  
  // Route to the appropriate screen based on search params
  if (screen === 'register') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.contentContainer}>
          <RegisterScreenContent />
        </View>
      </SafeAreaView>
    );
  } else if (screen === 'forgot-password') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.contentContainer}>
          <ForgotPasswordScreenContent />
        </View>
      </SafeAreaView>
    );
  } else if (screen === 'verification') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.contentContainer}>
          <VerificationScreenContent />
        </View>
      </SafeAreaView>
    );
  } else {
    // Default to login
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.contentContainer}>
          <LoginScreenContent />
        </View>
      </SafeAreaView>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  contentContainer: {
    flex: 1,
  },
});

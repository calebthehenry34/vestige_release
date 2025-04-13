import React from 'react'; // Removed useState
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../types/navigation';
// Removed View, StyleSheet

// Import screens
// Removed DosBootScreen import
import WelcomeScreen from '../screens/auth/WelcomeScreen';
import { AgeScreen } from '../screens/auth/AgeScreen';
import LoginScreen from '../screens/auth/LoginScreen'; // Login screen (redesigned)
import RegisterScreen from '../screens/auth/RegisterScreen'; // Import the new Register screen
import VerificationScreen from '../screens/auth/VerificationScreen'; // Import the new Verification screen
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen'; // Changed to default import
import ResetPasswordScreen from '../screens/auth/ResetPasswordScreen'; // Import the new Reset Password screen
import { ProfilePhotoScreen } from '../screens/auth/ProfilePhotoScreen'; // Keep onboarding screens for now
import { FindFriendsScreen } from '../screens/auth/FindFriendsScreen'; // Keep onboarding screens for now

const Stack = createNativeStackNavigator<AuthStackParamList>();

export const AuthNavigator = () => {
  // Removed isBootComplete state and handleBootComplete function
  // Directly render the auth stack
  return (
    <Stack.Navigator
      initialRouteName="Login" // Keep Login as the first screen *after* boot
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#000000' }
      }}
    >
      <Stack.Screen
        name="Welcome"
        component={WelcomeScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ gestureEnabled: false }}
      />
       <Stack.Screen
        name="Register" // Add Register screen route
        component={RegisterScreen}
        options={{ gestureEnabled: false }}
      />
       <Stack.Screen
        name="Verification" // Add Verification screen route
        component={VerificationScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="ForgotPassword"
        component={ForgotPasswordScreen}
      />
       <Stack.Screen
        name="ResetPassword" // Add ResetPassword screen route
        component={ResetPasswordScreen}
      />
      {/* <Stack.Screen
        name="VerificationCode"
        component={VerificationCodeScreen} // Removed - Supabase handles verification
      /> */}
      <Stack.Screen
        name="Age"
        component={AgeScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="ProfilePhoto"
        component={ProfilePhotoScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="FindFriends"
        component={FindFriendsScreen}
        options={{ gestureEnabled: false }}
      />
    </Stack.Navigator>
  );
};

// Removed styles as they are no longer needed

export default AuthNavigator;

import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import { RootStackParamList } from '../types/navigation';
import AppNavigator from './AppNavigator';
import { useAuth } from '../context/AuthContext';
import AuthNavigator from './AuthNavigator';
import OnboardingNavigator from './OnboardingNavigator';
import SubscriptionRequiredScreen from '../screens/auth/SubscriptionRequiredScreen';

const Stack = createStackNavigator<RootStackParamList>();

export const RootNavigator = () => {
  const { isAuthenticated, isLoading, user, subscriptionStatus } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
        <ActivityIndicator size="large" color="#F4F4F5" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isAuthenticated ? (
        subscriptionStatus && ['past_due', 'unpaid', 'canceled', 'incomplete_expired'].includes(subscriptionStatus) ? (
          // Show subscription required screen if subscription is not active
          <Stack.Screen name="SubscriptionRequired" component={SubscriptionRequiredScreen} />
        ) : user?.onboardingComplete ? (
          // Show main app if onboarding is complete
          <Stack.Screen name="Root" component={AppNavigator} />
        ) : (
          // Show onboarding if not complete
          <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
        )
      ) : (
        // Show auth screens if not authenticated
        <Stack.Screen name="Auth" component={AuthNavigator} />
      )}
    </Stack.Navigator>
  );
};

export default RootNavigator;

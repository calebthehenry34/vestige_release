import React, { useEffect } from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { OnboardingStackParamList } from '../types/navigation';
import UsernameScreen from '../screens/auth/UsernameScreen';
import TermsAndConditionsScreen from '../screens/auth/TermsAndConditionsScreen';
import PermissionsScreen from '../screens/auth/PermissionsScreen';
import SubscriptionPlansScreen from '../screens/auth/SubscriptionPlansScreen';
import ProfilePhotoScreen from '../screens/auth/ProfilePhotoScreen';
import LoadingScreen from '../screens/auth/LoadingScreen';
import FindFriendsScreen from '../screens/auth/FindFriendsScreen';
import { useAuth } from '../context/AuthContext';
import { useNavigation, CommonActions } from '@react-navigation/native';

const Stack = createStackNavigator<OnboardingStackParamList>();

const OnboardingNavigator = () => {
  const { user } = useAuth();
  const navigation = useNavigation();

  // Admin bypass at the navigator level
  useEffect(() => {
    // If user is admin, bypass all onboarding and go directly to main app
    if (user && user.isAdmin) {
      console.log('[OnboardingNavigator] Admin user detected, bypassing ALL onboarding screens');
      
      // Use a timeout to ensure this runs after navigation is fully ready
      setTimeout(() => {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'DrawerNavigator' }],
          })
        );
      }, 100);
    }
  }, [user, navigation]);
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        gestureEnabled: false // Prevent back swipe during onboarding
      }}
    >
      <Stack.Screen name="Username" component={UsernameScreen} />
      <Stack.Screen name="TermsAndConditions" component={TermsAndConditionsScreen} />
      <Stack.Screen name="Permissions" component={PermissionsScreen} />
      <Stack.Screen name="SubscriptionPlans" component={SubscriptionPlansScreen} />
      <Stack.Screen name="ProfilePhoto" component={ProfilePhotoScreen} />
      <Stack.Screen name="LoadingScreen" component={LoadingScreen} />
      <Stack.Screen name="FindFriends" component={FindFriendsScreen} />
    </Stack.Navigator>
  );
};

export default OnboardingNavigator;

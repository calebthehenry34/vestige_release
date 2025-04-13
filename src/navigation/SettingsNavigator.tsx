import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SettingsStackParamList } from '../types/navigation';
import SettingsScreen from '../screens/SettingsScreen';
import EditProfile from '../screens/settings/EditProfile';
import PrivacyScreen from '../screens/settings/PrivacyScreen';
import BlockedUsersScreen from '../screens/settings/BlockedUsersScreen';
import FollowersScreen from '../screens/settings/FollowersScreen';
import VerificationScreen from '../screens/settings/VerificationScreen';
import SubscriptionScreen from '../screens/settings/SubscriptionScreen';
import UpgradeSubscription from '../screens/settings/UpgradeSubscription';
import PaymentMethodsScreen from '../screens/settings/PaymentMethodsScreen';
import AffiliateScreen from '../screens/settings/AffiliateScreen';
import AnalyticsScreen from '../screens/settings/AnalyticsScreen';
import SessionsScreen from '../screens/settings/SessionsScreen';
import ChangePasswordScreen from '../screens/settings/ChangePasswordScreen';
// import RoadmapScreen from '../screens/settings/RoadmapScreen'; // Removed import
import AccountSettingsScreen from '../screens/settings/AccountSettingsScreen';
import UpdateEmailScreen from '../screens/settings/UpdateEmailScreen';
import DeleteAccountScreen from '../screens/settings/DeleteAccountScreen';
import NotificationsAndEmailScreen from '../screens/settings/NotificationsAndEmailScreen';
import StripeReceiptsWebView from '../screens/settings/StripeReceiptsWebView';
import NotificationSettings from '../screens/settings/NotificationSettings'; // Added import
import PrivacySettings from '../screens/settings/PrivacySettings'; // Added import
import SecuritySettings from '../screens/settings/SecuritySettings'; // Added import

const Stack = createNativeStackNavigator<SettingsStackParamList>();

const SettingsNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Profile" component={EditProfile} />
      <Stack.Screen name="Privacy" component={PrivacyScreen} />
      <Stack.Screen name="Blocked" component={BlockedUsersScreen} />
      <Stack.Screen name="Followers" component={FollowersScreen} />
      <Stack.Screen name="Verification" component={VerificationScreen} />
      <Stack.Screen name="Subscription" component={SubscriptionScreen} />
      <Stack.Screen name="SubscriptionUpgrade" component={UpgradeSubscription} />
      <Stack.Screen name="PaymentMethods" component={PaymentMethodsScreen} />
      <Stack.Screen name="Affiliate" component={AffiliateScreen} />
      <Stack.Screen name="Analytics" component={AnalyticsScreen} />
      <Stack.Screen name="Sessions" component={SessionsScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      {/* <Stack.Screen name="Roadmap" component={RoadmapScreen} /> */} {/* Removed screen */}
      <Stack.Screen name="Account" component={AccountSettingsScreen} />
      <Stack.Screen name="UpdateEmail" component={UpdateEmailScreen} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
      <Stack.Screen name="NotificationsAndEmail" component={NotificationsAndEmailScreen} />
      <Stack.Screen name="StripeReceipts" component={StripeReceiptsWebView} />
      <Stack.Screen name="NotificationSettings" component={NotificationSettings} /> {/* Added screen */}
      <Stack.Screen name="PrivacySettings" component={PrivacySettings} /> {/* Added screen */}
      <Stack.Screen name="SecuritySettings" component={SecuritySettings} /> {/* Added screen */}
    </Stack.Navigator>
  );
};

export default SettingsNavigator;

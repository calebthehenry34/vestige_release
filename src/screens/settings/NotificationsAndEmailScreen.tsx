import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Platform,
  Switch,
} from 'react-native';
import WaveRefreshAnimation from '../../components/Common/WaveRefreshAnimation';
import { useTheme } from '../../context/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@rneui/themed';
import { useSettings } from '../../context/SettingsContext';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SettingsStackParamList } from '../../types/navigation';

type NotificationsAndEmailScreenNavigationProp =
  NativeStackNavigationProp<SettingsStackParamList>;

// Define notification types and their display text
interface NotificationSetting {
  id: string;
  title: string;
  description: string;
  defaultEnabled: boolean;
  category: 'notifications' | 'emails';
}

// Define notification settings structure to match the app's data model
interface NotificationPreferences {
  push: boolean;
  email: boolean;
  [key: string]: boolean;
}

const allSettings: NotificationSetting[] = [
  // Notifications
  {
    id: 'comment_notification',
    title: 'Comments',
    description: 'When someone comments on your post',
    defaultEnabled: true,
    category: 'notifications',
  },
  {
    id: 'reply_notification',
    title: 'Replies',
    description: 'When someone replies to your comment',
    defaultEnabled: true,
    category: 'notifications',
  },
  {
    id: 'like_notification',
    title: 'Likes',
    description: 'When someone likes your post',
    defaultEnabled: true,
    category: 'notifications',
  },
  {
    id: 'comment_like_notification',
    title: 'Comment Likes',
    description: 'When someone likes your comment',
    defaultEnabled: true,
    category: 'notifications',
  },
  {
    id: 'follow_notification',
    title: 'New Followers',
    description: 'When someone follows you',
    defaultEnabled: true,
    category: 'notifications',
  },
  {
    id: 'tag_notification',
    title: 'Mentions',
    description: 'When someone mentions you in a post or comment',
    defaultEnabled: true,
    category: 'notifications',
  },
  {
    id: 'follow_request_notification',
    title: 'Follow Requests',
    description: 'When someone requests to follow you',
    defaultEnabled: true,
    category: 'notifications',
  },
  {
    id: 'follow_approved_notification',
    title: 'Follow Approvals',
    description: 'When your follow request is approved',
    defaultEnabled: true,
    category: 'notifications',
  },

  // Emails
  {
    id: 'verification_email',
    title: 'Verification',
    description: 'Account verification codes',
    defaultEnabled: true,
    category: 'emails',
  },
  {
    id: 'welcome_email',
    title: 'Welcome',
    description: 'Welcome email when you first sign up',
    defaultEnabled: true,
    category: 'emails',
  },
  {
    id: 'subscription_email',
    title: 'Subscription Confirmations',
    description: 'Confirmation when you subscribe or change plans',
    defaultEnabled: true,
    category: 'emails',
  },
  {
    id: 'subscription_renewal_email',
    title: 'Subscription Renewals',
    description: 'Reminders when your subscription is about to renew',
    defaultEnabled: true,
    category: 'emails',
  },
  {
    id: 'payment_method_email',
    title: 'Payment Method Updates',
    description: 'Confirmation when you change your payment method',
    defaultEnabled: true,
    category: 'emails',
  },
  {
    id: 'invoice_email',
    title: 'Invoices',
    description: 'Monthly or yearly invoice for your subscription',
    defaultEnabled: true,
    category: 'emails',
  },
  {
    id: 'payment_failed_email',
    title: 'Payment Failures',
    description: 'When a payment attempt fails',
    defaultEnabled: true,
    category: 'emails',
  },
];

const NotificationsAndEmailScreen = () => {
  const { isDarkMode } = useTheme(); // Use isDarkMode directly to match other screens
  const isDark = isDarkMode;
  const { settings, loading, error, updateSettings } = useSettings();
  const navigation = useNavigation<NotificationsAndEmailScreenNavigationProp>();

  // State to track notification preferences and refreshing state
  const [preferences, setPreferences] = useState<Record<string, boolean>>({});
  const [refreshing, setRefreshing] = useState(false);

  // Handle refresh when the user pulls down the screen
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      // Just fetch latest settings by sending empty update
      // This will cause the context to refetch from server
      await updateSettings({});

      // Small delay to ensure animation is visible
      setTimeout(() => {
        setRefreshing(false);
      }, 1500);
    } catch (error) {
      console.error('Error refreshing settings:', error);
      setRefreshing(false);
    }
  }, [updateSettings]);

  useEffect(() => {
    // Initialize with default values
    const defaultPreferences: Record<string, boolean> = {};
    allSettings.forEach((setting) => {
      defaultPreferences[setting.id] = setting.defaultEnabled;
    });

    // If settings exist, merge with defaults (keeping existing values)
    if (settings && settings.notifications) {
      // Convert the notification settings to our preference format using type assertion
      const existingPrefs = settings.notifications as Record<string, boolean>;

      // Merge with defaults, keeping existing values where available
      Object.keys(defaultPreferences).forEach((key) => {
        if (existingPrefs[key] !== undefined) {
          defaultPreferences[key] = existingPrefs[key];
        }
      });
    }

    setPreferences(defaultPreferences);
  }, [settings]);

  const handleToggleSetting = (settingId: string) => {
    // Update local state immediately for instant user feedback
    const newPreferences = {
      ...preferences,
      [settingId]: !preferences[settingId],
    };

    setPreferences(newPreferences);

    // Create a notification settings object that includes all our preferences
    const notificationSettings = {
      push: true, // Default global on/off for push
      email: true, // Default global on/off for email
      ...newPreferences, // Include all individual notification preferences
    };

    // Update settings in backend silently (no visible loading indicator)
    updateSettings({
      notifications: notificationSettings,
    }).catch((err) => {
      console.error('Failed to update notification settings:', err);
      // Revert the local state if the update fails, but don't show an error to the user
      setPreferences(preferences);
    });
  };

  if (loading) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
        ]}
      >
        <ActivityIndicator
          size="large"
          color={isDark ? '#F4F4F5' : '#000000'}
        />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
        ]}
      >
        <Text
          style={[styles.errorText, { color: isDark ? '#F4F4F5' : '#000000' }]}
        >
          {error}
        </Text>
      </SafeAreaView>
    );
  }

  // Group settings by category
  const notificationSettings = allSettings.filter(
    (setting) => setting.category === 'notifications'
  );
  const emailSettings = allSettings.filter(
    (setting) => setting.category === 'emails'
  );

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
      ]}
    >
      <View
        style={[
          styles.header,
          {
            borderBottomColor: isDark ? '#1E1E1E' : '#E5E5E5',
            borderBottomWidth: 1,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon
            name="chevron-left"
            type="feather"
            color={isDark ? '#F4F4F5' : '#000000'}
            size={24}
          />
        </TouchableOpacity>
        <Text style={[styles.title, { color: isDark ? '#F4F4F5' : '#000000' }]}>
          Notifications & Email
        </Text>
      </View>

      {/* Display custom wave animation when refreshing */}
      <WaveRefreshAnimation refreshing={refreshing} />

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['transparent']}
            tintColor="transparent"
            progressBackgroundColor="transparent"
          />
        }
      >
        {/* Wrapper View for Max Width on Web */}
        <View style={styles.contentWrapper}>
          {/* Push notifications section */}
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDark ? '#A1A1AA' : '#71717A' },
              ]}
            >
              Push Notifications
            </Text>

            {notificationSettings.map((setting) => (
              <View
                key={setting.id}
                style={[
                  styles.settingItem,
                  { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' },
                ]}
              >
                <View style={styles.settingInfo}>
                  <Text
                    style={[
                      styles.settingTitle,
                      { color: isDark ? '#F4F4F5' : '#000000' },
                    ]}
                  >
                    {setting.title}
                  </Text>
                  <Text
                    style={[
                      styles.settingDescription,
                      { color: isDark ? '#A1A1AA' : '#71717A' },
                    ]}
                  >
                    {setting.description}
                  </Text>
                </View>
                <View style={styles.settingControl}>
                  <Switch
                    value={preferences[setting.id] !== false}
                    onValueChange={() => handleToggleSetting(setting.id)}
                    trackColor={{
                      false: isDark ? '#71717A' : '#E5E5E5',
                      true: '#ae25c3',
                    }}
                    thumbColor="#FFFFFF"
                    ios_backgroundColor={isDark ? '#71717A' : '#E5E5E5'}
                  />
                </View>
              </View>
            ))}
          </View>

          {/* Email notifications section */}
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDark ? '#A1A1AA' : '#71717A' },
              ]}
            >
              Email Notifications
            </Text>

            {emailSettings.map((setting) => (
              <View
                key={setting.id}
                style={[
                  styles.settingItem,
                  { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' },
                ]}
              >
                <View style={styles.settingInfo}>
                  <Text
                    style={[
                      styles.settingTitle,
                      { color: isDark ? '#F4F4F5' : '#000000' },
                    ]}
                  >
                    {setting.title}
                  </Text>
                  <Text
                    style={[
                      styles.settingDescription,
                      { color: isDark ? '#A1A1AA' : '#71717A' },
                    ]}
                  >
                    {setting.description}
                  </Text>
                </View>
                <View style={styles.settingControl}>
                  <Switch
                    value={preferences[setting.id] !== false}
                    onValueChange={() => handleToggleSetting(setting.id)}
                    trackColor={{
                      false: isDark ? '#71717A' : '#E5E5E5',
                      true: '#ae25c3',
                    }}
                    thumbColor="#FFFFFF"
                    ios_backgroundColor={isDark ? '#71717A' : '#E5E5E5'}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center', // Center the contentWrapper on web
  },
  contentWrapper: {
    flex: 1,
    width: '100%',
    ...(Platform.OS === 'web' && {
      // Apply maxWidth only on web
      maxWidth: 900,
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    width: '100%',
    ...(Platform.OS === 'web' && {
      // Apply maxWidth only on web
      maxWidth: 900,
    }),
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  title: {
    fontSize: 18,
    fontFamily: 'Roobert-Medium',
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  section: {
    paddingTop: 24,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'Roobert-Medium',
    marginBottom: 16,
    color: '#ae25c3', // Match app's theme color
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  settingInfo: {
    flex: 1,
    marginRight: 8,
  },
  settingTitle: {
    fontSize: 16,
    fontFamily: 'Roobert-Regular',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
  },
  settingControl: {
    marginLeft: 'auto',
  },
  errorText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
    fontFamily: 'Roobert-Regular',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 1000,
  },
  // Styles for SwitchToggle to match other screens
  switchContainer: {
    width: 48,
    height: 24,
    borderRadius: 12,
    padding: 2,
  },
  switchCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
});

export default NotificationsAndEmailScreen;

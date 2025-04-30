import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  Modal,
  Animated,
} from 'react-native'; // Added Platform, Modal
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  imageCacheService,
  clearCategoryCache,
} from '../../utils/ImageCacheService';
import { useTheme } from '../../context/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@rneui/themed';
import SwitchToggle from 'react-native-switch-toggle'; // Import SwitchToggle
import { useSettings } from '../../context/SettingsContext';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SettingsStackParamList } from '../../types/navigation';
import { useRouter } from 'expo-router';
import { useSettingsSync } from '../../hooks/useSettingsSync';

type AccountSettingsScreenNavigationProp =
  NativeStackNavigationProp<SettingsStackParamList>;

const AccountSettingsScreen = () => {
  // Correctly use isDarkMode from the context
  const { isDarkMode, toggleTheme } = useTheme();
  const isDark = isDarkMode; // Assign the boolean directly
  const {
    settings,
    loading: contextLoading,
    error,
    updateSettings,
    refreshSettings,
    settingsVersion,
  } = useSettings();
  const navigation = useNavigation<AccountSettingsScreenNavigationProp>();
  const router = useRouter();
  const isWeb = Platform.OS === 'web';
  const { logout } = useAuth();
  const [verificationSoon, setVerificationSoon] = useState(false);
  const [cacheModalVisible, setCacheModalVisible] = useState(false);
  const [cacheInfo, setCacheInfo] = useState({ size: 0, count: 0 });
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);
  const cacheModalAnim = useRef(new Animated.Value(0)).current;

  // Create a separate loading state only for initial load
  const [initialLoading, setInitialLoading] = useState(true);

  // Initialize local state from default values
  const [localShowFollowersModal, setLocalShowFollowersModal] = useState(true);
  const [localShowLikesModal, setLocalShowLikesModal] = useState(true);
  const [localProfileIsPublic, setLocalProfileIsPublic] = useState(true);

  // Initialize settings sync to ensure settings changes are detected
  const { checkForChanges, syncSettings } = useSettingsSync(true);

  // Reference to track update operations to prevent feedback loops
  const pendingUpdatesRef = useRef({
    followers: false,
    likes: false,
    theme: false,
  });

  // Storage keys for AsyncStorage
  const STORAGE_KEYS = {
    showFollowersModal: 'vestige-settings-show-followers-modal',
    showLikesModal: 'vestige-settings-show-likes-modal',
  };

  // Load local settings from AsyncStorage on mount and set up sync
  useEffect(() => {
    const loadLocalSettings = async () => {
      try {
        // Load settings from AsyncStorage
        const [followersModalValue, likesModalValue] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.showFollowersModal),
          AsyncStorage.getItem(STORAGE_KEYS.showLikesModal),
        ]);

        // Update state with stored values if they exist
        if (followersModalValue !== null) {
          setLocalShowFollowersModal(followersModalValue === 'true');
        }

        if (likesModalValue !== null) {
          setLocalShowLikesModal(likesModalValue === 'true');
        }

        console.log('[Settings] Loaded from AsyncStorage', {
          followers: followersModalValue,
          likes: likesModalValue,
        });

        // Set loading to false after loading local settings
        setInitialLoading(false);

        // Check for settings changes from other devices
        await checkForChanges(true);
      } catch (error) {
        console.error('Error loading settings from AsyncStorage:', error);
        setInitialLoading(false);
      }
    };

    // Load settings from local storage immediately
    loadLocalSettings();

    // Also refresh from server in the background
    refreshSettings();
  }, []);

  // If server settings change, sync with server - but avoid feedback loops
  useEffect(() => {
    if (!settings?.privacy) return;

    // Get AsyncStorage values to check if we need to sync
    const checkAndSyncWithServer = async () => {
      try {
        // Skip if there are pending updates to avoid feedback loops
        if (
          pendingUpdatesRef.current.followers ||
          pendingUpdatesRef.current.likes
        ) {
          console.log('[Settings] Skipping server sync due to pending updates');
          return;
        }

        const [followersModalValue, likesModalValue] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.showFollowersModal),
          AsyncStorage.getItem(STORAGE_KEYS.showLikesModal),
        ]);

        const serverFollowersValue =
          settings.privacy.showFollowersFollowing ?? true;
        const serverLikesValue = settings.privacy.showLikesModal ?? true;

        let needsLocalUpdate = false;

        // Check if server values differ from local values for followers
        if (
          followersModalValue === null ||
          String(serverFollowersValue) !== followersModalValue
        ) {
          setLocalShowFollowersModal(serverFollowersValue);
          await AsyncStorage.setItem(
            STORAGE_KEYS.showFollowersModal,
            String(serverFollowersValue)
          );
          needsLocalUpdate = true;
          console.log(
            '[Settings] Updated followers setting from server:',
            serverFollowersValue
          );
        }

        // Check if server values differ from local values for likes
        if (
          likesModalValue === null ||
          String(serverLikesValue) !== likesModalValue
        ) {
          setLocalShowLikesModal(serverLikesValue);
          await AsyncStorage.setItem(
            STORAGE_KEYS.showLikesModal,
            String(serverLikesValue)
          );
          needsLocalUpdate = true;
          console.log(
            '[Settings] Updated likes setting from server:',
            serverLikesValue
          );
        }

        // Check if theme needs updating
        const serverTheme = settings.theme || 'dark';
        if (
          serverTheme !== (isDark ? 'dark' : 'light') &&
          !pendingUpdatesRef.current.theme
        ) {
          console.log(
            '[Settings] Theme mismatch, server:',
            serverTheme,
            'local:',
            isDark ? 'dark' : 'light'
          );
          // Only toggle if different to avoid unnecessary toggles
          pendingUpdatesRef.current.theme = true;
          toggleTheme();
          pendingUpdatesRef.current.theme = false;
        }
      } catch (error) {
        console.error('Error syncing with server settings:', error);
      }
    };

    checkAndSyncWithServer();
  }, [settings?.privacy, settings?.theme, settingsVersion]);

  if (!settings) {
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

  // Ensure settings.privacy exists, or use default values
  const privacy = settings.privacy || { profileVisibility: 'public' };

  const handleToggleTheme = async () => {
    // Set the pending flag to prevent feedback loops
    pendingUpdatesRef.current.theme = true;

    // Toggle the theme in the ThemeContext
    toggleTheme();

    try {
      // Get the new theme (opposite of current)
      const newTheme = isDark ? 'light' : 'dark';
      console.log('[Theme Toggle] Updating theme to:', newTheme);

      // Update the server with the new setting
      await updateSettings({
        theme: newTheme,
        privacy: privacy, // Preserve existing privacy settings
      });

      console.log('[Theme Toggle] Theme updated on server to:', newTheme);
    } catch (err) {
      console.error('Failed to update theme setting:', err);
    } finally {
      // Reset the pending flag
      pendingUpdatesRef.current.theme = false;
    }
  };

  const handleToggleFollowersModal = async () => {
    // Immediately update local state and AsyncStorage for responsive UI
    const newValue = !localShowFollowersModal;
    setLocalShowFollowersModal(newValue);

    try {
      // Save to AsyncStorage immediately for persistence
      await AsyncStorage.setItem(
        STORAGE_KEYS.showFollowersModal,
        String(newValue)
      );
      console.log(
        `[Followers Toggle] Local state and AsyncStorage updated to: ${newValue}`
      );

      // Set pending update flag to true - tells useEffect to ignore this change
      pendingUpdatesRef.current.followers = true;

      // Then update the backend state asynchronously
      const currentSettings = settings;
      if (!currentSettings) return;

      const currentPrivacy = currentSettings.privacy || {
        profileVisibility: 'public',
      };
      const updatedPrivacy = {
        ...currentPrivacy,
        showFollowersFollowing: newValue,
      };

      console.log('[Followers Toggle] Sending update to server in background');

      // Don't await this call - let it update in the background
      updateSettings({ privacy: updatedPrivacy })
        .then(() =>
          console.log('[Followers Toggle] Server update completed successfully')
        )
        .catch((err) =>
          console.error(
            'Server update failed but local settings were saved:',
            err
          )
        )
        .finally(() => {
          // Always reset the pending update flag
          pendingUpdatesRef.current.followers = false;
        });
    } catch (err) {
      console.error('Failed to update followers modal setting:', err);
      // Only revert the UI if AsyncStorage update fails
      setLocalShowFollowersModal(!newValue);
      Alert.alert(
        'Update Failed',
        'Could not update the setting. Please try again.'
      );
    }
  };

  const handleToggleLikesModal = async () => {
    // Immediately update local state and AsyncStorage for responsive UI
    const newValue = !localShowLikesModal;
    setLocalShowLikesModal(newValue);

    try {
      // Save to AsyncStorage immediately for persistence
      await AsyncStorage.setItem(STORAGE_KEYS.showLikesModal, String(newValue));
      console.log(
        `[Likes Toggle] Local state and AsyncStorage updated to: ${newValue}`
      );

      // Set pending update flag to true - tells useEffect to ignore this change
      pendingUpdatesRef.current.likes = true;

      // Then update the backend state asynchronously
      const currentSettings = settings;
      if (!currentSettings) return;

      const currentPrivacy = currentSettings.privacy || {
        profileVisibility: 'public',
      };
      const updatedPrivacy = {
        ...currentPrivacy,
        showLikesModal: newValue,
      };

      console.log('[Likes Toggle] Sending update to server in background');

      // Don't await this call - let it update in the background
      updateSettings({ privacy: updatedPrivacy })
        .then(() =>
          console.log('[Likes Toggle] Server update completed successfully')
        )
        .catch((err) =>
          console.error(
            'Server update failed but local settings were saved:',
            err
          )
        )
        .finally(() => {
          // Always reset the pending update flag
          pendingUpdatesRef.current.likes = false;
        });
    } catch (err) {
      console.error('Failed to update likes modal setting:', err);
      // Only revert the UI if AsyncStorage update fails
      setLocalShowLikesModal(!newValue);
      Alert.alert(
        'Update Failed',
        'Could not update the setting. Please try again.'
      );
    }
  };

  const handleToggleProfileVisibility = async () => {
    try {
      const newVisibility =
        privacy.profileVisibility === 'public' ? 'private' : 'public';
      await updateSettings({
        privacy: {
          ...privacy,
          profileVisibility: newVisibility,
        },
      });
    } catch (err) {
      console.error('Failed to update profile visibility setting:', err);
    }
  };

  const handleDeleteAccount = () => {
    // Use the correct screen name for navigation
    if (isWeb) {
      // For web, use the Expo Router to navigate with the correct path
      router.push('/settings/delete-account');
    } else {
      try {
        // Check if the screen name is 'DeleteAccount' or 'DeleteUser'
        // @ts-ignore - We'll allow this navigation regardless of TypeScript errors
        // navigation.navigate('DeleteAccount');
        router.push('/delete-account');
      } catch (error) {
        console.log('Error navigating to delete account screen:', error);
        Alert.alert(
          'Navigation Error',
          'Could not navigate to the delete account screen.'
        );
      }
    }
  };

  const handleVerificationInfo = () => {
    setVerificationSoon(true);
    Alert.alert(
      'Account Verification',
      'Account verification is coming soon! Stay tuned for updates.',
      [{ text: 'OK' }]
    );
  };

  // Format bytes to human-readable format
  const formatBytes = (bytes: number, decimals = 2): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  // Handle showing the cache info modal
  const handleShowCacheInfo = async () => {
    try {
      // Fetch current cache information
      const info = await imageCacheService.getCacheInfo();
      setCacheInfo({
        size: info.totalSize,
        count: info.diskEntries,
      });
      setCacheCleared(false);
      setCacheModalVisible(true);

      // Animate modal opening
      Animated.timing(cacheModalAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } catch (error) {
      console.error('Error getting cache info:', error);
      Alert.alert('Error', 'Could not get cache information');
    }
  };

  // Handle clearing the cache
  const handleClearCache = async () => {
    if (clearingCache) return;

    setClearingCache(true);
    try {
      // Clear all image categories
      await clearCategoryCache('explore');
      await clearCategoryCache('posts');
      await clearCategoryCache('profile');
      await clearCategoryCache('stories');

      // Try to clear any other cached images
      try {
        await imageCacheService.clearCache();
      } catch (e) {
        console.error('Error during full cache clear:', e);
      }

      setCacheCleared(true);
      setClearingCache(false);
    } catch (error) {
      console.error('Error clearing cache:', error);
      setClearingCache(false);
      Alert.alert('Error', 'Could not clear cache');
    }
  };

  // Close the cache modal
  const closeCacheModal = () => {
    Animated.timing(cacheModalAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setCacheModalVisible(false);
    });
  };

  // Only show loader on initial load, not during toggle operations
  if (initialLoading && contextLoading) {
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

  // Handle back navigation in a safe way
  const handleBackNavigation = () => {
    if (isWeb) {
      // On web platform, always navigate back to the web dashboard
      console.log(
        '[AccountSettings] Web back navigation - returning to dashboard'
      );
      router.push('/web-dashboard');
    } else {
      // On native, we'll use the standard navigation
      try {
        navigation.canGoBack() ? navigation.goBack() : null;
      } catch (e) {
        console.log('No screens to go back to');
      }
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
      ]}
    >
      {/* Wrapper View for Max Width on Web */}
      <View style={styles.contentWrapper}>
        <ScrollView style={styles.scrollView}>
          {/* Header with back button */}
          <View
            style={[
              styles.header,
              {
                borderBottomColor: isDark ? '#1E1E1E' : '#E5E5E5',
                borderBottomWidth: 1,
                marginBottom: 10,
              },
            ]}
          >
            <TouchableOpacity
              style={styles.backButton}
              onPress={handleBackNavigation}
            >
              <Icon
                name="arrow-left"
                type="feather"
                color={isDark ? '#F4F4F5' : '#000000'}
                size={24}
              />
            </TouchableOpacity>
            <Text
              style={[
                styles.headerTitle,
                { color: isDark ? '#F4F4F5' : '#000000' },
              ]}
            >
              Account Settings
            </Text>
          </View>
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDark ? '#A1A1AA' : '#71717A' },
              ]}
            >
              Appearance
            </Text>
            <View
              style={[
                styles.menuItem,
                { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' },
              ]}
            >
              <Icon
                name={isDark ? 'moon' : 'sun'}
                type="feather"
                color={isDark ? '#F4F4F5' : '#000000'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDark ? '#F4F4F5' : '#000000' },
                ]}
              >
                {isDark ? 'Light Mode' : 'Dark Mode'}
              </Text>
              <View style={styles.settingControl}>
                {/* Use SwitchToggle */}
                <SwitchToggle
                  switchOn={isDark} // Represents Dark Mode state
                  onPress={handleToggleTheme}
                  circleColorOff={'#FFFFFF'} // White circle when off
                  circleColorOn={'#FFFFFF'} // White circle when on
                  backgroundColorOn={'#ae25c3'} // More vibrant indigo/purple
                  backgroundColorOff={isDark ? '#71717A' : '#E5E5E5'} // Grey based on theme
                  containerStyle={styles.switchContainer}
                  circleStyle={styles.switchCircle}
                  duration={300} // Add animation duration for smooth transition
                />
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDark ? '#A1A1AA' : '#71717A' },
              ]}
            >
              Profile Preferences
            </Text>
            <View
              style={[
                styles.menuItem,
                { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' },
              ]}
            >
              <Icon
                name="users"
                type="feather"
                color={isDark ? '#F4F4F5' : '#000000'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDark ? '#F4F4F5' : '#000000' },
                ]}
              >
                Show Followers Modal
              </Text>
              <View style={styles.settingControl}>
                {/* Use SwitchToggle */}
                <SwitchToggle
                  switchOn={localShowFollowersModal} // Use local state instead of settings directly
                  onPress={handleToggleFollowersModal}
                  circleColorOff={'#FFFFFF'} // White circle when off
                  circleColorOn={'#FFFFFF'} // White circle when on
                  backgroundColorOn={'#ae25c3'} // Vibrant magenta/purple
                  backgroundColorOff={isDark ? '#71717A' : '#E5E5E5'} // Grey based on theme
                  containerStyle={styles.switchContainer}
                  circleStyle={styles.switchCircle}
                  duration={300} // Add animation duration for smooth transition
                />
              </View>
            </View>

            <View
              style={[
                styles.menuItem,
                { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' },
              ]}
            >
              <Icon
                name="heart"
                type="feather"
                color={isDark ? '#F4F4F5' : '#000000'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDark ? '#F4F4F5' : '#000000' },
                ]}
              >
                Show Likes Modal
              </Text>
              <View style={styles.settingControl}>
                {/* Use SwitchToggle */}
                <SwitchToggle
                  switchOn={localShowLikesModal} // Use local state instead of settings directly
                  onPress={handleToggleLikesModal}
                  circleColorOff={'#FFFFFF'} // White circle when off
                  circleColorOn={'#FFFFFF'} // White circle when on
                  backgroundColorOn={'#ae25c3'} // More vibrant indigo/purple
                  backgroundColorOff={isDark ? '#71717A' : '#E5E5E5'} // Grey based on theme
                  containerStyle={styles.switchContainer}
                  circleStyle={styles.switchCircle}
                  duration={300} // Add animation duration for smooth transition
                />
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDark ? '#A1A1AA' : '#71717A' },
              ]}
            >
              Account Management
            </Text>
            <TouchableOpacity
              style={[
                styles.menuItem,
                { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' },
              ]}
              onPress={() => {
                if (isWeb) {
                  // For web, use the Expo Router
                  router.push('/update-email');
                } else {
                  // For native, use React Navigation
                  router.push('/update-email');
                }
              }}
            >
              <Icon
                name="mail"
                type="feather"
                color={isDark ? '#F4F4F5' : '#000000'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDark ? '#F4F4F5' : '#000000' },
                ]}
              >
                Update Email
              </Text>
              <Icon
                name="chevron-right"
                type="feather"
                color={isDark ? '#A1A1AA' : '#71717A'}
                size={18}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.menuItem,
                { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' },
              ]}
              onPress={() => {
                if (isWeb) {
                  // For web, use the Expo Router
                  router.push(
                    '/(app)/(stacks)/(main)/(settings)/notifications-and-email'
                  );
                } else {
                  // For native, use React Navigation
                  router.push(
                    '/(app)/(stacks)/(main)/(settings)/notifications-and-email'
                  );
                }
              }}
            >
              <Icon
                name="bell"
                type="feather"
                color={isDark ? '#F4F4F5' : '#000000'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDark ? '#F4F4F5' : '#000000' },
                ]}
              >
                Notifications & Email
              </Text>
              <Icon
                name="chevron-right"
                type="feather"
                color={isDark ? '#A1A1AA' : '#71717A'}
                size={18}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <TouchableOpacity
              style={[
                styles.menuItem,
                { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' },
              ]}
              onPress={handleShowCacheInfo}
            >
              <Icon
                name="hard-drive"
                type="feather"
                color={isDark ? '#F4F4F5' : '#000000'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDark ? '#F4F4F5' : '#000000' },
                ]}
              >
                Storage & Cache
              </Text>
              <Icon
                name="chevron-right"
                type="feather"
                color={isDark ? '#A1A1AA' : '#71717A'}
                size={18}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDark ? '#A1A1AA' : '#71717A' },
              ]}
            >
              Features Under Development
            </Text>

            <View
              style={[
                styles.menuItem,
                { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' },
              ]}
            >
              <Icon
                name="lock"
                type="feather"
                color={isDark ? '#84848D' : '#A3A3A3'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDark ? '#84848D' : '#A3A3A3' },
                ]}
              >
                Private Profile
                <Text
                  style={{
                    color: isDark ? '#84848D' : '#A3A3A3',
                    fontStyle: 'italic',
                    fontSize: 14,
                  }}
                >
                  {' '}
                  (Coming Soon)
                </Text>
              </Text>
              <View style={styles.settingControl}>
                {/* Disabled toggle (always off) */}
                <View style={{ opacity: 0.7 }}>
                  <SwitchToggle
                    switchOn={false}
                    onPress={() => {
                      // Show a message about the feature being disabled
                      Alert.alert(
                        'Coming Soon',
                        'Private profiles will be available in a future update.'
                      );
                    }}
                    circleColorOff={'#FFFFFF'}
                    circleColorOn={'#FFFFFF'}
                    backgroundColorOn={'#ae25c3'}
                    backgroundColorOff={isDark ? '#3F3F46' : '#D4D4D8'} // Darker grey to indicate disabled
                    containerStyle={styles.switchContainer}
                    circleStyle={styles.switchCircle}
                    duration={300}
                  />
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.menuItem,
                { borderColor: isDark ? '#1E1E1E' : '#E5E5E5', opacity: 0.8 },
              ]}
              onPress={() => {
                Alert.alert(
                  'Coming Soon',
                  'Account verification will be available in a future update.'
                );
              }}
            >
              <Icon
                name="check-circle"
                type="feather"
                color={isDark ? '#84848D' : '#A3A3A3'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDark ? '#84848D' : '#A3A3A3' },
                ]}
              >
                Account Verification
                <Text style={{ fontStyle: 'italic', fontSize: 14 }}>
                  {' '}
                  (Coming Soon)
                </Text>
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.section, styles.dangerSection]}>
            <TouchableOpacity
              style={[
                styles.menuItem,
                { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' },
              ]}
              onPress={handleDeleteAccount}
            >
              <Icon name="trash-2" type="feather" color="#EF4444" size={20} />
              <Text style={[styles.menuText, { color: '#EF4444' }]}>
                Delete Account
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
      {/* End Wrapper View */}

      {/* Cache Info Modal */}
      <Modal
        animationType="none"
        transparent={true}
        visible={cacheModalVisible}
        onRequestClose={closeCacheModal}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.modalContent,
              {
                backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF',
                transform: [
                  {
                    translateY: cacheModalAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [300, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            {/* Modal Handle Bar */}
            <View style={styles.modalHandle} />

            {/* Modal Title */}
            <Text
              style={[
                styles.modalTitle,
                { color: isDark ? '#FFFFFF' : '#000000' },
              ]}
            >
              Storage & Cache
            </Text>

            {/* Modal Content */}
            <View style={styles.modalContentBody}>
              {!cacheCleared ? (
                <>
                  <Text
                    style={[
                      styles.modalText,
                      { color: isDark ? '#CCCCCC' : '#333333' },
                    ]}
                  >
                    You currently have {cacheInfo.count} cached images
                  </Text>
                  <Text
                    style={[
                      styles.modalText,
                      {
                        marginBottom: 20,
                        color: isDark ? '#CCCCCC' : '#333333',
                      },
                    ]}
                  >
                    using {formatBytes(cacheInfo.size)} of storage space
                  </Text>
                  <Text
                    style={[
                      styles.modalSubtext,
                      { color: isDark ? '#A1A1AA' : '#71717A' },
                    ]}
                  >
                    Clearing the cache will free up storage space on your
                    device. Images will be redownloaded at highest quality when
                    needed.
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.clearButton,
                      clearingCache ? styles.buttonDisabled : null,
                      { backgroundColor: '#ae25c3' },
                    ]}
                    onPress={handleClearCache}
                    disabled={clearingCache}
                  >
                    {clearingCache ? (
                      <View style={styles.buttonInner}>
                        <ActivityIndicator size="small" color="#FFFFFF" />
                        <Text style={styles.buttonText}>Clearing...</Text>
                      </View>
                    ) : (
                      <Text style={styles.buttonText}>Clear Cache</Text>
                    )}
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Icon
                    name="check-circle"
                    type="feather"
                    color={isDark ? '#4ADE80' : '#10B981'}
                    size={40}
                    style={{ marginBottom: 16 }}
                  />
                  <Text
                    style={[
                      styles.modalText,
                      { color: isDark ? '#CCCCCC' : '#333333' },
                    ]}
                  >
                    Cache Cleared!
                  </Text>
                  <Text
                    style={[
                      styles.modalText,
                      { color: isDark ? '#CCCCCC' : '#333333' },
                    ]}
                  >
                    {formatBytes(cacheInfo.size)} of storage freed
                  </Text>
                </>
              )}
            </View>

            {/* Close Button */}
            <TouchableOpacity
              style={[
                styles.clearButton,
                {
                  backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
                  marginTop: cacheCleared ? 20 : 0,
                },
              ]}
              onPress={closeCacheModal}
            >
              <Text
                style={{
                  color: isDark ? '#FFFFFF' : '#000000',
                  fontFamily: 'Roobert-Medium',
                }}
              >
                Close
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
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
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    width: '100%',
    ...(Platform.OS === 'web' && {
      // Apply maxWidth only on web
      maxWidth: 900,
    }),
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Roobert-Medium',
    marginLeft: 12,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    paddingTop: 24,
    paddingHorizontal: 16,
  },
  dangerSection: {
    marginTop: 24,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'Roobert-Medium',
    marginBottom: 16,
    color: '#ae25c3', // Updated to the requested magenta/purple
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  menuText: {
    fontSize: 16,
    fontFamily: 'Roobert-Regular',
    marginLeft: 12,
    flex: 1,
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
  visibilityButton: {
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ae25c3', // Match the toggle color
  },
  // Styles for SwitchToggle
  switchContainer: {
    width: 48, // Adjust size as needed
    height: 24, // Adjust size as needed
    borderRadius: 12, // Half of height
    padding: 2, // Padding inside the container
  },
  switchCircle: {
    width: 20, // Adjust size as needed
    height: 20, // Adjust size as needed
    borderRadius: 10, // Half of width/height
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 30,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    minHeight: 320,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#767676',
    borderRadius: 2,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Roobert-Medium',
    marginBottom: 20,
  },
  modalText: {
    fontSize: 16,
    fontFamily: 'Roobert-Regular',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalSubtext: {
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  modalContentBody: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    width: '100%',
  },
  clearButton: {
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 10,
    marginTop: 10,
    alignItems: 'center',
    justifyContent: 'center',
    width: '80%',
  },
  buttonText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 16,
    textAlign: 'center',
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});

export default AccountSettingsScreen;

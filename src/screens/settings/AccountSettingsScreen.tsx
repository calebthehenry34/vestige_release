import React, { useState, useEffect, useRef, useCallback } from 'react';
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

// Storage keys for AsyncStorage
const STORAGE_KEYS = {
  showFollowersModal: 'vestige-settings-show-followers-modal',
  showLikesModal: 'vestige-settings-show-likes-modal',
} as const;

type AccountSettingsScreenNavigationProp =
  NativeStackNavigationProp<SettingsStackParamList>;

const AccountSettingsScreen = () => {
  // 1. Context hooks - always called first
  const { isDarkMode, toggleTheme } = useTheme();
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
  const { checkForChanges, syncSettings } = useSettingsSync(true);

  // Ensure settings.privacy exists
  const privacy = settings?.privacy || { profileVisibility: 'public' };

  // 2. State hooks - always called in the same order
  const [initialLoading, setInitialLoading] = useState(true);
  const [localShowFollowersModal, setLocalShowFollowersModal] = useState(true);
  const [localShowLikesModal, setLocalShowLikesModal] = useState(true);
  const [cacheModalVisible, setCacheModalVisible] = useState(false);
  const [cacheInfo, setCacheInfo] = useState({ size: 0, count: 0 });
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);
  const [verificationSoon, setVerificationSoon] = useState(false);

  // 3. Refs - always called in the same order
  const cacheModalAnim = useRef(new Animated.Value(0)).current;
  const pendingUpdatesRef = useRef({
    followers: false,
    likes: false,
    theme: false,
  });

  // 4. Callback hooks - always called in the same order
  const loadLocalSettings = useCallback(async () => {
    try {
      const [followersModalValue, likesModalValue] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.showFollowersModal),
        AsyncStorage.getItem(STORAGE_KEYS.showLikesModal),
      ]);

      if (followersModalValue !== null) {
        setLocalShowFollowersModal(followersModalValue === 'true');
      }

      if (likesModalValue !== null) {
        setLocalShowLikesModal(likesModalValue === 'true');
      }

      setInitialLoading(false);
      await checkForChanges(true);
    } catch (error) {
      console.error('Error loading settings from AsyncStorage:', error);
      setInitialLoading(false);
    }
  }, [checkForChanges]);

  const syncWithServer = useCallback(async () => {
    if (!settings?.privacy) return;

    try {
      if (
        pendingUpdatesRef.current.followers ||
        pendingUpdatesRef.current.likes
      ) {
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
      }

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
      }

      const serverTheme = settings.theme;
      if (
        serverTheme !== (isDarkMode ? 'dark' : 'light') &&
        !pendingUpdatesRef.current.theme
      ) {
        pendingUpdatesRef.current.theme = true;
        // toggleTheme();
        pendingUpdatesRef.current.theme = false;
      }
    } catch (error) {
      console.error('Error syncing with server settings:', error);
    }
  }, [settings?.privacy, settings?.theme, isDarkMode, toggleTheme]);

  const handleToggleTheme = useCallback(async () => {
    try {
      pendingUpdatesRef.current.theme = true;
      const newTheme = isDarkMode ? 'light' : 'dark';

      toggleTheme();

      await updateSettings({
        theme: newTheme,
        privacy: settings?.privacy || { profileVisibility: 'public' },
      });
    } catch (err) {
      console.error('Failed to update theme setting:', err);
      toggleTheme();
    } finally {
      pendingUpdatesRef.current.theme = false;
    }
  }, [isDarkMode, toggleTheme, updateSettings, settings?.privacy]);

  const handleToggleFollowersModal = useCallback(async () => {
    const newValue = !localShowFollowersModal;

    try {
      setLocalShowFollowersModal(newValue);
      await AsyncStorage.setItem(
        STORAGE_KEYS.showFollowersModal,
        String(newValue)
      );

      pendingUpdatesRef.current.followers = true;

      const updatedPrivacy = {
        ...(settings?.privacy || { profileVisibility: 'public' }),
        showFollowersFollowing: newValue,
      };

      await updateSettings({ privacy: updatedPrivacy });
    } catch (err) {
      console.error('Failed to update followers modal setting:', err);
      setLocalShowFollowersModal(!newValue);
      Alert.alert(
        'Update Failed',
        'Could not update the setting. Please try again.'
      );
    } finally {
      pendingUpdatesRef.current.followers = false;
    }
  }, [localShowFollowersModal, settings?.privacy, updateSettings]);

  const handleToggleLikesModal = useCallback(async () => {
    const newValue = !localShowLikesModal;

    try {
      setLocalShowLikesModal(newValue);
      await AsyncStorage.setItem(STORAGE_KEYS.showLikesModal, String(newValue));

      pendingUpdatesRef.current.likes = true;

      const updatedPrivacy = {
        ...(settings?.privacy || { profileVisibility: 'public' }),
        showLikesModal: newValue,
      };

      await updateSettings({ privacy: updatedPrivacy });
    } catch (err) {
      console.error('Failed to update likes modal setting:', err);
      setLocalShowLikesModal(!newValue);
      Alert.alert(
        'Update Failed',
        'Could not update the setting. Please try again.'
      );
    } finally {
      pendingUpdatesRef.current.likes = false;
    }
  }, [localShowLikesModal, settings?.privacy, updateSettings]);

  const handleToggleProfileVisibility = useCallback(async () => {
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
      Alert.alert(
        'Update Failed',
        'Could not update profile visibility. Please try again.'
      );
    }
  }, [privacy, updateSettings]);

  const handleShowCacheInfo = useCallback(async () => {
    try {
      const info = await imageCacheService.getCacheInfo();
      setCacheInfo({
        size: info.totalSize,
        count: info.diskEntries,
      });
      setCacheCleared(false);
      setCacheModalVisible(true);

      Animated.timing(cacheModalAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } catch (error) {
      console.error('Error getting cache info:', error);
      Alert.alert('Error', 'Could not get cache information');
    }
  }, [cacheModalAnim]);

  const handleClearCache = useCallback(async () => {
    if (clearingCache) return;

    setClearingCache(true);
    try {
      await Promise.all([
        clearCategoryCache('explore'),
        clearCategoryCache('posts'),
        clearCategoryCache('profile'),
        clearCategoryCache('stories'),
      ]);

      await imageCacheService.clearCache();

      setCacheCleared(true);
    } catch (error) {
      console.error('Error clearing cache:', error);
      Alert.alert(
        'Error',
        'Could not clear cache completely. Please try again.'
      );
    } finally {
      setClearingCache(false);
    }
  }, [clearingCache]);

  const closeCacheModal = useCallback(() => {
    Animated.timing(cacheModalAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setCacheModalVisible(false);
    });
  }, [cacheModalAnim]);

  const handleBackNavigation = useCallback(() => {
    if (isWeb) {
      router.push('/web-dashboard');
    } else {
      try {
        navigation.canGoBack() ? navigation.goBack() : null;
      } catch (e) {
        console.log('No screens to go back to');
      }
    }
  }, [isWeb, router, navigation]);

  const handleDeleteAccount = useCallback(() => {
    if (isWeb) {
      router.push('/(app)/(stacks)/(main)/(settings)/delete-account');
    } else {
      try {
        router.push('/(app)/(stacks)/(main)/(settings)/delete-account');
      } catch (error) {
        console.log('Error navigating to delete account screen:', error);
        Alert.alert(
          'Navigation Error',
          'Could not navigate to the delete account screen.'
        );
      }
    }
  }, [isWeb, router]);

  const handleVerificationInfo = useCallback(() => {
    setVerificationSoon(true);
    Alert.alert(
      'Account Verification',
      'Account verification is coming soon! Stay tuned for updates.',
      [{ text: 'OK' }]
    );
  }, []);

  // 5. Effect hooks - always called in the same order
  useEffect(() => {
    loadLocalSettings();
    refreshSettings();
  }, []);

  useEffect(() => {
    syncWithServer();
  }, [settings?.privacy, settings?.theme, settingsVersion, syncWithServer]);

  // 6. Early returns - after all hooks are called
  if (initialLoading && contextLoading) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { backgroundColor: isDarkMode ? '#121212' : '#FFFFFF' },
        ]}
      >
        <ActivityIndicator
          size="large"
          color={isDarkMode ? '#F4F4F5' : '#000000'}
        />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { backgroundColor: isDarkMode ? '#121212' : '#FFFFFF' },
        ]}
      >
        <Text
          style={[
            styles.errorText,
            { color: isDarkMode ? '#F4F4F5' : '#000000' },
          ]}
        >
          {error}
        </Text>
      </SafeAreaView>
    );
  }

  // Format bytes to human-readable format
  const formatBytes = (bytes: number, decimals = 2): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  // Rest of the component remains the same...
  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#121212' : '#FFFFFF' },
      ]}
    >
      <View style={styles.contentWrapper}>
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View
            style={[
              styles.header,
              { borderBottomColor: isDarkMode ? '#1E1E1E' : '#E5E5E5' },
            ]}
          >
            <TouchableOpacity
              style={styles.backButton}
              onPress={handleBackNavigation}
            >
              <Icon
                name="arrow-left"
                type="feather"
                color={isDarkMode ? '#F4F4F5' : '#000000'}
                size={24}
              />
            </TouchableOpacity>
            <Text
              style={[
                styles.headerTitle,
                { color: isDarkMode ? '#F4F4F5' : '#000000' },
              ]}
            >
              Account Settings
            </Text>
          </View>

          {/* Appearance Section */}
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDarkMode ? '#A1A1AA' : '#71717A' },
              ]}
            >
              Appearance
            </Text>
            <View
              style={[
                styles.menuItem,
                { borderColor: isDarkMode ? '#1E1E1E' : '#E5E5E5' },
              ]}
            >
              <Icon
                name={isDarkMode ? 'moon' : 'sun'}
                type="feather"
                color={isDarkMode ? '#F4F4F5' : '#000000'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDarkMode ? '#F4F4F5' : '#000000' },
                ]}
              >
                Dark Mode
              </Text>
              <View style={styles.settingControl}>
                <SwitchToggle
                  switchOn={isDarkMode}
                  onPress={handleToggleTheme}
                  circleColorOff="#FFFFFF"
                  circleColorOn="#FFFFFF"
                  backgroundColorOn="#ae25c3"
                  backgroundColorOff={isDarkMode ? '#71717A' : '#E5E5E5'}
                  containerStyle={styles.switchContainer}
                  circleStyle={styles.switchCircle}
                  duration={300}
                />
              </View>
            </View>
          </View>

          {/* Profile Preferences Section */}
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDarkMode ? '#A1A1AA' : '#71717A' },
              ]}
            >
              Profile Preferences
            </Text>
            <View
              style={[
                styles.menuItem,
                { borderColor: isDarkMode ? '#1E1E1E' : '#E5E5E5' },
              ]}
            >
              <Icon
                name="users"
                type="feather"
                color={isDarkMode ? '#F4F4F5' : '#000000'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDarkMode ? '#F4F4F5' : '#000000' },
                ]}
              >
                Show Followers Modal
              </Text>
              <View style={styles.settingControl}>
                <SwitchToggle
                  switchOn={localShowFollowersModal}
                  onPress={handleToggleFollowersModal}
                  circleColorOff="#FFFFFF"
                  circleColorOn="#FFFFFF"
                  backgroundColorOn="#ae25c3"
                  backgroundColorOff={isDarkMode ? '#71717A' : '#E5E5E5'}
                  containerStyle={styles.switchContainer}
                  circleStyle={styles.switchCircle}
                  duration={300}
                />
              </View>
            </View>

            <View
              style={[
                styles.menuItem,
                { borderColor: isDarkMode ? '#1E1E1E' : '#E5E5E5' },
              ]}
            >
              <Icon
                name="heart"
                type="feather"
                color={isDarkMode ? '#F4F4F5' : '#000000'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDarkMode ? '#F4F4F5' : '#000000' },
                ]}
              >
                Show Likes Modal
              </Text>
              <View style={styles.settingControl}>
                <SwitchToggle
                  switchOn={localShowLikesModal}
                  onPress={handleToggleLikesModal}
                  circleColorOff="#FFFFFF"
                  circleColorOn="#FFFFFF"
                  backgroundColorOn="#ae25c3"
                  backgroundColorOff={isDarkMode ? '#71717A' : '#E5E5E5'}
                  containerStyle={styles.switchContainer}
                  circleStyle={styles.switchCircle}
                  duration={300}
                />
              </View>
            </View>
          </View>

          {/* Account Management Section */}
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDarkMode ? '#A1A1AA' : '#71717A' },
              ]}
            >
              Account Management
            </Text>
            <TouchableOpacity
              style={[
                styles.menuItem,
                { borderColor: isDarkMode ? '#1E1E1E' : '#E5E5E5' },
              ]}
              onPress={() => router.push('/update-email')}
            >
              <Icon
                name="mail"
                type="feather"
                color={isDarkMode ? '#F4F4F5' : '#000000'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDarkMode ? '#F4F4F5' : '#000000' },
                ]}
              >
                Update Email
              </Text>
              <Icon
                name="chevron-right"
                type="feather"
                color={isDarkMode ? '#A1A1AA' : '#71717A'}
                size={18}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.menuItem,
                { borderColor: isDarkMode ? '#1E1E1E' : '#E5E5E5' },
              ]}
              onPress={() =>
                router.push(
                  '/(app)/(stacks)/(main)/(settings)/notifications-and-email'
                )
              }
            >
              <Icon
                name="bell"
                type="feather"
                color={isDarkMode ? '#F4F4F5' : '#000000'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDarkMode ? '#F4F4F5' : '#000000' },
                ]}
              >
                Notifications & Email
              </Text>
              <Icon
                name="chevron-right"
                type="feather"
                color={isDarkMode ? '#A1A1AA' : '#71717A'}
                size={18}
              />
            </TouchableOpacity>
          </View>

          {/* Storage Section */}
          <View style={styles.section}>
            <TouchableOpacity
              style={[
                styles.menuItem,
                { borderColor: isDarkMode ? '#1E1E1E' : '#E5E5E5' },
              ]}
              onPress={handleShowCacheInfo}
            >
              <Icon
                name="hard-drive"
                type="feather"
                color={isDarkMode ? '#F4F4F5' : '#000000'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDarkMode ? '#F4F4F5' : '#000000' },
                ]}
              >
                Storage & Cache
              </Text>
              <Icon
                name="chevron-right"
                type="feather"
                color={isDarkMode ? '#A1A1AA' : '#71717A'}
                size={18}
              />
            </TouchableOpacity>
          </View>

          {/* Features Under Development Section */}
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDarkMode ? '#A1A1AA' : '#71717A' },
              ]}
            >
              Features Under Development
            </Text>

            <View
              style={[
                styles.menuItem,
                { borderColor: isDarkMode ? '#1E1E1E' : '#E5E5E5' },
              ]}
            >
              <Icon
                name="lock"
                type="feather"
                color={isDarkMode ? '#84848D' : '#A3A3A3'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDarkMode ? '#84848D' : '#A3A3A3' },
                ]}
              >
                Private Profile
                <Text style={{ fontStyle: 'italic', fontSize: 14 }}>
                  {' '}
                  (Coming Soon)
                </Text>
              </Text>
              <View style={styles.settingControl}>
                <View style={{ opacity: 0.7 }}>
                  <SwitchToggle
                    switchOn={false}
                    onPress={() =>
                      Alert.alert(
                        'Coming Soon',
                        'Private profiles will be available in a future update.'
                      )
                    }
                    circleColorOff="#FFFFFF"
                    circleColorOn="#FFFFFF"
                    backgroundColorOn="#ae25c3"
                    backgroundColorOff={isDarkMode ? '#3F3F46' : '#D4D4D8'}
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
                {
                  borderColor: isDarkMode ? '#1E1E1E' : '#E5E5E5',
                  opacity: 0.8,
                },
              ]}
              onPress={() =>
                Alert.alert(
                  'Coming Soon',
                  'Account verification will be available in a future update.'
                )
              }
            >
              <Icon
                name="check-circle"
                type="feather"
                color={isDarkMode ? '#84848D' : '#A3A3A3'}
                size={20}
              />
              <Text
                style={[
                  styles.menuText,
                  { color: isDarkMode ? '#84848D' : '#A3A3A3' },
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

          {/* Danger Section */}
          <View style={[styles.section, styles.dangerSection]}>
            <TouchableOpacity
              style={[
                styles.menuItem,
                { borderColor: isDarkMode ? '#1E1E1E' : '#E5E5E5' },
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
                backgroundColor: isDarkMode ? '#1E1E1E' : '#FFFFFF',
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
            <View style={styles.modalHandle} />
            <Text
              style={[
                styles.modalTitle,
                { color: isDarkMode ? '#FFFFFF' : '#000000' },
              ]}
            >
              Storage & Cache
            </Text>

            <View style={styles.modalContentBody}>
              {!cacheCleared ? (
                <>
                  <Text
                    style={[
                      styles.modalText,
                      { color: isDarkMode ? '#CCCCCC' : '#333333' },
                    ]}
                  >
                    You currently have {cacheInfo.count} cached images
                  </Text>
                  <Text
                    style={[
                      styles.modalText,
                      {
                        marginBottom: 20,
                        color: isDarkMode ? '#CCCCCC' : '#333333',
                      },
                    ]}
                  >
                    using {formatBytes(cacheInfo.size)} of storage space
                  </Text>
                  <Text
                    style={[
                      styles.modalSubtext,
                      { color: isDarkMode ? '#A1A1AA' : '#71717A' },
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
                    color={isDarkMode ? '#4ADE80' : '#10B981'}
                    size={40}
                    style={{ marginBottom: 16 }}
                  />
                  <Text
                    style={[
                      styles.modalText,
                      { color: isDarkMode ? '#CCCCCC' : '#333333' },
                    ]}
                  >
                    Cache Cleared!
                  </Text>
                  <Text
                    style={[
                      styles.modalText,
                      { color: isDarkMode ? '#CCCCCC' : '#333333' },
                    ]}
                  >
                    {formatBytes(cacheInfo.size)} of storage freed
                  </Text>
                </>
              )}
            </View>

            <TouchableOpacity
              style={[
                styles.clearButton,
                {
                  backgroundColor: isDarkMode ? '#2A2A2A' : '#F5F5F5',
                  marginTop: cacheCleared ? 20 : 0,
                },
              ]}
              onPress={closeCacheModal}
            >
              <Text
                style={{
                  color: isDarkMode ? '#FFFFFF' : '#000000',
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
    alignItems: 'center',
  },
  contentWrapper: {
    flex: 1,
    width: '100%',
    ...(Platform.OS === 'web' && {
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
    color: '#ae25c3',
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

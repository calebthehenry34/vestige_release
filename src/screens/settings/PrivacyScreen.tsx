import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Text } from '@rneui/themed';
import { useTheme } from '../../context/ThemeContext';
import {
  useNavigation,
  CompositeNavigationProp,
} from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import {
  SettingsStackParamList,
  RootStackParamList,
} from '../../types/navigation';
import { useAuth } from '../../context/AuthContext';
import Icon from 'react-native-vector-icons/Ionicons';
import settingsService from '../../services/settingsService';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { showMessage } from 'react-native-flash-message';

interface PrivacySettings {
  isPrivate: boolean;
  showLikesModal?: boolean;
  showFollowersFollowing?: boolean;
}

const createStyles = (isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#121212' : '#FFFFFF',
    },
    section: {
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
    },
    sectionTitle: {
      fontSize: 16,
      fontFamily: 'Roobert-Medium',
      color: isDark ? '#F4F4F5' : '#262626',
      marginBottom: 8,
    },
    sectionDescription: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
      marginBottom: 16,
    },
    settingRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 12,
    },
    settingLabel: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#F4F4F5' : '#262626',
      flex: 1,
      marginRight: 16,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      height: 56,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
    },
    backButton: {
      padding: 8,
      marginRight: 12,
    },
    headerTitle: {
      fontSize: 18,
      fontFamily: 'Roobert-Medium',
      color: isDark ? '#F4F4F5' : '#262626',
    },
    modalContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      width: '80%',
      borderRadius: 12,
      padding: 20,
      alignItems: 'center',
    },
    modalTitle: {
      fontSize: 18,
      fontFamily: 'Roobert-Medium',
      marginBottom: 16,
      textAlign: 'center',
    },
    modalDescription: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      marginBottom: 24,
      textAlign: 'left',
      lineHeight: 20,
    },
    modalButtons: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      width: '100%',
    },
    modalButton: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 8,
      marginHorizontal: 8,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
    },
    cancelButton: {
      backgroundColor: '#6B7280',
    },
    confirmButton: {
      backgroundColor: '#2196F3',
    },
    buttonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontFamily: 'Roobert-Medium',
      textAlign: 'center',
      marginRight: 8,
    },
    disabledButton: {
      opacity: 0.5,
    },
  });

type PrivacyScreenNavigationProp = CompositeNavigationProp<
  StackNavigationProp<SettingsStackParamList, 'Privacy'>,
  StackNavigationProp<RootStackParamList>
>;

const PrivacyScreen = () => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const navigation = useNavigation<PrivacyScreenNavigationProp>();
  const { isAuthenticated, refreshToken, accessToken } = useAuth();
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [settings, setSettings] = useState<PrivacySettings>({
    isPrivate: false,
    showLikesModal: true,
    showFollowersFollowing: true,
  });

  useEffect(() => {
    const init = async () => {
      if (!isAuthenticated || !accessToken) {
        navigation.navigate('Login');
        return;
      }
      try {
        const tokenValid = await refreshToken();
        if (!tokenValid) {
          navigation.navigate('Login');
          return;
        }
        await loadPrivacySettings();
      } catch (error) {
        console.error('Failed to initialize privacy settings:', error);
        navigation.navigate('Login');
      }
    };
    init();
  }, [isAuthenticated, accessToken]);

  const loadPrivacySettings = async () => {
    try {
      const tokenValid = await refreshToken();
      if (!tokenValid) {
        navigation.navigate('Login');
        return;
      }
      const response = await settingsService.getPrivacySettings();
      setSettings(response);
    } catch (error) {
      showMessage({
        message: 'Error loading privacy settings',
        type: 'danger',
      });
      // Set default settings if loading fails
      setSettings({
        isPrivate: false,
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePrivacyConfirm = async (confirmed: boolean) => {
    if (updating || !isAuthenticated) return; // Prevent updates if not authenticated
    setShowPrivacyModal(false);
    if (!confirmed) return;

    setUpdating(true);
    const tokenValid = await refreshToken();
    if (!tokenValid) {
      navigation.navigate('Login');
      return;
    }
    const newPrivateState = !settings.isPrivate;
    console.log('Starting privacy update:', {
      currentState: settings.isPrivate,
      newState: newPrivateState,
    });

    try {
      // Create updated settings object
      const updatedSettings = {
        ...settings,
        isPrivate: newPrivateState,
      };

      // Update local state first for immediate feedback
      setSettings(updatedSettings);

      // Send update to server
      console.log('Sending to server:', updatedSettings);
      const response =
        await settingsService.updatePrivacySettings(updatedSettings);
      console.log('Server response:', response);

      // Verify the response
      if (!response || typeof response.isPrivate !== 'boolean') {
        throw new Error('Invalid response format from server');
      }

      // Double check the state was updated correctly
      if (response.isPrivate !== newPrivateState) {
        throw new Error('Server state mismatch');
      }

      // Update was successful
      console.log('Privacy update successful:', response);
      showMessage({
        message: `Account is now ${response.isPrivate ? 'private' : 'public'}`,
        type: 'success',
      });

      // Refresh settings to ensure we're in sync
      const refreshedSettings = await settingsService.getPrivacySettings();
      console.log('Refreshed settings:', refreshedSettings);
      setSettings(refreshedSettings);
    } catch (error) {
      console.error('Privacy update error:', error);

      // Revert to previous state
      setSettings({
        ...settings,
        isPrivate: !newPrivateState,
      });

      showMessage({
        message: 'Failed to update privacy settings',
        type: 'danger',
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleToggle = async (key: keyof PrivacySettings) => {
    if (updating || !isAuthenticated) return; // Prevent updates if not authenticated

    if (key === 'isPrivate') {
      setShowPrivacyModal(true);
      return;
    }

    setUpdating(true);
    const newValue = !settings[key];
    const previousSettings = { ...settings };

    try {
      // Update local state first for immediate feedback
      setSettings({
        ...settings,
        [key]: newValue,
      });

      // Send update to server
      const response = await settingsService.updatePrivacySettings({
        ...settings,
        [key]: newValue,
      });

      // Verify the response
      if (!response || typeof response[key] !== 'boolean') {
        throw new Error('Invalid response format from server');
      }

      // Double check the state was updated correctly
      if (response[key] !== newValue) {
        throw new Error('Server state mismatch');
      }

      showMessage({
        message: 'Settings updated successfully',
        type: 'success',
      });
    } catch (error) {
      console.error('Settings update error:', error);

      // Revert to previous state
      setSettings(previousSettings);

      showMessage({
        message: 'Failed to update settings',
        type: 'danger',
      });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  const styles = createStyles(isDark);

  const renderPrivacyModal = () => (
    <Modal
      animationType="fade"
      transparent={true}
      visible={showPrivacyModal}
      onRequestClose={() => !updating && setShowPrivacyModal(false)}
    >
      <View
        style={[
          styles.modalContainer,
          { backgroundColor: isDark ? 'rgba(0,0,0,0.9)' : 'rgba(0,0,0,0.5)' },
        ]}
      >
        <View
          style={[
            styles.modalContent,
            { backgroundColor: isDark ? '#262626' : '#FFFFFF' },
          ]}
        >
          <Text
            style={[
              styles.modalTitle,
              { color: isDark ? '#F4F4F5' : '#262626' },
            ]}
          >
            {settings.isPrivate
              ? 'Make Account Public?'
              : 'Make Account Private?'}
          </Text>
          <Text
            style={[
              styles.modalDescription,
              { color: isDark ? '#A3A3A3' : '#525252' },
            ]}
          >
            {settings.isPrivate
              ? 'When your account is public:\n• Anyone can see your posts\n• Anyone can follow you\n• Your content can appear in search results'
              : 'When your account is private:\n• Only approved followers can see your posts\n• New followers must be approved\n• Your content is hidden from search results'}
          </Text>
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[
                styles.modalButton,
                styles.cancelButton,
                updating && styles.disabledButton,
              ]}
              onPress={() => handlePrivacyConfirm(false)}
              disabled={updating}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.modalButton,
                styles.confirmButton,
                updating && styles.disabledButton,
              ]}
              onPress={() => handlePrivacyConfirm(true)}
              disabled={updating}
            >
              <Text style={styles.buttonText}>Confirm</Text>
              {updating && <ActivityIndicator size="small" color="#FFFFFF" />}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          disabled={updating}
        >
          <Icon
            name="chevron-back"
            size={24}
            color={isDark ? '#F4F4F5' : '#262626'}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Privacy Settings</Text>
      </View>

      <ScrollView>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Privacy</Text>
          <Text style={styles.sectionDescription}>
            Control who can see your content and how they can interact with you
          </Text>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Private Account</Text>
            <Switch
              value={settings.isPrivate}
              onValueChange={() => handleToggle('isPrivate')}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.isPrivate ? '#2196F3' : '#f4f3f4'}
              disabled={updating}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Social Privacy</Text>
          <Text style={styles.sectionDescription}>
            Control what information about you is visible to others
          </Text>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Show Likes Modal</Text>
            <Switch
              value={settings.showLikesModal ?? true}
              onValueChange={() => handleToggle('showLikesModal')}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.showLikesModal ? '#2196F3' : '#f4f3f4'}
              disabled={updating}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Show Followers & Following</Text>
            <Switch
              value={settings.showFollowersFollowing ?? true}
              onValueChange={() => handleToggle('showFollowersFollowing')}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={
                settings.showFollowersFollowing ? '#2196F3' : '#f4f3f4'
              }
              disabled={updating}
            />
          </View>
        </View>
      </ScrollView>
      {renderPrivacyModal()}
    </View>
  );
};

export default PrivacyScreen;

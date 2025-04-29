import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { useSettings } from '../../context/SettingsContext';
import { Icon } from '@rneui/themed';

const PrivacySettings = () => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const { settings, loading, error, updateSettings } = useSettings();
  const [updating, setUpdating] = useState(false);

  if (!settings) return null;

  const handleUpdateProfileVisibility = async (value: 'public' | 'private') => {
    try {
      setUpdating(true);
      await updateSettings({
        privacy: {
          profileVisibility: value,
        },
      });
    } catch (err) {
      console.error('Failed to update profile visibility setting:', err);
    } finally {
      setUpdating(false);
    }
  };

  const handleToggleFollowersVisibility = async (value: boolean) => {
    try {
      setUpdating(true);
      // Need to include the current profileVisibility to avoid TypeScript error
      await updateSettings({
        privacy: {
          profileVisibility: settings.privacy.profileVisibility,
          showFollowersFollowing: value,
        },
      });
    } catch (err) {
      console.error('Failed to update followers visibility setting:', err);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
      ]}
    >
      <ScrollView>
        <View style={styles.section}>
          <Text
            style={[
              styles.sectionTitle,
              { color: isDark ? '#A1A1AA' : '#71717A' },
            ]}
          >
            Profile Visibility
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
              color={isDark ? '#F4F4F5' : '#000000'}
              size={20}
            />
            <Text
              style={[
                styles.menuText,
                { color: isDark ? '#F4F4F5' : '#000000' },
              ]}
            >
              Profile Privacy
            </Text>
            <View style={styles.radioGroup}>
              <TouchableOpacity
                style={[
                  styles.radioButton,
                  settings.privacy.profileVisibility === 'public' &&
                    styles.radioButtonSelected,
                  { borderColor: isDark ? '#F4F4F5' : '#000000' },
                ]}
                onPress={() => handleUpdateProfileVisibility('public')}
                disabled={updating}
              >
                <Text
                  style={[
                    styles.radioText,
                    { color: isDark ? '#F4F4F5' : '#000000' },
                  ]}
                >
                  Public
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.radioButton,
                  settings.privacy.profileVisibility === 'private' &&
                    styles.radioButtonSelected,
                  { borderColor: isDark ? '#F4F4F5' : '#000000' },
                ]}
                onPress={() => handleUpdateProfileVisibility('private')}
                disabled={updating}
              >
                <Text
                  style={[
                    styles.radioText,
                    { color: isDark ? '#F4F4F5' : '#000000' },
                  ]}
                >
                  Private
                </Text>
              </TouchableOpacity>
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
            Followers & Following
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
              Show Followers & Following
            </Text>
            <View style={styles.settingControl}>
              {updating ? (
                <ActivityIndicator size="small" color="#007AFF" />
              ) : (
                <Switch
                  value={settings.privacy.showFollowersFollowing !== false}
                  onValueChange={handleToggleFollowersVisibility}
                  trackColor={{ false: '#767577', true: '#007AFF' }}
                  thumbColor="#f4f3f4"
                  ios_backgroundColor="#3e3e3e"
                />
              )}
            </View>
          </View>
          <Text
            style={[
              styles.settingDescription,
              { color: isDark ? '#A1A1AA' : '#71717A' },
            ]}
          >
            When turned off, only you can see your followers and following lists
          </Text>
        </View>

        <View style={styles.section}>
          <Text
            style={[
              styles.sectionTitle,
              { color: isDark ? '#A1A1AA' : '#71717A' },
            ]}
          >
            About Private Accounts
          </Text>
          <Text
            style={[
              styles.settingDescription,
              { color: isDark ? '#A1A1AA' : '#71717A' },
            ]}
          >
            When your account is private:
          </Text>
          <Text
            style={[
              styles.bulletPoint,
              { color: isDark ? '#A1A1AA' : '#71717A' },
            ]}
          >
            • Only approved followers can see your posts
          </Text>
          <Text
            style={[
              styles.bulletPoint,
              { color: isDark ? '#A1A1AA' : '#71717A' },
            ]}
          >
            • New followers must send a follow request that you can approve or
            ignore
          </Text>
          <Text
            style={[
              styles.bulletPoint,
              { color: isDark ? '#A1A1AA' : '#71717A' },
            ]}
          >
            • Your posts won't appear in the Explore feed to non-followers
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    paddingTop: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'Roobert-Medium',
    marginBottom: 16,
    color: '#4F46E5',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  menuText: {
    fontSize: 16,
    marginLeft: 12,
    flex: 1,
  },
  settingControl: {
    marginLeft: 'auto',
  },
  radioGroup: {
    flexDirection: 'column',
    marginLeft: 'auto',
  },
  radioButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    marginVertical: 4,
  },
  radioButtonSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  radioText: {
    fontSize: 14,
  },
  settingDescription: {
    fontSize: 12,
    marginTop: 4,
    marginLeft: 12,
    marginBottom: 16,
  },
  bulletPoint: {
    fontSize: 12,
    marginTop: 4,
    marginLeft: 24,
    marginBottom: 4,
  },
});

export default PrivacySettings;

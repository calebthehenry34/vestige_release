import React from 'react';
import { View, Text, StyleSheet, Switch, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { useSettings } from '../../context/SettingsContext';
import { Icon } from '@rneui/themed';

const NotificationSettings = () => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const { settings, loading, error, updateSettings } = useSettings();

  if (!settings) return null;

  const handleToggleNotification = async (type: 'push' | 'email') => {
    try {
      await updateSettings({
        notifications: {
          ...settings.notifications,
          [type]: !settings.notifications[type],
        },
      });
    } catch (err) {
      console.error('Failed to update notification setting:', err);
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
            General
          </Text>
          <View
            style={[
              styles.menuItem,
              { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' },
            ]}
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
              Push Notifications
            </Text>
            <View style={styles.settingControl}>
              <Switch
                value={settings.notifications.push}
                onValueChange={() => handleToggleNotification('push')}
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
              Email Notifications
            </Text>
            <View style={styles.settingControl}>
              <Switch
                value={settings.notifications.email}
                onValueChange={() => handleToggleNotification('email')}
              />
            </View>
          </View>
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
});

export default NotificationSettings;

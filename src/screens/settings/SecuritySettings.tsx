import React from 'react';
import { View, Text, StyleSheet, Switch, ScrollView, ActivityIndicator } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSettings } from '../../context/SettingsContext';

const SecuritySettings = () => {
  const { isDarkMode } = useTheme(); // Use isDarkMode directly
  const isDark = isDarkMode; // Assign to isDark for consistency with existing code
  const { settings, loading, error, updateSettings } = useSettings();

  const handleToggleProfileVisibility = async () => { // Renamed function
    if (!settings) return;
    try {
      // Determine the new visibility state and explicitly type it
      const newVisibility: 'public' | 'private' = settings.privacy.profileVisibility === 'private' ? 'public' : 'private';
      
      // Create the updated privacy object, preserving other optional settings if they exist
      const updatedPrivacySettings = {
        ...settings.privacy, // Spread existing privacy settings
        profileVisibility: newVisibility, // Update the visibility
      };

      // Call updateSettings with the nested privacy object
      await updateSettings({
        privacy: updatedPrivacySettings
      });
    } catch (err) {
      console.error('Failed to update private account setting:', err);
    }
  };

  // Removed handleToggleShowActivity function
  // Removed handleUpdateMessagePrivacy function

  if (loading || !settings) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#FFFFFF' }]}>
        <ActivityIndicator size="large" color={isDark ? '#F4F4F5' : '#000000'} />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#FFFFFF' }]}>
        <Text style={[styles.errorText, { color: isDark ? '#F4F4F5' : '#000000' }]}>
          {error}
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#FFFFFF' }]}>
      <ScrollView>
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#A1A1AA' : '#71717A' }]}>
            Privacy
          </Text>
          
          <View style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}>
            <View style={styles.settingInfo}>
              <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>
                Private Account
              </Text>
              <Text style={[styles.menuDescription, { color: isDark ? '#A1A1AA' : '#71717A' }]}>
                Only approved followers can see your posts
              </Text>
            </View>
            <View style={styles.settingControl}>
              <Switch
                value={settings.privacy.profileVisibility === 'private'} // Check against 'private'
                onValueChange={handleToggleProfileVisibility} // Use renamed handler
              />
            </View>
          </View>

          {/* Removed Show Activity Status section */}
          {/* Removed Message Privacy section */}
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
    fontSize: 14,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  settingInfo: {
    flex: 1,
  },
  menuText: {
    fontSize: 16,
    marginBottom: 4,
  },
  menuDescription: {
    fontSize: 14,
  },
  settingControl: {
    marginLeft: 'auto',
  },
  messagePrivacyControls: {
    marginLeft: 'auto',
    flexDirection: 'row',
    gap: 16,
  },
  privacyOption: {
    fontSize: 14,
  },
  errorText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
  },
});

export default SecuritySettings;

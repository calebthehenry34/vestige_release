import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, ScrollView, ActivityIndicator } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@rneui/themed';
import { useSettings } from '../context/SettingsContext';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SettingsStackParamList } from '../types/navigation'; // Import SettingsStackParamList

type SettingsScreenNavigationProp = NativeStackNavigationProp<SettingsStackParamList>; // Use SettingsStackParamList

const SettingsScreen = () => {
  const { isDarkMode, toggleTheme } = useTheme(); // Use isDarkMode
  const isDark = isDarkMode; // Assign for consistency
  const navigation = useNavigation<SettingsScreenNavigationProp>();
  const { settings, loading, error, updateSettings } = useSettings();

  if (!settings) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#FFFFFF' }]}>
        <ActivityIndicator size="large" color={isDark ? '#F4F4F5' : '#000000'} />
      </SafeAreaView>
    );
  }

  const handleToggleNotifications = async (type: 'push' | 'email') => {
    try {
      await updateSettings({
        notifications: {
          ...settings.notifications,
          [type]: !settings.notifications[type]
        }
      });
    } catch (err) {
      console.error('Failed to update notification setting:', err);
    }
  };

  if (loading) {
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
        <View style={styles.header}>
          <Text style={[styles.title, { color: isDark ? '#F4F4F5' : '#000000' }]}>Settings</Text>
        </View>
        
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#A1A1AA' : '#71717A' }]}>Account</Text>
          {/* Account Section Items */}
          <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'Profile' })} // Nested navigation
          >
            <Icon name="user" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Edit Profile</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'Account' })} // Nested navigation
          >
            <Icon name="settings" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Account Settings</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'Subscription' })} // Nested navigation
          >
            <Icon name="credit-card" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Subscription</Text>
          </TouchableOpacity>
           <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'PaymentMethods' })} // Nested navigation
          >
            <Icon name="dollar-sign" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Payment Methods</Text>
          </TouchableOpacity>
           <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'StripeReceipts' })} // Nested navigation
          >
            <Icon name="file-text" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Receipts</Text>
          </TouchableOpacity>
        </View>

        {/* Security & Privacy Section */}
        <View style={styles.section}>
           <Text style={[styles.sectionTitle, { color: isDark ? '#A1A1AA' : '#71717A' }]}>Security & Privacy</Text>
           <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'Privacy' })} // Nested navigation
          >
            <Icon name="shield" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Privacy</Text>
          </TouchableOpacity>
           <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'SecuritySettings' })} // Nested navigation
          >
            <Icon name="lock" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Security</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'ChangePassword' })} // Nested navigation
          >
            <Icon name="key" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Change Password</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'Sessions' })} // Nested navigation
          >
            <Icon name="smartphone" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Active Sessions</Text>
          </TouchableOpacity>
           <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'Blocked' })} // Nested navigation
          >
            <Icon name="slash" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Blocked Users</Text>
          </TouchableOpacity>
        </View>

        {/* Notifications Section */}
        <View style={styles.section}>
           <Text style={[styles.sectionTitle, { color: isDark ? '#A1A1AA' : '#71717A' }]}>Notifications</Text>
           <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'NotificationsAndEmail' })} // Nested navigation
          >
            <Icon name="bell" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Notification Settings</Text>
          </TouchableOpacity>
        </View>

        {/* Community Section */}
         <View style={styles.section}>
           <Text style={[styles.sectionTitle, { color: isDark ? '#A1A1AA' : '#71717A' }]}>Community</Text>
           <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'Followers' })} // Nested navigation
          >
            <Icon name="users" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Followers</Text>
          </TouchableOpacity>
           <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'Verification' })} // Nested navigation
          >
            <Icon name="check-circle" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Verification</Text>
          </TouchableOpacity>
           <TouchableOpacity 
            style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}
            onPress={() => navigation.navigate('Settings', { screen: 'Affiliate' })} // Nested navigation
          >
            <Icon name="link" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Affiliate Program</Text>
          </TouchableOpacity>
        </View>

        {/* Other Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#A1A1AA' : '#71717A' }]}>Preferences</Text>
          <View style={[styles.menuItem, { borderColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}>
            <Icon name="moon" type="feather" color={isDark ? '#F4F4F5' : '#000000'} size={20} />
            <Text style={[styles.menuText, { color: isDark ? '#F4F4F5' : '#000000' }]}>Dark Mode</Text>
            <View style={styles.settingControl}>
              <Switch value={isDark} onValueChange={toggleTheme} />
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
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E1E1E',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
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
  errorText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
  },
});

export default SettingsScreen;

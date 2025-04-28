import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  StatusBar,
  Platform,
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { DrawerContentScrollView, DrawerContentComponentProps } from '@react-navigation/drawer';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
// Remove React Navigation imports, use Expo Router instead
// import { useNavigation } from '@react-navigation/native';
// import { RootStackNavProp } from '../types/navigation';
import { useRouter } from 'expo-router'; // Import useRouter
import ProfileAvatar from '../components/Common/ProfileAvatar';

const DrawerContent = (props: DrawerContentComponentProps) => {
  // Hide the status bar when drawer is open
  useEffect(() => {
    if (Platform.OS !== 'web') {
      StatusBar.setHidden(true);
      
      // When component unmounts, show the status bar again
      return () => {
        StatusBar.setHidden(false);
      };
    }
  }, []);
  const { user, logout } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme(); // Use isDarkMode from context
  const isDark = isDarkMode; // Use the boolean directly
  const router = useRouter(); // Get the router instance

  // Define the expected Expo Router paths for drawer items
  // Note: These files/routes need to exist in the app/(app)/ structure
  const screenPaths: { [key: string]: string } = {
    'Drafts': '/(app)/drafts',
    'SavedPosts': '/(app)/saved-posts',
    'ScheduledPosts': '/(app)/scheduled-posts',
    'EditProfile': '/(app)/settings/edit-profile', // Assuming settings are grouped
    'Subscription': '/(app)/settings/subscription',
    'Account': '/(app)/settings/account',
    'Followers': '/(app)/settings/followers',
    'Blocked': '/(app)/settings/blocked',
    'ChangePassword': '/(app)/settings/change-password',
    'AdminDashboard': '/(app)/admin-dashboard',
  };

  const handleNavigation = (screenKey: string, params?: any) => {
    props.navigation.closeDrawer(); // Still use props to close the drawer itself
    const path = screenPaths[screenKey];
    if (path) {
      // Use router.push for navigation within Expo Router
      // TODO: Pass params if needed, Expo Router handles this differently (e.g., query params)
      router.push(path);
    } else {
      console.warn(`[DrawerContent] No path defined for screen key: ${screenKey}`);
    }
  };

  const settingsSections = [
    {
      id: 'content',
      label: 'Manage My Content',
      items: [
        { 
          icon: 'file-document-outline', 
          label: 'My Drafts',
          action: () => handleNavigation('Drafts')
        },
        {
          icon: 'bookmark-outline',
          label: 'Saved Posts',
          action: () => handleNavigation('SavedPosts')
        },
        {
          icon: 'calendar-clock',
          label: 'Post Scheduler',
          action: () => handleNavigation('ScheduledPosts')
        },
      ]
    },
    {
      id: 'account',
      label: 'Account',
      items: [
        { 
          icon: 'account-edit', 
          label: 'Edit Profile',
          action: () => user?.id && handleNavigation('EditProfile')
        },
        {
          icon: 'credit-card-outline',
          label: 'Manage Subscription',
          action: () => handleNavigation('Subscription')
        },
        {
          icon: 'cog',
          label: 'Account Settings',
          action: () => handleNavigation('Account')
        },
      ]
    },
    {
      id: 'privacy',
      label: 'Privacy & Security',
      items: [
        {
          icon: 'account-group',
          label: 'Manage Followers',
          action: () => handleNavigation('Followers')
        },
        {
          icon: 'block-helper',
          label: 'Blocked Accounts',
          action: () => handleNavigation('Blocked')
        },
        {
          icon: 'key',
          label: 'Change Password',
          action: () => handleNavigation('ChangePassword')
        },
      ]
    }
  ];

  const handleLogout = async () => {
    props.navigation.closeDrawer();
    await logout(); 
    router.replace('/(auth)');
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#121212' : '#FFFFFF',
    },
    header: {
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    userInfoContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingBottom: 8,
    },
    username: {
      marginLeft: 4,
      fontFamily: 'Roobert-Medium',
      fontWeight: '600',
      fontSize: 17,
      color: isDark ? '#FFFFFF' : '#000000',
    },
    adminIconContainer: {
      backgroundColor: isDark ? '#2a2a2a' : '#000000',
      borderRadius: 8,
      padding: 8,
    },
    editButton: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
      marginTop: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
    },
    editButtonText: {
      color: isDark ? '#F4F4F5' : '#000000',
      fontFamily: 'Roobert-Medium',
      fontSize: 14,
      marginLeft: 8,
    },
    section: {
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
      marginBottom: 8,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      paddingBottom: 8,
    },
    sectionHeaderText: {
      fontFamily: 'Roobert-Medium',
      fontSize: 16,
      color: isDark ? '#A3A3A3' : '#00000',
      fontWeight: '600',
    },
    itemContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      paddingLeft: 24,
    },
    itemText: {
      marginLeft: 8,
      fontFamily: 'Roobert-Regular',
      fontSize: 14,
      color: isDark ? '#A3A3A3' : '#000000',
    },
    adminButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-start',
      padding: 16,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#262626' : '#E5E5E5',
      position: 'absolute',
      bottom: 60,
      left: 0,
      right: 0,
    },
    logoutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-start',
      padding: 16,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#262626' : '#E5E5E5',
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 60,
    },
    logoutText: {
      marginLeft: 12,
      fontFamily: 'Roobert-Medium',
      fontSize: 14,
      color: '#EF4444',
    },
  });

  return (
    <View style={styles.container}>
      <DrawerContentScrollView {...props}>
        <View style={styles.header}>
          <View style={styles.userInfoContainer}>
            <ProfileAvatar
              username={user?.username || 'user'}
              profilePicture={user?.profilePicture || null}
              updatedAt={user?.updatedAt || null}
              size={30}

            />
            <Text style={styles.username}>{user?.username || 'user'}</Text>
          </View>
          
          {(user as any)?.isAdmin && (
            <TouchableOpacity 
              style={styles.adminIconContainer}
              onPress={() => handleNavigation('AdminDashboard')}
            >
              <Icon
                name="shield"
                type="material-community"
                size={15}
                color={isDark ? '#ffffff' : '#fada5e'}
              />
            </TouchableOpacity>
          )}
        </View>

        {settingsSections.map((section) => (
          <View key={section.id} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionHeaderText}>{section.label}</Text>
            </View>

            {section.items.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.itemContainer}
                onPress={item.action}
              >
                <Icon
                  name={item.icon}
                  type="material-community"
                  size={18}
                  color={isDark ? '#A3A3A3' : '#525252'}
                />
                <Text style={styles.itemText}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </DrawerContentScrollView>
    </View>
  );
};

export default DrawerContent;

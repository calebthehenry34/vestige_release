import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Icon } from '@rneui/themed';
import {
  DrawerContentScrollView,
  DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Href, useRouter } from 'expo-router'; // Import useRouter
import ProfileAvatar from '../components/Common/ProfileAvatar';

const DrawerContent = (props: DrawerContentComponentProps) => {
  const { user, logout } = useAuth();
  const { isDarkMode } = useTheme(); // Use isDarkMode from context
  const isDark = isDarkMode; // Use the boolean directly
  const router = useRouter(); // Get the router instance

  const handleNavigation = (screenKey: string, params?: any) => {
    props.navigation.closeDrawer(); // Still use props to close the drawer itself
    router.push(screenKey as Href);
  };

  const settingsSections = [
    {
      id: 'content',
      label: 'Content',
      items: [
        {
          icon: 'file-document-outline',
          label: 'My Drafts',
          action: () => handleNavigation('/drafts'),
        },
        {
          icon: 'bookmark-outline',
          label: 'Saved Posts',
          action: () => handleNavigation('/saved-posts'),
        },
        {
          icon: 'calendar-clock',
          label: 'Post Scheduler',
          action: () => handleNavigation('/scheduled-posts'),
        },
      ],
    },
    {
      id: 'account',
      label: 'Account',
      items: [
        {
          icon: 'account-edit',
          label: 'Edit Profile',
          action: () => user?.id && handleNavigation('/edit-profile'),
        },
        {
          icon: 'credit-card-outline',
          label: 'Manage Subscription',
          action: () => handleNavigation('/subscription'),
        },
        {
          icon: 'cog',
          label: 'Account Settings',
          action: () => handleNavigation('/account'),
        },
      ],
    },
    {
      id: 'privacy',
      label: 'Privacy & Security',
      items: [
        {
          icon: 'account-group',
          label: 'Manage Followers',
          action: () => handleNavigation('/followers'),
        },
        {
          icon: 'block-helper',
          label: 'Blocked Accounts',
          action: () => handleNavigation('/blocked'),
        },
        {
          icon: 'key',
          label: 'Change Password',
          action: () => handleNavigation('/change-password'),
        },
      ],
    },
  ];

  const handleLogout = async () => {
    props.navigation.closeDrawer();
    await logout(); // Ensure logout completes
    // Use router to navigate back to the auth flow
    router.replace('/(auth)');
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
      ]}
    >
      <DrawerContentScrollView {...props}>
        <View
          style={[
            styles.header,
            { borderBottomColor: isDark ? '#262626' : '#E5E5E5' },
          ]}
        >
          <ProfileAvatar
            username={user?.username || 'user'}
            profilePicture={user?.profilePicture || null}
            updatedAt={user?.updatedAt || null}
            size={96}
            rounded
          />
        </View>

        {settingsSections.map((section) => (
          <View
            key={section.id}
            style={[
              styles.section,
              { borderBottomColor: isDark ? '#262626' : '#E5E5E5' },
            ]}
          >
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
                  size={20}
                  color={isDark ? '#A3A3A3' : '#525252'}
                />
                <Text
                  style={[
                    styles.itemText,
                    { color: isDark ? '#A3A3A3' : '#525252' },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </DrawerContentScrollView>

      {(user as any)?.isAdmin && (
        <TouchableOpacity
          style={[
            styles.adminButton,
            { borderTopColor: isDark ? '#262626' : '#E5E5E5' },
          ]}
          onPress={() => handleNavigation('/(app)/(web)/admin-dashboard')} // Use the key 'AdminDashboard'
        >
          <Icon
            name="shield"
            type="material-community"
            size={20}
            color={isDark ? '#A3A3A3' : '#525252'}
          />
          <Text
            style={[styles.itemText, { color: isDark ? '#A3A3A3' : '#525252' }]}
          >
            Admin Dashboard
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={[
          styles.logoutButton,
          { borderTopColor: isDark ? '#262626' : '#E5E5E5' },
        ]}
        onPress={handleLogout}
      >
        <Icon
          name="logout"
          type="material-community"
          size={20}
          color="#EF4444"
        />
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </View>
  );
};

export default DrawerContent;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 24,
    borderBottomWidth: 1,

    alignItems: 'center',
  },

  section: {
    borderBottomWidth: 1,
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
    color: '#4F46E5',
    letterSpacing: 0.5,
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingLeft: 32,
  },
  itemText: {
    marginLeft: 12,
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
  },
  adminButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderTopWidth: 1,

    position: 'absolute',
    bottom: 60,
    left: 0,
    right: 0,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderTopWidth: 1,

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

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import {
  DrawerContentScrollView,
  DrawerContentComponentProps,
} from '@react-navigation/drawer';

import { useTheme } from '@/src/context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { RootStackNavProp } from '@/src/types/navigation';
import ProfileAvatar from '@/src/components/Common/ProfileAvatar';
import { useAuth } from '@/src/context/AuthContext';

const DrawerContent = (props: DrawerContentComponentProps) => {
  const { user, logout } = useAuth();
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const rootNavigation = useNavigation<RootStackNavProp<'DrawerNavigator'>>();

  const handleNavigation = (screen: string, params?: any) => {
    props.navigation.closeDrawer();

    // Handle screens that are nested within Settings navigator
    if (
      screen === 'Subscription' ||
      screen === 'Account' ||
      screen === 'ChangePassword'
    ) {
      (props.navigation as any).navigate('MainStack', {
        screen: 'Settings',
        params: {
          screen,
          params,
        },
      });
    } else {
      // Direct navigation to MainStack screens
      (props.navigation as any).navigate('MainStack', {
        screen,
        params,
      });
    }
  };

  const settingsSections = [
    {
      id: 'content',
      label: 'Manage Your Content',
      items: [
        {
          icon: 'file-document-outline',
          label: 'Draft Posts',
          action: () => handleNavigation('Drafts'),
        },
        {
          icon: 'bookmark-outline',
          label: 'Saved Posts',
          action: () => handleNavigation('SavedPosts'),
        },
        {
          icon: 'calendar-clock',
          label: 'Post Scheduler',
          action: () => handleNavigation('ScheduledPosts'),
        },
      ],
    },
    {
      id: 'account',
      label: 'My Account',
      items: [
        {
          icon: 'account-edit',
          label: 'Edit Profile',
          action: () => user?.id && handleNavigation('EditProfile'),
        },
        {
          icon: 'credit-card-outline',
          label: 'Manage Subscription',
          action: () => {
            props.navigation.closeDrawer();
            // Direct navigation to the Subscription screen
            (props.navigation as any).navigate('MainStack', {
              screen: 'Settings',
              params: {
                screen: 'Subscription',
              },
            });
          },
        },
        {
          icon: 'cog',
          label: 'Account Settings',
          action: () => handleNavigation('Settings', { screen: 'Account' }),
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
          action: () => handleNavigation('Settings', { screen: 'Followers' }),
        },
        {
          icon: 'block-helper',
          label: 'Blocked Accounts',
          action: () => handleNavigation('Settings', { screen: 'Blocked' }),
        },
        {
          icon: 'key',
          label: 'Change Password',
          action: () =>
            handleNavigation('Settings', { screen: 'ChangePassword' }),
        },
      ],
    },
  ];

  const handleLogout = async () => {
    await logout();
    props.navigation.closeDrawer();
    rootNavigation.reset({
      index: 0,
      routes: [{ name: 'Auth' }],
    });
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#121212' : '#FFFFFF',
    },
    header: {
      padding: 24,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
      alignItems: 'center',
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
    },
    sectionHeader: {
      fontFamily: 'Roobert-Medium',
      fontSize: 16,
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      paddingBottom: 8,
    },
    sectionHeaderText: {
      fontFamily: 'Roobert-Medium',
      fontSize: 16,
      color: '#4F46E5',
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
      color: isDark ? '#A3A3A3' : '#525252',
    },
    adminButton: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'center',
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
      alignItems: 'flex-start',
      justifyContent: 'center',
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
          <ProfileAvatar
            username={user?.username || 'user'}
            profilePicture={user?.profilePicture || null}
            updatedAt={user?.updatedAt || null}
            size={128}
            rounded
          />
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
                  size={20}
                  color={isDark ? '#A3A3A3' : '#525252'}
                />
                <Text style={styles.itemText}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </DrawerContentScrollView>

      {(user as any)?.isAdmin && (
        <TouchableOpacity
          style={styles.adminButton}
          onPress={() => handleNavigation('AdminDashboard')}
        >
          <Icon
            name="shield"
            type="material-community"
            size={11}
            color={isDark ? '#A3A3A3' : '#525252'}
          />
          <Text style={styles.itemText}>Admin Dashboard</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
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

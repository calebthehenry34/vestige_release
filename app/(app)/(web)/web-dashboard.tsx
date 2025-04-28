import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Dimensions,
  Image, // Import Image
  Linking, // Import Linking
  ActivityIndicator,
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { LinearGradient } from 'expo-linear-gradient'; // Import LinearGradient
import { useAuth } from '../../../src/context/AuthContext';
import { useTheme } from '../../../src/context/ThemeContext';
import { useRouter } from 'expo-router';
import ProfileAvatar from '../../../src/components/Common/ProfileAvatar'; // Assuming path is correct
import { useSettingsSync } from '../../../src/hooks/useSettingsSync'; // Import settings sync hook

// Use absolute paths for Expo Router web navigation
const screenPaths: { [key: string]: string } = {
  EditProfile: '/settings/edit-profile',
  Subscription: '/settings/subscription',
  Account: '/settings/account',
  Followers: '/settings/followers',
  Blocked: '/settings/blocked',
  ChangePassword: '/settings/change-password',
  AdminDashboard: '/admin-dashboard', // Use absolute path
};

const APP_DEEP_LINK = 'vestige://app'; // Replace with your actual app scheme if different

const WebDashboard = () => {
  const { user, logout, isLoading } = useAuth();
  const { isDarkMode } = useTheme();
  const router = useRouter();
  const isDark = isDarkMode;
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  // Initialize settings sync (with autoCheck=true) to ensure settings are synced on load
  const { checkForChanges, syncSettings } = useSettingsSync(true);

  // Effect to handle dashboard initialization
  useEffect(() => {
    // Wait for user data to be loaded
    if (!isLoading && user) {
      console.log(
        'User data loaded:',
        JSON.stringify({
          id: user.id,
          email: user.email,
          isAdmin: user.isAdmin,
          username: user.username,
        })
      );
      setLoadingDashboard(false);

      // Check for settings changes when dashboard loads
      checkForChanges(true).catch((err) =>
        console.error('Failed to check settings on dashboard load:', err)
      );
    }
  }, [isLoading, user]);

  const handleNavigation = (screenKey: string) => {
    const path = screenPaths[screenKey];
    if (path) {
      console.log(`[WebDashboard] Navigating to absolute path: ${path}`);
      // Use push for web navigation with absolute paths
      router.push(path);
    } else {
      console.warn(
        `[WebDashboard] No path defined for screen key: ${screenKey}`
      );
    }
  };

  const handleLogout = async () => {
    await logout();
    // Navigation is handled by the auth state change listener in RootLayoutNav
    // Don't navigate here to avoid the "navigate before mounting" error
  };

  const handleReturnToApp = async () => {
    try {
      const supported = await Linking.canOpenURL(APP_DEEP_LINK);
      if (supported) {
        await Linking.openURL(APP_DEEP_LINK);
      } else {
        console.warn(
          `Cannot open deep link: ${APP_DEEP_LINK}. App might not be installed.`
        );
        // Optionally show an alert to the user
        alert("Could not open the app. Please ensure it's installed.");
      }
    } catch (error) {
      console.error('Failed to open deep link:', error);
      alert('An error occurred while trying to open the app.');
    }
  };

  // Define settings sections relevant for web (excluding 'Content')
  const settingsSections = [
    {
      id: 'account',
      label: 'Account',
      items: [
        {
          icon: 'account-edit',
          label: 'Edit Profile',
          action: () => user?.id && handleNavigation('EditProfile'),
        },
        {
          icon: 'credit-card-outline',
          label: 'Manage Subscription',
          action: () => handleNavigation('Subscription'),
        },
        {
          icon: 'cog',
          label: 'Account Settings',
          action: () => handleNavigation('Account'),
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
          action: () => handleNavigation('Followers'),
        },
        {
          icon: 'block-helper',
          label: 'Blocked Accounts',
          action: () => handleNavigation('Blocked'),
        },
      ],
    },
  ];

  // Basic responsive styling
  const windowWidth = Dimensions.get('window').width;
  const isSmallScreen = windowWidth < 768; // Example breakpoint

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#0d0d0d' : '#f0f0f0', // Slightly different background
      alignItems: 'center',
      paddingTop: 60, // Center content horizontally
      // paddingTop: 40, // Remove top padding, header will handle spacing
    },
    appHeader: {
      width: '100%',
      paddingVertical: 10,
      paddingHorizontal: isSmallScreen ? 15 : 30,
      backgroundColor: isDark ? '#0d0d0d' : '#ffffff', // Match section header or choose a color
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#0d0d0d' : '#e0e0e0',
      // Add shadow if desired
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 2,
      marginBottom: 20,
    },
    logo: {
      width: 70, // Adjust size as needed
      height: 20, // Adjust size as needed
      resizeMode: 'contain',
    },
    headerLogoutButton: {
      padding: 8, // Make it easy to press
    },
    headerLogoutText: {
      fontFamily: 'Roobert-Medium',
      fontSize: 14,
      color: isDark ? '#f1f1f2' : '#0d0d0d',
    },
    scrollView: {
      width: '100%',
      maxWidth: 900,
    },
    contentContainer: {
      paddingHorizontal: isSmallScreen ? 15 : 30,
      paddingBottom: 100,
    },
    header: {
      // alignItems: 'center', // Removed
      marginBottom: 30,
      // padding: 20, // Removed
      backgroundColor: isDark ? '#1d1d1d' : '#ffffff',
      borderRadius: 8,
      width: '100%',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 3,
      position: 'relative', // Keep relative positioning
      aspectRatio: 4 / 5, // Apply aspect ratio here
      // minHeight: 150, // Remove minHeight
      justifyContent: 'flex-end', // Keep align content (username) to bottom
      alignItems: 'flex-start', // Add align content (username) to left
      padding: 0, // Add padding 0
      // overflow: 'hidden', // Temporarily remove to test layout issues
    },
    profileAvatarContainer: {
      // New style for avatar wrapper if needed for layout

      top: 0,
      left: 0,
      right: 0,
      bottom: 0,

      width: '100%', // Make container fill width
      height: '100%', // Make container fill height
    },
    username: {
      position: 'absolute', // Position over the avatar
      bottom: 10,
      left: 10,
      fontFamily: 'Roobert-Bold', // Make it bolder
      fontSize: 18, // Slightly smaller
      color: '#ffffff', // White text for contrast on image
      zIndex: 1, // Ensure it's above the avatar
      // Optional: Add a subtle shadow or background for readability
      textShadowColor: 'rgba(0, 0, 0, 0.75)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 2,
    },
    gradientOverlay: {
      // New style for the gradient
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: 60, // Adjust height as needed
      zIndex: 0, // Ensure it's behind the username (which has zIndex 1)
    },
    section: {
      marginBottom: 20,
      backgroundColor: isDark ? '#1d1d1d' : '#ffffff',
      borderRadius: 8,
      paddingVertical: 10,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 3,
    },
    sectionHeader: {
      paddingHorizontal: 20,
      paddingVertical: 15,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#0d0d0d' : '#e0e0e0',
    },
    sectionHeaderText: {
      fontFamily: 'Roobert-Medium',
      fontSize: 16,
      color: isDark ? '#e0e0e0' : '#333333',
    },
    itemContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 15,
      paddingHorizontal: 20,
    },
    itemText: {
      marginLeft: 15,
      fontFamily: 'Roobert-Regular',
      fontSize: 14,
      color: isDark ? '#cccccc' : '#555555',
    },
    footerButtons: {
      marginTop: 30,
      width: '100%',
      alignItems: 'center', // Center buttons within the content container
    },
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center', // Center content within button
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 8,
      marginBottom: 15,
      width: '100%', // Make buttons take full width of their container
      backgroundColor: isDark ? '#3a3a3a' : '#e5e5e5',
    },
    adminButton: {
      backgroundColor: isDark ? '#4a4a4a' : '#d5d5d5', // Slightly different bg for admin
    },
    returnToAppButton: {
      backgroundColor: isDark ? '#3b82f6' : '#60a5fa', // Blue color for distinction
    },
    returnToAppButtonText: {
      color: '#ffffff', // White text
      marginLeft: 10,
      fontFamily: 'Roobert-Medium',
      fontSize: 14,
    },
    buttonText: {
      marginLeft: 10,
      fontFamily: 'Roobert-Medium',
      fontSize: 14,
      color: isDark ? '#e0e0e0' : '#333333',
    },
    logoutText: {
      color: '#EF4444',
    },
    // Onboarding banner styles
    onboardingBanner: {
      width: '100%',
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 20,
      borderRadius: 8,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 3,
    },
    bannerIcon: {
      marginRight: 12,
    },
    bannerTextContainer: {
      flex: 1,
    },
    bannerTitle: {
      fontFamily: 'Roobert-Bold',
      fontSize: 16,
      color: '#ffffff',
      marginBottom: 4,
    },
    bannerText: {
      fontFamily: 'Roobert-Regular',
      fontSize: 14,
      color: '#ffffff',
      opacity: 0.9,
    },
    bannerButton: {
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 6,
      marginLeft: 16,
    },
    bannerButtonText: {
      fontFamily: 'Roobert-Medium',
      fontSize: 14,
      color: '#ffffff',
    },
  });

  // Admin dashboard navigation handler (now uses handleNavigation)
  // const navigateToAdminDashboard = () => { // Keep commented or remove if not used elsewhere
  //   if (user?.isAdmin) {
  //     handleNavigation('AdminDashboard');
  //   }
  // };

  // Render loading state
  if (isLoading || loadingDashboard) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: 'center', alignItems: 'center' },
        ]}
      >
        <ActivityIndicator
          size="large"
          color={isDark ? '#ffffff' : '#000000'}
        />
        <Text style={{ color: isDark ? '#ffffff' : '#000000', marginTop: 20 }}>
          Loading user data...
        </Text>
      </View>
    );
  }

  // Render error state
  if (dashboardError) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: 'center', alignItems: 'center', padding: 20 },
        ]}
      >
        <Text style={{ color: '#ff3b30', fontSize: 18, marginBottom: 10 }}>
          Error
        </Text>
        <Text
          style={{ color: isDark ? '#ffffff' : '#000000', textAlign: 'center' }}
        >
          {dashboardError}
        </Text>
        <TouchableOpacity
          style={{
            marginTop: 20,
            padding: 10,
            backgroundColor: isDark ? '#1d1d1d' : '#f2f2f2',
            borderRadius: 8,
          }}
          onPress={() => setDashboardError(null)}
        >
          <Text style={{ color: isDark ? '#ffffff' : '#000000' }}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Check if user exists
  if (!user) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: 'center', alignItems: 'center', padding: 20 },
        ]}
      >
        <Text
          style={{ color: isDark ? '#ffffff' : '#000000', textAlign: 'center' }}
        >
          User data could not be loaded. Please log out and log in again.
        </Text>
        <TouchableOpacity
          style={{
            marginTop: 20,
            padding: 10,
            backgroundColor: isDark ? '#1d1d1d' : '#f2f2f2',
            borderRadius: 8,
          }}
          onPress={handleLogout}
        >
          <Text style={{ color: isDark ? '#ffffff' : '#000000' }}>Log Out</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* App Header */}
      <View style={styles.appHeader}>
        <Image
          source={require('../../../assets/logov.png')} // Adjust path if needed
          style={styles.logo}
        />
        <TouchableOpacity
          style={styles.headerLogoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.headerLogoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      {/* Debug info for admin status - can be removed in production */}
      {user?.isAdmin && (
        <View
          style={{
            padding: 8,
            backgroundColor: isDark ? '#2c2c2e' : '#e5e5ea',
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              color: isDark ? '#7ee491' : '#34c759',
              fontWeight: 'bold',
            }}
          >
            Admin Access Granted
          </Text>
        </View>
      )}

      {/* Onboarding completion banner */}
      {user && !user.onboardingComplete && (
        <View
          style={[
            styles.onboardingBanner,
            { backgroundColor: isDark ? '#3b82f6' : '#60a5fa' },
          ]}
        >
          <Icon
            name="information-circle"
            type="material-community"
            size={24}
            color="#FFFFFF"
            style={styles.bannerIcon}
          />
          <View style={styles.bannerTextContainer}>
            <Text style={styles.bannerTitle}>Complete Your Onboarding</Text>
            <Text style={styles.bannerText}>
              Please return to the mobile app to complete your account setup.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.bannerButton}
            onPress={handleReturnToApp}
          >
            <Text style={styles.bannerButtonText}>Go to App</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Main Content ScrollView */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
      >
        {/* Profile Header Card */}
        <View style={styles.header}>
          {/* Avatar takes up the background */}
          <View style={styles.profileAvatarContainer}>
            <ProfileAvatar
              username={user?.username || 'user'}
              profilePicture={user?.profilePicture || null}
              updatedAt={user?.updatedAt || null}
              // size={150} // Remove size prop
              rounded={false} // Keep rounded false
              // style={{ width: '100%', height: '100%' }} // Keep style prop removed
            />
          </View>
          {/* Gradient Overlay */}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.7)']}
            style={styles.gradientOverlay}
          />
          {/* Username positioned absolutely */}
          <Text style={styles.username}>{user?.username || 'User'}</Text>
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

        <View style={styles.footerButtons}>
          {(user as any)?.isAdmin && (
            <TouchableOpacity
              style={[styles.button, styles.adminButton]}
              onPress={() => handleNavigation('AdminDashboard')}
            >
              <Icon
                name="shield-crown-outline"
                type="material-community"
                size={20}
                color={isDark ? '#e0e0e0' : '#333333'}
              />
              <Text style={styles.buttonText}>Admin Dashboard</Text>
            </TouchableOpacity>
          )}

          {/* Return to App Button */}
          <TouchableOpacity
            style={[styles.button, styles.returnToAppButton]}
            onPress={handleReturnToApp}
          >
            <Icon
              name="cellphone-link"
              type="material-community"
              size={20}
              color="#ffffff"
            />
            <Text style={styles.returnToAppButtonText}>Back to Vestige</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export default WebDashboard;

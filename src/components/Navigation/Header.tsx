import React from 'react'; // Removed useState, useEffect as they are no longer needed
import {
  View,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Text,
  Platform,
} from 'react-native'; // Added Platform import
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../context/NotificationContext';
import { RootStackParamList, DrawerParamList } from '../../types/navigation';
import { router } from 'expo-router';

interface HeaderProps {
  style?: any;
}

const Header: React.FC<HeaderProps> = ({ style }) => {
  const { isDarkMode } = useTheme();
  // const { user, signOut } = useAuth(); // user might still be needed for context, signOut removed
  const { user } = useAuth(); // Keep user if needed for other logic, remove signOut
  const { unreadCount, setShowMobileNotifications } = useNotifications();
  // Removed greeting state
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();

  // Removed useEffect for greeting
  // Removed handleLogout function

  const styles = StyleSheet.create({
    header: {
      height: 50,
      paddingTop: Platform.OS === 'ios' ? 40 : 20,
      paddingBottom: 10,
      paddingHorizontal: 16, // Adjusted padding
      width: '100%',
      backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
      // Optional: Remove shadow if not desired for the simpler header
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 5, // Increased elevation for Android stacking
      zIndex: 10, // Increased zIndex to ensure it's on top
    },
    headerContent: {
      flexDirection: 'column',
      paddingHorizontal: 16,
      height: '100%',
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      // Removed fixed height, let content determine height within padding
    },
    rightIconsContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    iconButton: {
      // New style for icon buttons
      padding: 8,
      marginLeft: 8, // Add some space between icons
    },
    logo: {
      height: 28, // Adjusted from 32
      width: 100,
      resizeMode: 'contain',
    },
    badge: {
      // Keep badge styles
      position: 'absolute',
      top: -4, // Adjusted badge position slightly for icons
      right: -4, // Adjusted badge position slightly for icons
      backgroundColor: isDarkMode ? '#EF4444' : '#EF4444', // Use isDarkMode
      borderRadius: 10,
      minWidth: 20,
      height: 20,
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1,
    },
    badgeText: {
      // Keep badgeText styles
      color: isDarkMode ? '#F4F4F5' : '#FFFFFF', // Use isDarkMode
      fontSize: 12,
      paddingHorizontal: 4,
    },
    drawerHeader: {
      // Keep the intended drawerHeader style
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? '#1E1E1E' : '#E5E5E5', // Use isDarkMode
      alignItems: 'center',
    },
    drawerProfileImage: {
      width: 300,
      height: 300,
      borderRadius: 16,
      marginBottom: 16,
    },
    editProfileButton: {
      backgroundColor: '#007AFF',
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 8,
    },
    editProfileText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
    },
    menuItem: {
      paddingVertical: 16,
      paddingHorizontal: 20,
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? '#1E1E1E' : '#E5E5E5', // Use isDarkMode
    },
    menuText: {
      fontSize: 16,
      color: isDarkMode ? '#F4F4F5' : '#000000', // Use isDarkMode
    },
    divider: {
      height: 8,
      backgroundColor: isDarkMode ? '#1E1E1E' : '#F5F5F5', // Use isDarkMode
    },
    logoutButton: {
      borderBottomWidth: 0,
    },
    // Removed logoutText style (as handleLogout is removed)
  });

  return (
    <View style={[styles.header, style]}>
      <View style={styles.headerContent}>
        <View style={styles.topRow}>
          {/* Navigate to the MainStack when logo is pressed */}
          <TouchableOpacity
            onPress={() => router.push('/(app)/(stacks)/(tabs)')}
          >
            <Image
              source={{
                uri: 'https://vestige.s3.us-east-2.amazonaws.com/assets/logov.png',
              }}
              style={styles.logo}
              resizeMode="contain"
              defaultSource={require('../../../assets/logov.png')} // Ensure this path is correct
            />
          </TouchableOpacity>

          <View style={styles.rightIconsContainer}>
            {/* Chat Icon */}
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => setShowMobileNotifications(true)}
            >
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={28}
                color={isDarkMode ? '#FFFFFF' : '#000000'}
              />
            </TouchableOpacity>

            {/* Hamburger Menu Icon (Navigate to Settings) */}
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => navigation.dispatch(DrawerActions.openDrawer)} // Navigate to Settings screen
            >
              <Ionicons
                name="menu"
                size={32}
                color={isDarkMode ? '#FFFFFF' : '#000000'}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};

export default Header;

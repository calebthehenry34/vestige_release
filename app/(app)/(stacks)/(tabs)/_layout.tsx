import React from 'react';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { useTheme } from '../../../../src/context/ThemeContext'; // Corrected path
import { Ionicons } from '@expo/vector-icons';
import MobileNav from '../../../../src/components/Navigation/MobileNav'; // Corrected path
import WebContentContainer from '../../../../src/components/Web/WebContentContainer'; // Corrected path
// VideoFeed component import seems unused here, maybe intended for the screen file?
// import VideoFeed from '../../../src/components/Feed/VideoFeed'; // Corrected path

// Main layout component that uses tab navigation
export default function TabsLayout() {
  const { isDarkMode } = useTheme();

  // Create content with appropriate container for web vs. mobile
  const TabContent = () => (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
          borderTopColor: isDarkMode ? '#1A1A1A' : '#EEEEEE',
          height: 60,
          paddingBottom: 5,
          ...Platform.select({
            web: {
              display: 'none', // Hide default tab bar on web, we'll use MobileNav
            },
          }),
        },
        tabBarActiveTintColor: '#ae52e3',
        tabBarInactiveTintColor: isDarkMode ? '#8E8E93' : '#999999',
      }}
      tabBar={(props) => <MobileNav {...props} />}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'search' : 'search-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: 'Activity',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'notifications' : 'notifications-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="VideoFeed"
        options={{
          title: 'Videos',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'play-circle' : 'play-circle-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />
      {/* Add the Profile screen */}
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              size={24}
              color={color}
            />
          ),
          // Optionally hide from the main tab bar if MobileNav handles it differently
          // href: null, // Uncomment this line if you DON'T want it in the MobileNav bar
        }}
      />
    </Tabs>
  );

  // For web, wrap in WebContentContainer to constrain width
  return Platform.OS === 'web' ? (
    <WebContentContainer>
      <TabContent />
    </WebContentContainer>
  ) : (
    <TabContent />
  );
}

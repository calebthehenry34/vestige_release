import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Icon } from '@rneui/themed';
import { useTheme } from '../context/ThemeContext';
import { usePostCreator } from '../context/PostCreatorContext';
import { useNotifications } from '../context/NotificationContext';
import { useNavigation } from '@react-navigation/native';
import HomeScreen from '../screens/HomeScreen';
import ExploreScreen from '../screens/ExploreScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import ActivityScreen from '../screens/ActivityScreen';
import { Post } from '../types/post';
import { TabParamList, RootStackParamList } from '../types/navigation';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type RootNavigation = NativeStackNavigationProp<RootStackParamList>;

const EmptyComponent = () => <View />;

const Tab = createBottomTabNavigator<TabParamList>();

const TabNavigator = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { setIsMenuVisible } = usePostCreator();
  const { hasUnreadNotifications } = useNotifications();
  const rootNavigation = useNavigation<RootNavigation>();

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: {
          backgroundColor: isDark ? '#121212' : '#FFFFFF',
          borderTopColor: isDark ? '#1E1E1E' : '#E5E5E5',
        },
        tabBarActiveTintColor: '#ae52e3',
        tabBarInactiveTintColor: isDark ? '#666666' : '#999999',
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Icon name="home" type="material-community" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Explore"
        component={ExploreScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Icon name="compass" type="material-community" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Create"
        component={EmptyComponent}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Icon name="plus" type="material-community" color={color} size={size} />
          ),
          tabBarButton: (props) => (
            <TouchableOpacity
              {...props}
              onPress={() => setIsMenuVisible(true)}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Activity"
        component={ActivityScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <View>
              <Icon name="heart" type="material-community" color={color} size={size} />
              {hasUnreadNotifications && (
                <View style={styles.notificationBadge} />
              )}
            </View>
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Icon name="account" type="material-community" color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF0000',
  }
});

export default TabNavigator;

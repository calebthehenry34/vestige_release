import React from 'react';
import { StyleSheet, Platform } from 'react-native';
import { createDrawerNavigator, DrawerNavigationProp } from '@react-navigation/drawer';
import { useTheme } from '../context/ThemeContext';

// Screens
import HomeScreen from '../screens/HomeScreen';
import ActivityScreen from '../screens/ActivityScreen';
import SettingsScreen from '../screens/SettingsScreen';
import RoadmapScreen from '../screens/RoadmapScreen';
import AdminScreen from '../screens/AdminScreen';
import ChatScreen from '../screens/ChatScreen';

// Navigation
import DrawerContent from './DrawerContent';

import { DrawerParamList, RootStackParamList } from '../types/navigation';
import { DrawerContentComponentProps } from '@react-navigation/drawer';
import { CompositeNavigationProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

const Drawer = createDrawerNavigator<DrawerParamList>();

export type Props = DrawerContentComponentProps;

const DrawerNavigator: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const styles = StyleSheet.create({
    drawerStyle: {
      width: '80%',
      maxWidth: 400,
      backgroundColor: isDark ? '#121212' : '#FFFFFF',
    },
    sceneContainerStyle: {
      backgroundColor: isDark ? '#121212' : '#FFFFFF',
    },
    overlayStyle: {
      backgroundColor: isDark ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.3)',
    },
  });

  return (
    <Drawer.Navigator
      drawerContent={(props) => <DrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        drawerStyle: styles.drawerStyle,
        overlayColor: 'transparent',
        sceneContainerStyle: styles.sceneContainerStyle,
        swipeEnabled: Platform.OS === 'ios',
        swipeEdgeWidth: Platform.OS === 'ios' ? 50 : 0,
      }}
    >
      <Drawer.Screen 
        name="Main" 
        component={HomeScreen}
      />
    </Drawer.Navigator>
  );
};

export default DrawerNavigator;

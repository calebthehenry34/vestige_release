import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { View, Image, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import TabNavigator from './TabNavigator';
import type { TabParamList } from '../types/navigation';
import type { RootStackParamList } from '../types/navigation';

const Drawer = createDrawerNavigator();

const CustomDrawerContent = () => {
  const { theme } = useTheme();
  const { user, signOut } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handleLogout = () => {
    signOut();
    navigation.replace('Login');
  };

  const styles = StyleSheet.create({
    drawerHeader: {
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: theme === 'dark' ? '#1E1E1E' : '#E5E5E5',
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
      borderBottomColor: theme === 'dark' ? '#1E1E1E' : '#E5E5E5',
    },
    menuText: {
      fontSize: 16,
      color: theme === 'dark' ? '#F4F4F5' : '#000000',
    },
    divider: {
      height: 8,
      backgroundColor: theme === 'dark' ? '#1E1E1E' : '#F5F5F5',
    },
    logoutButton: {
      borderBottomWidth: 0,
    },
    logoutText: {
      color: '#EF4444',
    },
  });

  return (
    <View style={{ paddingTop: 50 }}>
      <View style={styles.drawerHeader}>
        <Image
          source={user?.profilePicture ? { uri: user.profilePicture } : require('../../assets/default-avatar.png')}
          style={styles.drawerProfileImage}
        />
        <TouchableOpacity 
          style={styles.editProfileButton}
          onPress={() => {
            navigation.navigate('Profile');
          }}
        >
          <Text style={styles.editProfileText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity 
        style={styles.menuItem}
        onPress={() => {
          navigation.navigate('Profile');
        }}
      >
        <Text style={styles.menuText}>Account</Text>
      </TouchableOpacity>

      <View style={styles.divider} />

      <TouchableOpacity 
        style={[styles.menuItem, styles.logoutButton]}
        onPress={handleLogout}
      >
        <Text style={[styles.menuText, styles.logoutText]}>Log Out</Text>
      </TouchableOpacity>
    </View>
  );
};

const MainNavigator = () => {
  const { theme } = useTheme();

  return (
    <Drawer.Navigator
      drawerContent={() => <CustomDrawerContent />}
      screenOptions={{
        drawerPosition: 'right',
        drawerStyle: {
          width: Dimensions.get('window').width * 0.8,
          backgroundColor: theme === 'dark' ? '#121212' : '#FFFFFF',
        },
        headerShown: false,
      }}
    >
      <Drawer.Screen 
        name="MainTabs" 
        component={TabNavigator}
        options={{ 
          swipeEnabled: true,
          drawerPosition: 'right'
        }}
      />
    </Drawer.Navigator>
  );
};

export default MainNavigator;

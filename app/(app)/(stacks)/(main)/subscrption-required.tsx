import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../../../../src/context/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../../src/context/AuthContext';

export default function SubscriptionRequiredScreen() {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const router = useRouter();
  const { logout } = useAuth();

  const handleUpgrade = () => {
    router.navigate('/(app)/(settings)/subscription');
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)');
  };

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: isDark ? '#FFFFFF' : '#000000' }]}>
          Subscription Required
        </Text>
      </View>

      <View style={styles.content}>
        <Ionicons name="key" size={72} color="#AE52E3" style={styles.icon} />

        <Text
          style={[styles.message, { color: isDark ? '#FFFFFF' : '#000000' }]}
        >
          Your subscription has expired or payment is past due. Please update
          your subscription to continue using all features.
        </Text>

        <TouchableOpacity style={styles.upgradeButton} onPress={handleUpgrade}>
          <Text style={styles.upgradeButtonText}>Upgrade Subscription</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text
            style={[
              styles.logoutButtonText,
              { color: isDark ? '#FFFFFF' : '#000000' },
            ]}
          >
            Log Out
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#33333333',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  icon: {
    marginBottom: 20,
  },
  message: {
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  upgradeButton: {
    backgroundColor: '#AE52E3',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginBottom: 16,
  },
  upgradeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  logoutButton: {
    padding: 12,
  },
  logoutButtonText: {
    fontSize: 16,
  },
});

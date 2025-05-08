import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Text,
  TouchableOpacity,
  ScrollView,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import adminService from '../../services/adminService';
import AnalyticsTab from './tabs/AnalyticsTab';
import UsersTab from './tabs/UsersTab';
import PostsTab from './tabs/PostsTab';
import ReportsTab from './tabs/ReportsTab';
import SecurityTab from './tabs/SecurityTab';
import SystemTab from './tabs/SystemTab'; // Import the new SystemTab

// Define color themes directly in the component to avoid dependency on external ThemeContext
export const lightColors = {
  background: '#FFFFFF',
  text: '#000000',
  primary: '#007AFF',
  secondary: '#6C757D',
  success: '#28A745',
  danger: '#DC3545',
  warning: '#FFC107',
  info: '#17A2B8',
  border: '#DEE2E6',
  card: '#F8F9FA',
  input: '#E9ECEF',
  tabBar: '#F8F9FA',
  tabActive: '#007AFF',
  tabInactive: '#6C757D',
};

export const darkColors = {
  background: '#121212',
  text: '#FFFFFF',
  primary: '#0A84FF',
  secondary: '#6C757D',
  success: '#28A745',
  danger: '#DC3545',
  warning: '#FFC107',
  info: '#17A2B8',
  border: '#343A40',
  card: '#1E1E1E',
  input: '#2D2D2D',
  tabBar: '#1E1E1E',
  tabActive: '#0A84FF',
  tabInactive: '#A0A0A0',
};

// Main component
const AdminDashboardScreen: React.FC = () => {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? darkColors : lightColors;
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('system'); // Default to the new system tab

  const tabs = [
    { key: 'system', title: 'System', icon: 'server-outline' }, // Add the new System tab first
    { key: 'analytics', title: 'Analytics', icon: 'analytics-outline' },
    { key: 'users', title: 'Users', icon: 'people-outline' },
    { key: 'posts', title: 'Posts', icon: 'images-outline' },
    { key: 'reports', title: 'Reports', icon: 'flag-outline' },
    { key: 'security', title: 'Security', icon: 'shield-outline' },
  ];

  useEffect(() => {
    // Initialize admin service when component mounts
    const initializeAdminService = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Try to fetch analytics to validate admin rights
        await adminService.getAnalytics();

        setIsLoading(false);
      } catch (err: any) {
        setIsLoading(false);

        // Handle different error types
        let errorMessage = 'Failed to initialize admin dashboard';

        if (err.response) {
          // Handle specific HTTP errors
          switch (err.response.status) {
            case 401:
              errorMessage =
                'Authentication failed. Please log out and log in again.';
              break;
            case 403:
              errorMessage = 'You do not have admin privileges.';
              break;
            case 404:
              errorMessage =
                'Admin API endpoint not found. Please verify server configuration.';
              break;
            default:
              errorMessage = `Server error: ${err.response.status}`;
          }
        } else if (err.message) {
          errorMessage = err.message;
        }

        setError(errorMessage);
        console.error('Admin dashboard initialization error:', err);
      }
    };

    initializeAdminService();
  }, []);

  const renderTabContent = () => {
    // Render the appropriate tab content based on the active tab
    switch (activeTab) {
      case 'analytics':
        return <AnalyticsTab colors={colors} onChangeTab={setActiveTab} />;
      case 'users':
        return <UsersTab colors={colors} />;
      case 'posts':
        return <PostsTab colors={colors} />;
      case 'reports':
        return <ReportsTab colors={colors} />;
      case 'security':
        return <SecurityTab colors={colors} />;
      case 'system': // Add case for the new System tab
        return <SystemTab colors={colors} />;
      default:
        return <SystemTab colors={colors} />; // Default to System tab
    }
  };

  const retryInitialization = () => {
    // Reset error state and try again
    setError(null);

    // Initialize admin service and fetch data
    const initializeAdminService = async () => {
      try {
        setIsLoading(true);

        // Try to fetch analytics to validate admin rights
        await adminService.getAnalytics();

        setIsLoading(false);
      } catch (err: any) {
        setIsLoading(false);

        // Handle different error types
        let errorMessage = 'Failed to initialize admin dashboard';

        if (err.response) {
          // Handle specific HTTP errors
          switch (err.response.status) {
            case 401:
              errorMessage =
                'Authentication failed. Please log out and log in again.';
              break;
            case 403:
              errorMessage = 'You do not have admin privileges.';
              break;
            case 404:
              errorMessage =
                'Admin API endpoint not found. Please verify server configuration.';
              break;
            default:
              errorMessage = `Server error: ${err.response.status}`;
          }
        } else if (err.message) {
          errorMessage = err.message;
        }

        setError(errorMessage);
        console.error('Admin dashboard retry error:', err);
      }
    };

    initializeAdminService();
  };

  const handleGoBack = () => {
    router.back();
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.text }]}>
          Loading admin dashboard...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={48} color={colors.danger} />
          <Text style={[styles.errorText, { color: colors.danger }]}>
            Error
          </Text>
          <Text style={[styles.errorMessage, { color: colors.text }]}>
            {error}
          </Text>

          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: colors.primary }]}
            onPress={retryInitialization}
          >
            <Text style={styles.retryButtonText}>Retry Connection</Text>
          </TouchableOpacity>

          <View style={styles.errorTipsContainer}>
            <Text style={[styles.errorTipsTitle, { color: colors.text }]}>
              Troubleshooting Tips:
            </Text>
            <Text style={[styles.errorTipsText, { color: colors.text }]}>
              • Verify you have admin privileges
            </Text>
            <Text style={[styles.errorTipsText, { color: colors.text }]}>
              • Try logging out and logging back in
            </Text>
            <Text style={[styles.errorTipsText, { color: colors.text }]}>
              • Check your internet connection
            </Text>
            <Text style={[styles.errorTipsText, { color: colors.text }]}>
              • Verify the API server is running
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Admin Dashboard
        </Text>
      </View>

      <View
        style={[
          styles.tabBar,
          { backgroundColor: colors.tabBar, borderBottomColor: colors.border },
        ]}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tabItem,
                activeTab === tab.key && {
                  borderBottomColor: colors.primary,
                  borderBottomWidth: 2,
                },
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Ionicons
                name={tab.icon as any}
                color={
                  activeTab === tab.key ? colors.tabActive : colors.tabInactive
                }
                size={20}
              />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color:
                      activeTab === tab.key
                        ? colors.tabActive
                        : colors.tabInactive,
                  },
                ]}
              >
                {tab.title}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.tabContent}>{renderTabContent()}</View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    marginRight: 16,
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  themeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  errorText: {
    marginTop: 16,
    fontSize: 20,
    fontWeight: 'bold',
  },
  errorMessage: {
    marginTop: 8,
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tabLabel: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  tabContent: {
    flex: 1,
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  placeholderIcon: {
    marginBottom: 20,
  },
  placeholderTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  placeholderText: {
    fontSize: 16,
    textAlign: 'center',
    maxWidth: '80%',
    lineHeight: 24,
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  retryButton: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 6,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  errorTipsContainer: {
    marginTop: 30,
    width: '100%',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e1e4e8',
  },
  errorTipsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  errorTipsText: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 4,
  },
});

export default AdminDashboardScreen;

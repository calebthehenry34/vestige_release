import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@rneui/themed';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SettingsStackParamList } from '../../types/navigation';
import authService from '../../services/authService';

type DeleteAccountScreenNavigationProp = NativeStackNavigationProp<SettingsStackParamList, 'DeleteAccount'>;

const DeleteAccountScreen = () => {
  const { isDarkMode } = useTheme();  // Updated to use isDarkMode directly
  const isDark = isDarkMode;  // More consistent with other screens
  const navigation = useNavigation<DeleteAccountScreenNavigationProp>();
  const { logout } = useAuth();
  
  const [deleteText, setDeleteText] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isValidForm = deleteText.toLowerCase() === 'delete' && password.length > 0;

  const handleDeleteAccount = async () => {
    if (!isValidForm) return;

    try {
      setLoading(true);
      setError(null);
      
      // In a real implementation, we would call API to verify password and delete account
      // For example:
      // await api.post('/users/delete', { password });
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Confirm again with a modal since this is a destructive action
      Alert.alert(
        'Confirm Account Deletion',
        'This action is permanent. All your data, posts, and profile information will be permanently deleted.',
        [
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => setLoading(false),
          },
          {
            text: 'Permanently Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                // In a real implementation, this would send the actual delete request
                // Simulate API call
                await new Promise(resolve => setTimeout(resolve, 1000));
                
                // Show success message
                Alert.alert(
                  'Account Deleted',
                  'Your account has been successfully deleted. Thank you for using Vestige.',
                  [
                    {
                      text: 'OK',
                      onPress: () => logout(),
                    },
                  ]
                );
              } catch (error) {
                setLoading(false);
                setError(error instanceof Error ? error.message : 'Failed to delete account. Please try again.');
              }
            },
          },
        ],
      );
    } catch (error) {
      setLoading(false);
      setError(error instanceof Error ? error.message : 'Failed to delete account. Please try again.');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#121212' : '#FFFFFF' }]}>
      <View style={[styles.header, { borderBottomColor: isDark ? '#1E1E1E' : '#E5E5E5' }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon
            name="chevron-left"
            type="feather"
            color={isDark ? '#F4F4F5' : '#000000'}
            size={24}
          />
        </TouchableOpacity>
        <Text style={[styles.title, { color: isDark ? '#F4F4F5' : '#000000' }]}>Delete Account</Text>
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={[
          styles.warningContainer, 
          { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.1)' }
        ]}>
          <Icon
            name="alert-triangle"
            type="feather"
            color="#EF4444"
            size={24}
          />
          <Text style={[styles.warningText, { color: isDark ? '#FF6B6B' : '#EF4444' }]}>
            Account deletion is permanent and cannot be undone. All your data, posts, comments, and profile information will be permanently removed from our servers.
          </Text>
        </View>

        <View style={styles.formContainer}>
          <Text style={[styles.label, { color: isDark ? '#F4F4F5' : '#000000' }]}>
            To confirm, type "delete" below:
          </Text>
          <TextInput
            style={[
              styles.input, 
              { 
                backgroundColor: isDark ? '#1E1E1E' : '#F5F5F5',
                color: isDark ? '#F4F4F5' : '#000000',
                borderColor: isDark ? '#2A2A2A' : '#E5E5E5'
              }
            ]}
            value={deleteText}
            onChangeText={setDeleteText}
            placeholder="Type 'delete' here"
            placeholderTextColor={isDark ? '#A1A1AA' : '#A3A3A3'}
            autoCapitalize="none"
          />

          <Text style={[styles.label, { color: isDark ? '#F4F4F5' : '#000000', marginTop: 24 }]}>
            Enter your password:
          </Text>
          <TextInput
            style={[
              styles.input, 
              { 
                backgroundColor: isDark ? '#1E1E1E' : '#F5F5F5',
                color: isDark ? '#F4F4F5' : '#000000',
                borderColor: isDark ? '#2A2A2A' : '#E5E5E5'
              }
            ]}
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor={isDark ? '#A1A1AA' : '#A3A3A3'}
            secureTextEntry
          />

          {error && (
            <Text style={[styles.errorText, { color: isDark ? '#FF6B6B' : '#EF4444' }]}>
              {error}
            </Text>
          )}

          <TouchableOpacity
            style={[
              styles.deleteButton,
              { 
                backgroundColor: isDark ? '#FF5252' : '#EF4444',
                opacity: isValidForm && !loading ? 1 : 0.5 
              }
            ]}
            onPress={handleDeleteAccount}
            disabled={!isValidForm || loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.deleteButtonText}>Permanently Delete Account</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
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
    padding: 16,
    borderBottomWidth: 1,
  },
  backButton: {
    marginRight: 16,
  },
  title: {
    fontSize: 20,
    fontFamily: 'Roobert-Medium', // Using the app's font family for consistency
  },
  scrollView: {
    flex: 1,
  },
  warningContainer: {
    borderRadius: 8,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  warningText: {
    marginLeft: 12,
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'Roobert-Regular', // Using the app's font family for consistency
  },
  formContainer: {
    padding: 16,
    marginTop: 16,
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    fontFamily: 'Roobert-Medium', // Using the app's font family for consistency
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    fontFamily: 'Roobert-Regular', // Using the app's font family for consistency
  },
  deleteButton: {
    height: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 36,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Roobert-Medium', // Using the app's font family for consistency
  },
  errorText: {
    marginTop: 8,
    fontSize: 14,
    fontFamily: 'Roobert-Regular', // Using the app's font family for consistency
  },
});

export default DeleteAccountScreen;

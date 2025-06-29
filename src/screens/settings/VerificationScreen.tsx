import LoadingSpinner from '@/src/components/Common/LoadingSpinner.native';
import { Icon, Input } from '@rneui/themed';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import settingsService from '../../services/settingsService';

import * as ImagePicker from 'expo-image-picker';
import { showMessage } from 'react-native-flash-message';

interface VerificationStatus {
  status: 'unverified' | 'pending' | 'verified' | 'rejected';
  reason?: string;
  submittedAt?: string;
}

const VerificationScreen = () => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<VerificationStatus>({
    status: 'unverified',
  });
  const [formData, setFormData] = useState({
    fullName: '',
    category: '',
    document: '',
  });

  useEffect(() => {
    loadVerificationStatus();
  }, []);

  const loadVerificationStatus = async () => {
    try {
      const response = await settingsService.getVerificationStatus();
      setStatus(response);
    } catch (error) {
      showMessage({
        message: 'Error loading verification status',
        type: 'danger',
      });
    } finally {
      setLoading(false);
    }
  };

  const pickDocument = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: false,
        quality: 1,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setFormData({
          ...formData,
          document: `data:image/jpeg;base64,${result.assets[0].base64}`,
        });
      }
    } catch (error) {
      showMessage({
        message: 'Error selecting document',
        type: 'danger',
      });
    }
  };

  const handleSubmit = async () => {
    if (!formData.fullName || !formData.category || !formData.document) {
      showMessage({
        message: 'Please fill in all fields',
        type: 'warning',
      });
      return;
    }

    try {
      setSubmitting(true);
      await settingsService.requestVerification(formData);
      await loadVerificationStatus();
      showMessage({
        message: 'Verification request submitted successfully',
        type: 'success',
      });
    } catch (error) {
      showMessage({
        message: 'Failed to submit verification request',
        type: 'danger',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#121212' : '#FFFFFF',
    },
    header: {
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
    },
    headerText: {
      fontSize: 16,
      fontFamily: 'Roobert-Medium',
      color: isDark ? '#F4F4F5' : '#262626',
    },
    description: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
      marginTop: 8,
    },
    content: {
      padding: 16,
    },
    statusContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
      padding: 16,
      borderRadius: 8,
      marginBottom: 24,
    },
    statusIcon: {
      marginRight: 12,
    },
    statusText: {
      fontSize: 14,
      fontFamily: 'Roobert-Medium',
      color: isDark ? '#F4F4F5' : '#262626',
    },
    statusDescription: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
      marginTop: 4,
    },
    input: {
      marginBottom: 16,
    },
    inputContainer: {
      borderWidth: 1,
      borderColor: isDark ? '#262626' : '#E5E5E5',
      borderRadius: 8,
      backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
    },
    inputText: {
      color: isDark ? '#F4F4F5' : '#262626',
      fontFamily: 'Roobert-Regular',
    },
    documentButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
      padding: 16,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: isDark ? '#262626' : '#E5E5E5',
      marginBottom: 24,
    },
    documentText: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#F4F4F5' : '#262626',
      marginLeft: 8,
    },
    submitButton: {
      backgroundColor: '#2196F3',
      padding: 16,
      borderRadius: 8,
      alignItems: 'center',
    },
    submitText: {
      fontSize: 14,
      fontFamily: 'Roobert-Medium',
      color: '#FFFFFF',
    },
  });

  const renderStatus = () => {
    let icon, color;
    switch (status.status) {
      case 'verified':
        icon = 'check-decagram';
        color = '#22C55E';
        break;
      case 'pending':
        icon = 'clock-outline';
        color = '#F59E0B';
        break;
      case 'rejected':
        icon = 'close-circle';
        color = '#EF4444';
        break;
      default:
        icon = 'shield-outline';
        color = isDark ? '#A3A3A3' : '#525252';
    }

    return (
      <View style={styles.statusContainer}>
        <Icon
          name={icon}
          type='material-community'
          size={24}
          color={color}
          style={styles.statusIcon}
        />
        <View>
          <Text style={styles.statusText}>
            {status.status.charAt(0).toUpperCase() + status.status.slice(1)}
          </Text>
          <Text style={styles.statusDescription}>
            {status.status === 'verified' && 'Your account is verified'}
            {status.status === 'pending' && 'Your request is under review'}
            {status.status === 'rejected' && `Reason: ${status.reason}`}
            {status.status === 'unverified' && 'Submit a verification request'}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Verification</Text>
        <Text style={styles.description}>
          Get verified to show that your account is authentic
        </Text>
      </View>

      <View style={styles.content}>
        {renderStatus()}

        {status.status === 'unverified' && (
          <>
            <Input
              placeholder='Full Name'
              value={formData.fullName}
              onChangeText={(text) =>
                setFormData({ ...formData, fullName: text })
              }
              containerStyle={styles.input}
              inputContainerStyle={styles.inputContainer}
              inputStyle={styles.inputText}
            />

            <Input
              placeholder='Category (e.g., Public Figure, Business)'
              value={formData.category}
              onChangeText={(text) =>
                setFormData({ ...formData, category: text })
              }
              containerStyle={styles.input}
              inputContainerStyle={styles.inputContainer}
              inputStyle={styles.inputText}
            />

            <TouchableOpacity
              style={styles.documentButton}
              onPress={pickDocument}
            >
              <Icon
                name={formData.document ? 'check' : 'upload'}
                type='material-community'
                size={20}
                color={isDark ? '#F4F4F5' : '#262626'}
              />
              <Text style={styles.documentText}>
                {formData.document
                  ? 'Document Selected'
                  : 'Upload Verification Document'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.submitButton, submitting && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color='#FFFFFF' />
              ) : (
                <Text style={styles.submitText}>Submit Request</Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
};

export default VerificationScreen;

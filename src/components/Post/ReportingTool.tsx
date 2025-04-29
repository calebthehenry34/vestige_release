import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

interface ReportingToolProps {
  onReport: (reason: string) => Promise<void>;
}

const REPORT_REASONS = [
  { id: 'spam', label: 'Spam', icon: 'message-alert-outline' as const },
  {
    id: 'inappropriate',
    label: 'Inappropriate Content',
    icon: 'alert-circle-outline' as const,
  },
  { id: 'violence', label: 'Violence', icon: 'alert-octagon-outline' as const },
  {
    id: 'harassment',
    label: 'Harassment',
    icon: 'account-alert-outline' as const,
  },
  { id: 'copyright', label: 'Copyright Violation', icon: 'copyright' as const },
  { id: 'other', label: 'Other', icon: 'dots-horizontal' as const },
];

const ReportingTool: React.FC<ReportingToolProps> = ({ onReport }) => {
  const { themeMode } = useTheme();
  const isDarkMode = themeMode === 'dark';
  const [submitting, setSubmitting] = useState(false);

  const handleReport = async (reason: string) => {
    if (submitting) return;

    try {
      setSubmitting(true);
      await onReport(reason);
      Alert.alert(
        'Success',
        'Thank you for your report. We will review it shortly.'
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to submit report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text
        style={[styles.title, { color: isDarkMode ? '#ffffff' : '#000000' }]}
      >
        Report Post
      </Text>
      <Text
        style={[styles.subtitle, { color: isDarkMode ? '#a1a1aa' : '#71717a' }]}
      >
        Please select a reason for reporting this post
      </Text>
      <View style={styles.reasonsContainer}>
        {REPORT_REASONS.map((reason) => (
          <TouchableOpacity
            key={reason.id}
            style={[
              styles.reasonButton,
              { backgroundColor: isDarkMode ? '#18181b' : '#f4f4f5' },
            ]}
            onPress={() => handleReport(reason.id)}
            disabled={submitting}
          >
            <MaterialCommunityIcons
              name={reason.icon}
              size={24}
              color={isDarkMode ? '#ffffff' : '#000000'}
            />
            <Text
              style={[
                styles.reasonText,
                { color: isDarkMode ? '#ffffff' : '#000000' },
              ]}
            >
              {reason.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 24,
  },
  reasonsContainer: {
    gap: 12,
  },
  reasonButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  reasonText: {
    fontSize: 16,
    fontWeight: '500',
  },
});

export default ReportingTool;

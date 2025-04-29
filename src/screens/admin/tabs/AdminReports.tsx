import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  FlatList,
  RefreshControl,
} from 'react-native';
import { useTheme } from '../../../context/ThemeContext';
import adminService from '../../../services/adminService';

interface Report {
  _id: string;
  post: {
    _id: string;
    caption: string;
  };
  reporter: {
    username: string;
  };
  reported: {
    username: string;
  };
  reason: string;
  status: 'pending' | 'resolved' | 'dismissed';
  createdAt: string;
}

const AdminReports: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';

  const fetchReports = async (showRefreshing = false) => {
    if (showRefreshing) {
      setRefreshing(true);
    }
    try {
      setError(null);
      const response = await adminService.getReports({ filter: 'pending' });
      setReports(response);
    } catch (err) {
      console.error('Error fetching reports:', err);
      setError('Failed to load reports. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleRefresh = () => {
    fetchReports(true);
  };

  const handleResolveReport = async (
    reportId: string,
    action: 'resolve' | 'dismiss'
  ) => {
    try {
      await adminService.resolveReport(reportId, action);
      setReports((current) =>
        current.filter((report) => report._id !== reportId)
      );
    } catch (err) {
      console.error('Error resolving report:', err);
      // Show error toast or alert here
    }
  };

  const renderReport = ({ item: report }: { item: Report }) => (
    <View
      style={[
        styles.reportCard,
        { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' },
      ]}
    >
      <View style={styles.reportHeader}>
        <Text
          style={[
            styles.reporterText,
            { color: isDark ? '#FFFFFF' : '#000000' },
          ]}
        >
          {report.reporter.username} reported {report.reported.username}
        </Text>
        <Text
          style={[styles.dateText, { color: isDark ? '#A1A1AA' : '#71717A' }]}
        >
          {new Date(report.createdAt).toLocaleDateString()}
        </Text>
      </View>

      <Text
        style={[
          styles.reasonText,
          { color: isDark ? '#FFFFFF99' : '#00000099' },
        ]}
      >
        {report.reason}
      </Text>

      <Text
        style={[styles.postText, { color: isDark ? '#A1A1AA' : '#71717A' }]}
        numberOfLines={2}
      >
        Post: {report.post.caption || 'No caption'}
      </Text>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.actionButton, styles.resolveButton]}
          onPress={() => handleResolveReport(report._id, 'resolve')}
        >
          <Text style={styles.actionButtonText}>Resolve</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.dismissButton]}
          onPress={() => handleResolveReport(report._id, 'dismiss')}
        >
          <Text style={[styles.actionButtonText, { color: '#FF4444' }]}>
            Dismiss
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
        ]}
      >
        <ActivityIndicator
          size="large"
          color={isDark ? '#FFFFFF' : '#000000'}
        />
      </View>
    );
  }

  if (error) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
        ]}
      >
        <Text style={[styles.errorText, { color: '#FF4444' }]}>{error}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            setLoading(true);
            fetchReports();
          }}
        >
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
      ]}
    >
      <FlatList
        data={reports}
        renderItem={renderReport}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={isDark ? '#FFFFFF' : '#000000'}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text
              style={[
                styles.emptyText,
                { color: isDark ? '#A1A1AA' : '#71717A' },
              ]}
            >
              No pending reports
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  listContent: {
    flexGrow: 1,
    padding: 16,
  },
  emptyContainer: {
    paddingTop: 32,
    alignItems: 'center',
  },
  reportCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reporterText: {
    fontSize: 16,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 12,
  },
  reasonText: {
    fontSize: 14,
    marginBottom: 8,
  },
  postText: {
    fontSize: 14,
    marginBottom: 12,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  resolveButton: {
    backgroundColor: '#4CAF50',
  },
  dismissButton: {
    backgroundColor: '#FFE5E5',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#0F62FE',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '500',
  },
});

export default AdminReports;

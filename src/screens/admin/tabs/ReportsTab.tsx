import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text, FlatList, ActivityIndicator, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import adminService from '../../../services/adminService';

interface Reporter {
  _id: string;
  username: string;
  profilePicture?: string;
}

interface Reported {
  _id: string;
  username: string;
  profilePicture?: string;
}

interface Post {
  _id: string;
  caption: string;
}

interface Handler {
  _id: string;
  username: string;
}

interface Report {
  _id: string;
  type: 'post' | 'user' | 'comment';
  reason: string;
  details?: string;
  reporter: Reporter;
  reported: Reported;
  post?: Post;
  status: 'pending' | 'resolved' | 'dismissed';
  createdAt: string;
  handledBy?: Handler;
  handledAt?: string;
}

// Accept colors as props rather than using ThemeContext
interface ReportsTabProps {
  colors: any;
}

const ReportsTab: React.FC<ReportsTabProps> = ({ colors }) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'resolved'>('all');
  const [range, setRange] = useState<'week' | 'month' | 'year'>('week');

  useEffect(() => {
    fetchReports();
  }, [filter, range]);

  const fetchReports = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Fetch real reports data from the backend API
      const data = await adminService.getReports(filter, range);
      
      setReports(data);
      setIsLoading(false);
    } catch (err: any) {
      setIsLoading(false);
      setError(err.message || 'Failed to fetch reports');
      console.error('Reports fetch error:', err);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchReports();
    } catch (err) {
      // Error is already handled in fetchReports
    }
    setIsRefreshing(false);
  };

  const handleResolveReport = (report: Report, action: 'resolve' | 'dismiss') => {
    Alert.alert(
      action === 'resolve' ? 'Resolve Report' : 'Dismiss Report',
      `Are you sure you want to ${action} this report?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'default',
          onPress: async () => {
            try {
              await adminService.resolveReport(report._id, action);
              
              // Update local state after API confirmation
              setReports(prev => 
                prev.map(r => 
                  r._id === report._id 
                    ? { ...r, status: action === 'resolve' ? 'resolved' : 'dismissed' } 
                    : r
                )
              );
              
              Alert.alert('Success', `Report has been ${action === 'resolve' ? 'resolved' : 'dismissed'}.`);
            } catch (err: any) {
              Alert.alert('Error', `Failed to ${action} report: ${err.message}`);
            }
          }
        }
      ]
    );
  };

  const renderFilterButtons = () => (
    <View style={styles.filterButtons}>
      <TouchableOpacity
        style={[
          styles.filterButton,
          filter === 'all' && { backgroundColor: colors.primary },
        ]}
        onPress={() => setFilter('all')}
      >
        <Text
          style={[
            styles.filterButtonText,
            { color: filter === 'all' ? '#fff' : colors.text },
          ]}
        >
          All
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.filterButton,
          filter === 'pending' && { backgroundColor: colors.warning },
        ]}
        onPress={() => setFilter('pending')}
      >
        <Text
          style={[
            styles.filterButtonText,
            { color: filter === 'pending' ? '#fff' : colors.text },
          ]}
        >
          Pending
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.filterButton,
          filter === 'resolved' && { backgroundColor: colors.success },
        ]}
        onPress={() => setFilter('resolved')}
      >
        <Text
          style={[
            styles.filterButtonText,
            { color: filter === 'resolved' ? '#fff' : colors.text },
          ]}
        >
          Resolved
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderRangeButtons = () => (
    <View style={styles.rangeButtons}>
      <TouchableOpacity
        style={[
          styles.rangeButton,
          range === 'week' && { backgroundColor: colors.primary },
        ]}
        onPress={() => setRange('week')}
      >
        <Text
          style={[
            styles.rangeButtonText,
            { color: range === 'week' ? '#fff' : colors.text },
          ]}
        >
          Week
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.rangeButton,
          range === 'month' && { backgroundColor: colors.primary },
        ]}
        onPress={() => setRange('month')}
      >
        <Text
          style={[
            styles.rangeButtonText,
            { color: range === 'month' ? '#fff' : colors.text },
          ]}
        >
          Month
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.rangeButton,
          range === 'year' && { backgroundColor: colors.primary },
        ]}
        onPress={() => setRange('year')}
      >
        <Text
          style={[
            styles.rangeButtonText,
            { color: range === 'year' ? '#fff' : colors.text },
          ]}
        >
          Year
        </Text>
      </TouchableOpacity>
    </View>
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return colors.warning;
      case 'resolved':
        return colors.success;
      case 'dismissed':
        return colors.secondary;
      default:
        return colors.text;
    }
  };

  const renderReportItem = ({ item }: { item: Report }) => (
    <View style={[styles.reportItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.reportHeader}>
        <View>
          <Text style={[styles.reportType, { color: colors.text }]}>
            {item.type.charAt(0).toUpperCase() + item.type.slice(1)} Report
          </Text>
          <View style={styles.dateContainer}>
            <Ionicons name="calendar-outline" size={12} color={colors.secondary} />
            <Text style={[styles.reportDate, { color: colors.secondary }]}>
              {new Date(item.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '30' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Text>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />
      
      <View style={styles.reportContent}>
        <Text style={[styles.reasonLabel, { color: colors.text }]}>Reason:</Text>
        <Text style={[styles.reasonText, { color: colors.text }]}>{item.reason}</Text>
        
        {item.details && (
          <>
            <Text style={[styles.detailsLabel, { color: colors.text }]}>Details:</Text>
            <Text style={[styles.detailsText, { color: colors.text }]}>{item.details}</Text>
          </>
        )}
        
        <View style={styles.userInfoContainer}>
          <View style={styles.userInfoItem}>
            <Text style={[styles.userLabel, { color: colors.text }]}>Reported by:</Text>
            <Text style={[styles.username, { color: colors.primary }]}>
              {item.reporter.username}
            </Text>
          </View>
          
          <View style={styles.userInfoItem}>
            <Text style={[styles.userLabel, { color: colors.text }]}>Reported:</Text>
            <Text style={[styles.username, { color: colors.danger }]}>
              {item.reported.username}
            </Text>
          </View>
        </View>
        
        {item.post && (
          <View style={styles.postInfo}>
            <Text style={[styles.postLabel, { color: colors.text }]}>Post:</Text>
            <Text style={[styles.postCaption, { color: colors.text }]} numberOfLines={2}>
              {item.post.caption || 'No caption'}
            </Text>
          </View>
        )}
      </View>
      
      {item.status === 'pending' && (
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.dismissButton, { backgroundColor: colors.secondary + '20' }]}
            onPress={() => handleResolveReport(item, 'dismiss')}
          >
            <Text style={[styles.actionButtonText, { color: colors.secondary }]}>Dismiss</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.resolveButton, { backgroundColor: colors.success + '20' }]}
            onPress={() => handleResolveReport(item, 'resolve')}
          >
            <Text style={[styles.actionButtonText, { color: colors.success }]}>Resolve</Text>
          </TouchableOpacity>
        </View>
      )}
      
      {item.status !== 'pending' && item.handledBy && (
        <View style={styles.handledInfo}>
          <Text style={[styles.handledText, { color: colors.secondary }]}>
            {item.status === 'resolved' ? 'Resolved' : 'Dismissed'} by {item.handledBy.username}
            {item.handledAt && ` on ${new Date(item.handledAt).toLocaleDateString()}`}
          </Text>
        </View>
      )}
    </View>
  );

  if (isLoading && !isRefreshing) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.danger }]}>Error: {error}</Text>
        <Text style={[styles.refreshText, { color: colors.primary }]} onPress={fetchReports}>
          Tap to retry
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.filters}>
        {renderFilterButtons()}
        {renderRangeButtons()}
      </View>
      
      <FlatList
        data={reports}
        renderItem={renderReportItem}
        keyExtractor={item => item._id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="alert-circle-outline" size={48} color={colors.secondary} />
            <Text style={[styles.emptyText, { color: colors.text }]}>
              No reports found for the selected filter and time range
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
  filters: {
    padding: 16,
    paddingBottom: 8,
  },
  filterButtons: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonText: {
    fontWeight: '500',
  },
  rangeButtons: {
    flexDirection: 'row',
  },
  rangeButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangeButtonText: {
    fontWeight: '500',
  },
  list: {
    padding: 16,
    paddingTop: 8,
  },
  reportItem: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 16,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  reportType: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  reportDate: {
    fontSize: 12,
    marginLeft: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  reportContent: {
    marginBottom: 16,
  },
  reasonLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  reasonText: {
    fontSize: 14,
    marginBottom: 12,
  },
  detailsLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  detailsText: {
    fontSize: 14,
    marginBottom: 12,
  },
  userInfoContainer: {
    marginBottom: 12,
  },
  userInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  userLabel: {
    fontSize: 14,
    marginRight: 4,
  },
  username: {
    fontSize: 14,
    fontWeight: '500',
  },
  postInfo: {
    marginTop: 4,
  },
  postLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  postCaption: {
    fontSize: 14,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dismissButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  resolveButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  actionButtonText: {
    fontWeight: '500',
  },
  handledInfo: {
    marginTop: 8,
    alignItems: 'center',
  },
  handledText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    textAlign: 'center',
  },
  errorText: {
    margin: 20,
    fontSize: 16,
    textAlign: 'center',
  },
  refreshText: {
    fontSize: 16,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});

export default ReportsTab;

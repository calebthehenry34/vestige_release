import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, RefreshControl, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import adminService from '../../../services/adminService';

interface AnalyticsData {
  totalUsers: number;
  activeUsers: {
    daily: number;
    weekly: number;
    monthly: number;
  };
  totalPosts: number;
  newPosts: {
    daily: number;
    weekly: number;
    monthly: number;
  };
  engagement: {
    likes: number;
    comments: number;
    shares: number;
  };
  metrics: {
    label: string;
    value: number;
    percentChange: number;
  }[];
}

// We'll accept colors directly as props rather than using ThemeContext
interface AnalyticsTabProps {
  colors: any;
  onChangeTab?: (tabKey: string) => void;
}

const AnalyticsTab: React.FC<AnalyticsTabProps> = ({ colors, onChangeTab }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);

  const loadAnalytics = async () => {
    try {
      setError(null);
      setIsLoading(true);
      
      // Fetch real data from the backend API
      const data = await adminService.getAnalytics();
      
      // Transform the API response to match our component's data structure
      const analyticsData: AnalyticsData = {
        totalUsers: data.totalUsers || 0,
        activeUsers: {
          daily: data.newUsersToday || 0,
          weekly: data.userGrowthData?.reduce((sum: number, day: {count: number}) => sum + day.count, 0) || 0,
          monthly: data.totalUsers || 0  // Fallback if not provided
        },
        totalPosts: data.totalPosts || 0,
        newPosts: {
          daily: data.newPostsToday || 0,
          weekly: data.postGrowthData?.reduce((sum: number, day: {count: number}) => sum + day.count, 0) || 0,
          monthly: data.totalPosts || 0  // Fallback if not provided
        },
        engagement: {
          likes: data.engagement?.likes || 0,
          comments: data.engagement?.comments || 0,
          shares: data.engagement?.shares || 0
        },
        metrics: [
          { 
            label: 'User Growth', 
            value: data.userGrowthRate || 0, 
            percentChange: data.userGrowthPercentage || 0 
          },
          { 
            label: 'Post Growth', 
            value: data.postGrowthRate || 0, 
            percentChange: data.postGrowthPercentage || 0 
          },
          { 
            label: 'Engagement', 
            value: data.engagementRate || 0, 
            percentChange: data.engagementChange || 0 
          },
          { 
            label: 'Retention', 
            value: data.retentionRate || 0, 
            percentChange: data.retentionChange || 0 
          }
        ]
      };
      
      setAnalytics(analyticsData);
      setIsLoading(false);
    } catch (err: any) {
      setIsLoading(false);
      setError(err.message || 'Failed to load analytics');
      console.error('Failed to load analytics:', err);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadAnalytics();
    setIsRefreshing(false);
  };

  const renderMetricCard = (title: string, value: number | string, icon: string, percentChange?: number, onPress?: () => void) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={styles.cardHeader}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>{title}</Text>
        <Ionicons name={icon as any} size={24} color={colors.primary} />
      </View>
      <Text style={[styles.cardValue, { color: colors.text }]}>{value}</Text>
      
      {percentChange !== undefined && (
        <View style={styles.trendContainer}>
          <Ionicons 
            name={percentChange >= 0 ? 'arrow-up-outline' : 'arrow-down-outline'} 
            size={16} 
            color={percentChange >= 0 ? colors.success : colors.danger} 
          />
          <Text 
            style={[
              styles.trendText, 
              { color: percentChange >= 0 ? colors.success : colors.danger }
            ]}
          >
            {Math.abs(percentChange).toFixed(1)}%
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  if (isLoading && !isRefreshing) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.text }]}>Loading analytics...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.errorContainer, { backgroundColor: colors.background }]}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.danger} />
        <Text style={[styles.errorText, { color: colors.danger }]}>Error</Text>
        <Text style={[styles.errorMessage, { color: colors.text }]}>{error}</Text>
        <Text 
          style={[styles.retryText, { color: colors.primary }]}
          onPress={loadAnalytics}
        >
          Tap to retry
        </Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }
    >

      {/* Main metrics */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Overview</Text>
      </View>
      <View style={styles.metricsGrid}>
        {analytics && (
          <>
            {renderMetricCard(
              'Total Users', 
              analytics.totalUsers.toLocaleString(), 
              'people-outline', 
              undefined, 
              () => onChangeTab && onChangeTab('users')
            )}
            {renderMetricCard(
              'Active Users', 
              analytics.activeUsers.daily.toLocaleString(), 
              'pulse-outline'
            )}
            {renderMetricCard(
              'Total Posts', 
              analytics.totalPosts.toLocaleString(), 
              'images-outline'
            )}
            {renderMetricCard(
              'Flagged Posts', 
              analytics.newPosts.daily.toLocaleString(), 
              'flag-outline', 
              undefined, 
              () => onChangeTab && onChangeTab('reports')
            )}
          </>
        )}
      </View>

      {/* Engagement metrics */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Engagement</Text>
      </View>
      <View style={styles.metricsGrid}>
        {analytics && (
          <>
            {renderMetricCard('Likes', analytics.engagement.likes.toLocaleString(), 'heart-outline')}
            {renderMetricCard('Comments', analytics.engagement.comments.toLocaleString(), 'chatbubble-outline')}
            {renderMetricCard('Shares', analytics.engagement.shares.toLocaleString(), 'share-social-outline')}
          </>
        )}
      </View>

      {/* Key performance indicators */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Key Metrics</Text>
      </View>
      <View style={styles.metricsGrid}>
        {analytics && analytics.metrics.map((metric, index) => (
          <View key={index} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{metric.label}</Text>
            <Text style={[styles.cardValue, { color: colors.text }]}>{metric.value}</Text>
            
            <View style={styles.trendContainer}>
              <Ionicons 
                name={metric.percentChange >= 0 ? 'arrow-up-outline' : 'arrow-down-outline'} 
                size={16} 
                color={metric.percentChange >= 0 ? colors.success : colors.danger} 
              />
              <Text 
                style={[
                  styles.trendText, 
                  { color: metric.percentChange >= 0 ? colors.success : colors.danger }
                ]}
              >
                {Math.abs(metric.percentChange).toFixed(1)}%
              </Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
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
  },
  retryText: {
    marginTop: 20,
    fontSize: 16,
    textDecorationLine: 'underline',
  },
  noteContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
  },
  noteText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
  },
  sectionHeader: {
    marginBottom: 12,
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    width: '48%',
    borderRadius: 8,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  cardValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  trendText: {
    fontSize: 14,
    marginLeft: 4,
  },
});

export default AnalyticsTab;

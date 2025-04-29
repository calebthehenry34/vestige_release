import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import {
  VictoryLine,
  VictoryChart,
  VictoryTheme,
  VictoryAxis,
  VictoryBar,
  VictoryPie,
} from 'victory-native';
import { useTheme } from '../../context/ThemeContext';
import settingsService from '../../services/settingsService';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { showMessage } from 'react-native-flash-message';

interface AnalyticsData {
  followers: {
    total: number;
    growth: number;
    history: Array<{ date: string; count: number }>;
  };
  posts: {
    total: number;
    engagement: number;
    distribution: Array<{ type: string; count: number }>;
  };
  engagement: {
    likes: number;
    comments: number;
    shares: number;
    history: Array<{ date: string; likes: number; comments: number }>;
  };
}

const AnalyticsScreen = () => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState<'week' | 'month' | 'year'>('week');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);

  const screenWidth = Dimensions.get('window').width;
  const chartWidth = screenWidth - 32; // Accounting for padding

  useEffect(() => {
    loadAnalytics();
  }, [timeframe]);

  const loadAnalytics = async () => {
    try {
      const data = await settingsService.getAnalytics(timeframe);
      setAnalytics(data);
    } catch (error) {
      showMessage({
        message: 'Error loading analytics',
        type: 'danger',
      });
    } finally {
      setLoading(false);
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
    timeframeContainer: {
      flexDirection: 'row',
      marginTop: 12,
    },
    timeframeButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      marginRight: 8,
    },
    timeframeButtonActive: {
      backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
    },
    timeframeText: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
    },
    timeframeTextActive: {
      color: isDark ? '#F4F4F5' : '#262626',
      fontFamily: 'Roobert-Medium',
    },
    content: {
      padding: 16,
    },
    card: {
      backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
      borderRadius: 8,
      padding: 16,
      marginBottom: 16,
    },
    cardTitle: {
      fontSize: 16,
      fontFamily: 'Roobert-Medium',
      color: isDark ? '#F4F4F5' : '#262626',
      marginBottom: 8,
    },
    statsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 16,
    },
    statItem: {
      alignItems: 'center',
    },
    statValue: {
      fontSize: 20,
      fontFamily: 'Roobert-Medium',
      color: '#2196F3',
    },
    statLabel: {
      fontSize: 12,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
      marginTop: 4,
    },
    chartContainer: {
      marginTop: 16,
      alignItems: 'center',
    },
  });

  const TimeframeButton = ({
    value,
    label,
  }: {
    value: typeof timeframe;
    label: string;
  }) => (
    <TouchableOpacity
      style={[
        styles.timeframeButton,
        timeframe === value && styles.timeframeButtonActive,
      ]}
      onPress={() => setTimeframe(value)}
    >
      <Text
        style={[
          styles.timeframeText,
          timeframe === value && styles.timeframeTextActive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Analytics</Text>
        <View style={styles.timeframeContainer}>
          <TimeframeButton value="week" label="Week" />
          <TimeframeButton value="month" label="Month" />
          <TimeframeButton value="year" label="Year" />
        </View>
      </View>

      <View style={styles.content}>
        {analytics && (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Followers</Text>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>
                    {analytics.followers.total}
                  </Text>
                  <Text style={styles.statLabel}>Total</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>
                    {analytics.followers.growth > 0 ? '+' : ''}
                    {analytics.followers.growth}%
                  </Text>
                  <Text style={styles.statLabel}>Growth</Text>
                </View>
              </View>
              <View style={styles.chartContainer}>
                <VictoryChart
                  width={chartWidth}
                  height={200}
                  theme={VictoryTheme.material}
                  padding={{ top: 20, bottom: 40, left: 40, right: 20 }}
                >
                  <VictoryLine
                    data={analytics.followers.history}
                    x="date"
                    y="count"
                    style={{
                      data: { stroke: '#2196F3' },
                    }}
                  />
                  <VictoryAxis
                    style={{
                      axis: { stroke: isDark ? '#404040' : '#E5E5E5' },
                      tickLabels: {
                        fill: isDark ? '#A3A3A3' : '#525252',
                        fontSize: 10,
                      },
                    }}
                  />
                  <VictoryAxis
                    dependentAxis
                    style={{
                      axis: { stroke: isDark ? '#404040' : '#E5E5E5' },
                      tickLabels: {
                        fill: isDark ? '#A3A3A3' : '#525252',
                        fontSize: 10,
                      },
                    }}
                  />
                </VictoryChart>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Post Performance</Text>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{analytics.posts.total}</Text>
                  <Text style={styles.statLabel}>Total Posts</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>
                    {analytics.posts.engagement}%
                  </Text>
                  <Text style={styles.statLabel}>Engagement Rate</Text>
                </View>
              </View>
              <View style={styles.chartContainer}>
                <VictoryPie
                  data={analytics.posts.distribution}
                  x="type"
                  y="count"
                  width={chartWidth}
                  height={200}
                  colorScale={['#2196F3', '#22C55E', '#F59E0B']}
                  style={{
                    labels: {
                      fill: isDark ? '#F4F4F5' : '#262626',
                      fontSize: 12,
                    },
                  }}
                />
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Engagement</Text>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>
                    {analytics.engagement.likes}
                  </Text>
                  <Text style={styles.statLabel}>Likes</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>
                    {analytics.engagement.comments}
                  </Text>
                  <Text style={styles.statLabel}>Comments</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>
                    {analytics.engagement.shares}
                  </Text>
                  <Text style={styles.statLabel}>Shares</Text>
                </View>
              </View>
              <View style={styles.chartContainer}>
                <VictoryChart
                  width={chartWidth}
                  height={200}
                  theme={VictoryTheme.material}
                  domainPadding={{ x: 20 }}
                >
                  <VictoryBar
                    data={analytics.engagement.history}
                    x="date"
                    y="likes"
                    style={{
                      data: { fill: '#2196F3' },
                    }}
                  />
                  <VictoryBar
                    data={analytics.engagement.history}
                    x="date"
                    y="comments"
                    style={{
                      data: { fill: '#22C55E' },
                    }}
                  />
                  <VictoryAxis
                    style={{
                      axis: { stroke: isDark ? '#404040' : '#E5E5E5' },
                      tickLabels: {
                        fill: isDark ? '#A3A3A3' : '#525252',
                        fontSize: 10,
                      },
                    }}
                  />
                  <VictoryAxis
                    dependentAxis
                    style={{
                      axis: { stroke: isDark ? '#404040' : '#E5E5E5' },
                      tickLabels: {
                        fill: isDark ? '#A3A3A3' : '#525252',
                        fontSize: 10,
                      },
                    }}
                  />
                </VictoryChart>
              </View>
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
};

export default AnalyticsScreen;

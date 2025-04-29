import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Card } from 'react-native-paper';
import { AdminTabParamList } from '../../../types/adminNavigation';
import { useTheme } from '../../../context/ThemeContext';

type Props = {
  analytics: AdminTabParamList['Overview']['analytics'];
};

const AdminOverview = ({ analytics }: Props) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const { width } = useWindowDimensions();
  const cardWidth = (width - 48) / 2;

  if (!analytics) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: isDark ? '#121212' : '#f5f5f5' },
        ]}
      >
        <Text style={{ color: isDark ? '#fff' : '#000' }}>
          No analytics data available
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[
        styles.container,
        { backgroundColor: isDark ? '#121212' : '#f5f5f5' },
      ]}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.statsContainer}>
        <Card
          style={[
            styles.statsCard,
            { backgroundColor: isDark ? '#1E1E1E' : '#fff', width: cardWidth },
          ]}
          mode="elevated"
        >
          <Card.Content>
            <Text
              style={[styles.cardTitle, { color: isDark ? '#fff' : '#666' }]}
            >
              Total Users
            </Text>
            <Text
              style={[styles.cardValue, { color: isDark ? '#fff' : '#000' }]}
            >
              {analytics.totalUsers}
            </Text>
          </Card.Content>
        </Card>

        <Card
          style={[
            styles.statsCard,
            { backgroundColor: isDark ? '#1E1E1E' : '#fff', width: cardWidth },
          ]}
          mode="elevated"
        >
          <Card.Content>
            <Text
              style={[styles.cardTitle, { color: isDark ? '#fff' : '#666' }]}
            >
              Total Posts
            </Text>
            <Text
              style={[styles.cardValue, { color: isDark ? '#fff' : '#000' }]}
            >
              {analytics.totalPosts}
            </Text>
          </Card.Content>
        </Card>

        <Card
          style={[
            styles.statsCard,
            { backgroundColor: isDark ? '#1E1E1E' : '#fff', width: cardWidth },
          ]}
          mode="elevated"
        >
          <Card.Content>
            <Text
              style={[styles.cardTitle, { color: isDark ? '#fff' : '#666' }]}
            >
              New Users Today
            </Text>
            <Text
              style={[styles.cardValue, { color: isDark ? '#fff' : '#000' }]}
            >
              {analytics.newUsersToday}
            </Text>
          </Card.Content>
        </Card>
      </View>

      <Card
        style={[
          styles.locationCard,
          { backgroundColor: isDark ? '#1E1E1E' : '#fff' },
        ]}
        mode="elevated"
      >
        <Card.Title
          title="Users by Location"
          titleStyle={{
            color: isDark ? '#fff' : '#000',
            fontSize: 18,
            fontWeight: '600',
          }}
        />
        <Card.Content>
          {analytics.usersByLocation.map((location) => (
            <View
              key={location._id}
              style={[
                styles.locationItem,
                { borderBottomColor: isDark ? '#333' : '#eee' },
              ]}
            >
              <Text
                style={[
                  styles.locationName,
                  { color: isDark ? '#fff' : '#333' },
                ]}
              >
                {location._id || 'Unknown'}
              </Text>
              <Text
                style={[
                  styles.locationCount,
                  { color: isDark ? '#A1A1AA' : '#666' },
                ]}
              >
                {location.count}
              </Text>
            </View>
          ))}
        </Card.Content>
      </Card>

      {analytics.userGrowthData && (
        <Card
          style={[
            styles.growthCard,
            { backgroundColor: isDark ? '#1E1E1E' : '#fff' },
          ]}
          mode="elevated"
        >
          <Card.Title
            title="User Growth"
            titleStyle={{
              color: isDark ? '#fff' : '#000',
              fontSize: 18,
              fontWeight: '600',
            }}
          />
          <Card.Content>
            {analytics.userGrowthData.map((data) => (
              <View key={data.date} style={styles.growthItem}>
                <Text
                  style={[
                    styles.growthDate,
                    { color: isDark ? '#A1A1AA' : '#666' },
                  ]}
                >
                  {data.date}
                </Text>
                <Text style={styles.growthCount}>+{data.count}</Text>
              </View>
            ))}
          </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    justifyContent: 'space-between',
  },
  statsCard: {
    marginBottom: 16,
    elevation: 4,
    borderRadius: 12,
  },
  locationCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 4,
    borderRadius: 12,
  },
  growthCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 4,
    borderRadius: 12,
  },
  cardTitle: {
    fontSize: 14,
    marginBottom: 8,
    fontWeight: '500',
  },
  cardValue: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  locationItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  locationName: {
    fontSize: 16,
    fontWeight: '500',
  },
  locationCount: {
    fontSize: 16,
    fontWeight: '600',
  },
  growthItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  growthDate: {
    fontSize: 15,
    fontWeight: '500',
  },
  growthCount: {
    fontSize: 15,
    color: '#4CAF50',
    fontWeight: '600',
  },
});

export default AdminOverview;

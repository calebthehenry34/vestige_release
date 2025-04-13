import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import SkeletonLoader from '../Common/SkeletonLoader';

const { width } = Dimensions.get('window');

/**
 * Skeleton loader component for activity items
 */
const ActivitySkeletonLoader: React.FC = () => {
  return (
    <View style={styles.container}>
      {/* Avatar */}
      <SkeletonLoader style={styles.avatar} width={40} height={40} borderRadius={20} />
      
      <View style={styles.content}>
        {/* Username and text */}
        <SkeletonLoader style={styles.username} width={150} height={16} />
        <SkeletonLoader style={styles.text} width={width - 100} height={16} />
        
        {/* Time */}
        <SkeletonLoader style={styles.time} width={80} height={12} />
      </View>
    </View>
  );
};

// Generate multiple activity skeleton items
export const ActivitySkeletonList: React.FC = () => {
  return (
    <View style={styles.listContainer}>
      {[...Array(8)].map((_, index) => (
        <ActivitySkeletonLoader key={index} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  avatar: {
    marginRight: 12,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  username: {
    marginBottom: 6,
  },
  text: {
    marginBottom: 6,
  },
  time: {
    marginTop: 4,
  },
  listContainer: {
    flex: 1,
  }
});

export default ActivitySkeletonLoader;

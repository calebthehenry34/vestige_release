import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import SkeletonLoader from '../Common/SkeletonLoader';

const { width } = Dimensions.get('window');

/**
 * Skeleton loader component for a single feed post
 */
const FeedSkeletonLoader: React.FC = () => {
  return (
    <View style={styles.container}>
      {/* Header with avatar and username */}
      <View style={styles.header}>
        <SkeletonLoader style={styles.avatar} width={40} height={40} borderRadius={20} />
        <View style={styles.userInfo}>
          <SkeletonLoader style={styles.username} width={120} height={16} />
          <SkeletonLoader style={styles.time} width={80} height={12} />
        </View>
      </View>

      {/* Post content */}
      <View style={styles.content}>
        {/* Post image/media placeholder */}
        <SkeletonLoader style={styles.media} width={width - 32} height={300} />
        
        {/* Post text */}
        <SkeletonLoader style={styles.text} width={width - 32} height={16} />
        <SkeletonLoader style={styles.text} width={width - 80} height={16} />
        
        {/* Engagement stats */}
        <View style={styles.engagement}>
          <SkeletonLoader style={styles.stat} width={60} height={16} />
          <SkeletonLoader style={styles.stat} width={60} height={16} />
          <SkeletonLoader style={styles.stat} width={60} height={16} />
        </View>
      </View>
    </View>
  );
};

// Generate multiple feed item skeletons
export const FeedSkeletonList: React.FC = () => {
  return (
    <View style={styles.listContainer}>
      {[...Array(3)].map((_, index) => (
        <FeedSkeletonLoader key={index} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
  },
  avatar: {
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  username: {
    marginBottom: 4,
  },
  time: {},
  content: {
    padding: 0,
  },
  media: {
    marginBottom: 12,
  },
  text: {
    marginHorizontal: 16,
    marginBottom: 8,
  },
  engagement: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    paddingTop: 8,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  stat: {},
  listContainer: {
    flex: 1,
    padding: 16,
  }
});

export default FeedSkeletonLoader;

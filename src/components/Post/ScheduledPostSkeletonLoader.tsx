import React from 'react';
import { View, StyleSheet } from 'react-native';
import SkeletonLoader from '../Common/SkeletonLoader';
import { useTheme } from '../../context/ThemeContext';

/**
 * Skeleton loader component for a single scheduled post item
 */
const ScheduledPostSkeletonItem: React.FC = () => {
  const { isDarkMode } = useTheme();
  
  return (
    <View style={[
      styles.postItem, 
      { backgroundColor: isDarkMode ? '#1a1a1a' : '#f5f5f5' }
    ]}>
      {/* Thumbnail */}
      <SkeletonLoader style={styles.thumbnail} width={60} height={60} borderRadius={8} />
      
      <View style={styles.postDetails}>
        {/* Caption */}
        <SkeletonLoader style={styles.caption} width={200} height={16} />
        <SkeletonLoader style={styles.caption} width={150} height={16} />
        
        {/* Scheduled time */}
        <SkeletonLoader style={styles.time} width={180} height={14} />
      </View>
      
      {/* Edit button */}
      <SkeletonLoader style={styles.button} width={30} height={30} borderRadius={15} />
    </View>
  );
};

/**
 * Skeleton loader component for a list of scheduled posts
 */
const ScheduledPostSkeletonLoader: React.FC<{ count?: number }> = ({ count = 5 }) => {
  const { isDarkMode } = useTheme();
  
  return (
    <View style={styles.container}>
      {[...Array(count)].map((_, index) => (
        <ScheduledPostSkeletonItem key={index} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  postItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    // backgroundColor is set dynamically based on theme
    borderRadius: 12,
    marginBottom: 12,
  },
  thumbnail: {
    marginRight: 12,
  },
  postDetails: {
    flex: 1,
  },
  caption: {
    marginBottom: 4,
  },
  time: {
    marginTop: 6,
  },
  button: {
    marginLeft: 8,
  }
});

export default ScheduledPostSkeletonLoader;

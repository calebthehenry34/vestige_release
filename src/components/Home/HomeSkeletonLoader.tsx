import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import SkeletonLoader from '../Common/SkeletonLoader';
import { useTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');

/**
 * Skeleton loader component for a single post item on the home screen
 */
const PostItemSkeletonLoader: React.FC = () => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const imageHeight = width;

  return (
    <View
      style={[
        styles.postContainer,
        { backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF' },
      ]}
    >
      {/* Header */}
      <View style={styles.postHeader}>
        <SkeletonLoader width={40} height={40} borderRadius={20} />
        <View style={styles.postHeaderContent}>
          <SkeletonLoader width={120} height={16} style={styles.postUsername} />
          <SkeletonLoader width={80} height={12} />
        </View>
      </View>

      {/* Image/Media */}
      <SkeletonLoader width="100%" height={width} borderRadius={0} />

      {/* Actions Bar */}
      <View style={styles.postActions}>
        <View style={styles.leftActions}>
          <SkeletonLoader
            width={24}
            height={24}
            borderRadius={12}
            style={styles.actionIcon}
          />
          <SkeletonLoader
            width={24}
            height={24}
            borderRadius={12}
            style={styles.actionIcon}
          />
          <SkeletonLoader
            width={24}
            height={24}
            borderRadius={12}
            style={styles.actionIcon}
          />
        </View>
        <SkeletonLoader width={24} height={24} borderRadius={12} />
      </View>

      {/* Caption */}
      <View style={styles.captionContainer}>
        <SkeletonLoader width="80%" height={16} style={styles.captionLine} />
        <SkeletonLoader width="50%" height={16} />
      </View>
    </View>
  );
};

/**
 * Skeleton loader for the home screen, showing a story bar and multiple posts
 */
const HomeSkeletonLoader: React.FC<{ postCount?: number }> = ({
  postCount = 3,
}) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';

  return (
    <View style={styles.container}>
      {/* Stories row */}
      <View style={styles.storiesContainer}>
        {/* "Your Story" item */}
        <View style={styles.storyItem}>
          <SkeletonLoader width={64} height={64} borderRadius={32} />
          <SkeletonLoader width={64} height={12} style={styles.storyUsername} />
        </View>

        {/* Other stories */}
        {[...Array(4)].map((_, index) => (
          <View key={index} style={styles.storyItem}>
            <SkeletonLoader width={64} height={64} borderRadius={32} />
            <SkeletonLoader
              width={64}
              height={12}
              style={styles.storyUsername}
            />
          </View>
        ))}
      </View>

      {/* Posts */}
      {[...Array(postCount)].map((_, index) => (
        <PostItemSkeletonLoader key={index} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  storiesContainer: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginTop: 80, // To account for the header height
  },
  storyItem: {
    alignItems: 'center',
    marginHorizontal: 8,
  },
  storyUsername: {
    marginTop: 4,
  },
  postContainer: {
    marginBottom: 16,
    borderRadius: 8,
    overflow: 'hidden',
  },
  postHeader: {
    flexDirection: 'row',
    padding: 12,
    alignItems: 'center',
  },
  postHeaderContent: {
    marginLeft: 12,
    flex: 1,
  },
  postUsername: {
    marginBottom: 4,
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
  },
  leftActions: {
    flexDirection: 'row',
  },
  actionIcon: {
    marginRight: 16,
  },
  captionContainer: {
    padding: 12,
    paddingTop: 0,
  },
  captionLine: {
    marginBottom: 8,
  },
});

export default HomeSkeletonLoader;

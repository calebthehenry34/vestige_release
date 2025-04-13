import React from 'react';
import { View, StyleSheet } from 'react-native';
import SkeletonLoader from '../Common/SkeletonLoader'; // Adjust path as needed
import { useTheme } from '../../context/ThemeContext';

// Dimensions should roughly match watchPosts items in VideoFeed
const CONTAINER_WIDTH = 280;
const THUMBNAIL_HEIGHT = 157;
const AVATAR_SIZE = 24;

const WatchVideoSkeleton: React.FC = () => {
  const { isDarkMode } = useTheme();

  return (
    <View style={styles.container}>
      <SkeletonLoader
        width="100%" // Use percentage of container
        height={THUMBNAIL_HEIGHT}
        borderRadius={8}
        style={styles.thumbnailSkeleton}
      />
      <View style={styles.videoInfoSkeleton}>
        <SkeletonLoader
          width={AVATAR_SIZE}
          height={AVATAR_SIZE}
          borderRadius={AVATAR_SIZE / 2}
        />
        <SkeletonLoader
          width={100} // Adjust width as needed
          height={14}
          borderRadius={4}
          style={styles.usernameSkeleton}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: CONTAINER_WIDTH,
    // Remove marginRight - spacing is handled by the parent container (videoItem or horizontalVideoContainer)
  },
  thumbnailSkeleton: {
    marginBottom: 8, // Match VideoFeed horizontalThumbnail margin
  },
  videoInfoSkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8, // Match VideoFeed videoInfo gap
    paddingHorizontal: 4, // Match VideoFeed videoInfo padding
  },
  usernameSkeleton: {
    // Additional styling if needed
  },
});

export default WatchVideoSkeleton;

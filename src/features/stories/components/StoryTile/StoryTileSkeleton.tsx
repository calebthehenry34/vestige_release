import React from 'react';
import { View, StyleSheet } from 'react-native';
import SkeletonLoader from '../../../../components/Common/SkeletonLoader';
import { useTheme } from '../../../../context/ThemeContext';

// Dimensions from StoryTile.tsx
const STORY_WIDTH = 100;
const STORY_HEIGHT = 160;

const StoryTileSkeleton: React.FC = () => {
  const { isDarkMode } = useTheme();

  return (
    <View style={styles.container}>
      {/* Main tile skeleton */}
      <SkeletonLoader
        width={STORY_WIDTH}
        height={STORY_HEIGHT}
        borderRadius={12} // Match StoryTile borderRadius
      />
      {/* Username skeleton positioned at the bottom */}
      <View style={styles.usernameContainer}>
        <SkeletonLoader
          width={STORY_WIDTH * 0.8} // Slightly smaller than tile width
          height={10}
          borderRadius={4}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: STORY_WIDTH,
    height: STORY_HEIGHT,
    marginRight: 8, // Match StoryTile marginRight
    position: 'relative', // Needed for absolute positioning of username
  },
  usernameContainer: {
    position: 'absolute',
    bottom: 8, // Match StoryTile username position
    left: 8,   // Match StoryTile username position
    right: 8,  // Match StoryTile username position
    // The SkeletonLoader inside will determine the actual width/height
  },
});

export default StoryTileSkeleton;

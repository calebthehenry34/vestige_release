import React from 'react';
import { View, StyleSheet } from 'react-native';
import SkeletonLoader from '../../../components/Common/SkeletonLoader';
import { useTheme } from '../../../context/ThemeContext';

// Removed hardcoded dimensions
// Use a ratio based on original design if needed, or pass avatar size too
const AVATAR_SIZE_RATIO = 20 / 150; // Example: Avatar size relative to width

interface SixTileSkeletonProps {
  width: number;
  height: number;
}

const SixTileSkeleton: React.FC<SixTileSkeletonProps> = ({ width, height }) => {
  const { isDarkMode } = useTheme();
  const avatarSize = Math.round(width * AVATAR_SIZE_RATIO); // Calculate avatar size based on width

  return (
    // Use passed width/height for the container
    <View style={[styles.container, { width, height }]}>
      {/* Main tile skeleton */}
      <SkeletonLoader
        width={width}
        height={height}
        borderRadius={12} // Match SixTile borderRadius
      />
      {/* Avatar skeleton positioned at the bottom-left */}
      {/* Adjust avatar positioning if needed based on new dynamic size */}
      <View style={styles.avatarContainer}>
        <SkeletonLoader
          width={avatarSize}
          height={avatarSize}
          borderRadius={avatarSize / 2}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    // Width and height are now set dynamically via props
    position: 'relative', // Needed for absolute positioning of avatar
    overflow: 'hidden', // Ensure skeleton parts don't overflow if calculations are slightly off
    borderRadius: 12, // Apply border radius to container too
  },
  avatarContainer: {
    position: 'absolute',
    bottom: 8, // Match SixTile avatar position
    left: 8,   // Match SixTile avatar position
  },
});

export default SixTileSkeleton;

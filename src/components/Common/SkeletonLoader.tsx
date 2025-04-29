import React, { useEffect, useRef } from 'react';
import {
  View,
  Animated,
  StyleSheet,
  ViewStyle,
  DimensionValue,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';

interface SkeletonProps {
  style?: ViewStyle;
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
}

/**
 * Enhanced SkeletonLoader component that shows a shimmer effect animation
 * while content is loading. This creates a more visually pleasing loading state
 * that mimics the content being loaded.
 */
const SkeletonLoader: React.FC<SkeletonProps> = ({
  style,
  width = '100%',
  height = 20,
  borderRadius = 4,
}) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';

  // Create animated values for the shimmer effect
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Create shimmer animation that moves from left to right
    Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 1200, // Slow enough to be visible but not distracting
        useNativeDriver: true,
      })
    ).start();
  }, [shimmerAnim]);

  // Colors for light and dark themes
  const baseColor = isDark ? '#1c1c1c' : '#E8E8E8';
  const highlightColor = isDark ? '#333333' : '#F5F5F5';

  // Calculate the translateX for the shimmer effect
  // This will make the animation move across the entire width of the component plus extra space
  const translateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-300, 300], // Wide enough range to cover all components
  });

  // Base style for the skeleton
  const baseStyle: ViewStyle = {
    width,
    height,
    borderRadius,
    backgroundColor: baseColor,
    overflow: 'hidden',
  };

  return (
    <View style={[styles.container, baseStyle, style]}>
      {/* Base skeleton */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: baseColor }]} />

      {/* Shimmer effect overlay */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.shimmer,
          {
            transform: [{ translateX }],
            backgroundColor: highlightColor,
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  shimmer: {
    width: 200, // Width of the shimmer gradient
    backgroundColor: 'white',
    opacity: 0.5,
    // Create a diagonal effect
    transform: [{ skewX: '-20deg' }],
  },
});

export default SkeletonLoader;

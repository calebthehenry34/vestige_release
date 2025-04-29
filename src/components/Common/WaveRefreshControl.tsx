import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { RefreshControl } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

interface WaveRefreshControlProps {
  refreshing: boolean;
  onRefresh: () => void;
  progressViewOffset?: number;
}

const WaveRefreshControl: React.FC<WaveRefreshControlProps> = ({
  refreshing,
  onRefresh,
  progressViewOffset = 0,
}) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const waveAnimation = useRef(new Animated.Value(0)).current;

  // Start the wave animation when refreshing starts
  useEffect(() => {
    if (refreshing) {
      // Reset to starting position
      waveAnimation.setValue(0);

      // Start the continuous animation
      Animated.loop(
        Animated.timing(waveAnimation, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      // Stop the animation
      waveAnimation.stopAnimation();
    }
  }, [refreshing, waveAnimation]);

  // Calculate the horizontal translation of the wave
  const translateX = waveAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [-100, 100], // Move from left to right
  });

  // Animated wave path for the SVG
  const AnimatedPath = Animated.createAnimatedComponent(Path);

  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      progressViewOffset={progressViewOffset}
      tintColor="transparent" // Hide the default spinner
      colors={['transparent']} // Hide the default spinner colors
      title="" // Hide the default text
      titleColor="transparent" // Hide the default text color
      progressBackgroundColor="transparent" // Hide the default background
      // Custom refresh component
      progressComponent={
        <View style={styles.container}>
          <View
            style={[
              styles.waveContainer,
              { backgroundColor: isDark ? '#1A1A1A' : '#F5F5F5' },
            ]}
          >
            <Svg height="40" width="100%" viewBox="0 0 100 20">
              <AnimatedPath
                d="M 0 10 Q 25 0, 50 10 T 100 10 V 20 H 0 Z"
                fill={isDark ? '#2196F3' : '#3498db'}
                style={{ transform: [{ translateX }] }}
              />
            </Svg>
          </View>
        </View>
      }
    />
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    height: 60,
    width: '100%',
  },
  waveContainer: {
    width: '100%',
    height: 40,
    overflow: 'hidden',
    borderRadius: 8,
  },
});

export default WaveRefreshControl;

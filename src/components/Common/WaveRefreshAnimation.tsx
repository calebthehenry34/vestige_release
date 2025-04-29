import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';

interface WaveRefreshAnimationProps {
  refreshing: boolean;
}

const WaveRefreshAnimation: React.FC<WaveRefreshAnimationProps> = ({
  refreshing,
}) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const waveAnimation = useRef(new Animated.Value(0)).current;
  const AnimatedSvg = Animated.createAnimatedComponent(Svg);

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
          useNativeDriver: false, // SVG animations need this to be false
        })
      ).start();
    } else {
      // Stop the animation
      waveAnimation.stopAnimation();
    }
  }, [refreshing, waveAnimation]);

  // Calculate the horizontal translation for the wave effect
  const translateX = waveAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: ['-50%', '0%'],
  });

  if (!refreshing) return null;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.waveContainer,
          { backgroundColor: isDark ? '#1A1A1A' : '#F5F5F5' },
        ]}
      >
        <AnimatedSvg
          height="40"
          width="200%"
          viewBox="0 0 200 40"
          style={{
            transform: [{ translateX }],
          }}
        >
          <Path
            d="M0,20 C30,5 70,35 100,20 C130,5 170,35 200,20 V40 H0 Z"
            fill={isDark ? '#2196F3' : '#3498db'}
          />
        </AnimatedSvg>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    height: 40,
    width: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  waveContainer: {
    width: '100%',
    height: 40,
    overflow: 'hidden',
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
});

export default WaveRefreshAnimation;

import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export const AnimatedGradient = () => {
  const { width, height } = useWindowDimensions();
  const gradientSize = Math.max(width, height) * 1.5;
  
  const rotateAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 20000,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  const spin = React.useMemo(() => {
    return rotateAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg']
    });
  }, [rotateAnim]);

  const containerStyle = React.useMemo(() => {
    return [
      styles.container,
      {
        width: gradientSize,
        height: gradientSize,
        transform: [
          { translateX: -gradientSize / 4 },
          { translateY: -gradientSize / 4 },
          { rotate: spin }
        ]
      }
    ];
  }, [gradientSize, spin]);

  const gradientStyle = React.useMemo(() => {
    return [
      styles.gradient,
      { width: gradientSize, height: gradientSize }
    ];
  }, [gradientSize]);

  return (
    <Animated.View style={containerStyle}>
      <LinearGradient
        colors={['#AE25E3', '#000000']}
        style={gradientStyle}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  gradient: {
    borderRadius: 1000, // Large value to ensure it's circular
  },
});

export default AnimatedGradient;

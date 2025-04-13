import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

interface CustomLoadingSpinnerProps {
  size?: 'small' | 'large';
  color?: string;
}

const CustomLoadingSpinner: React.FC<CustomLoadingSpinnerProps> = ({
  size = 'large',
  color
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const spinValue = useRef(new Animated.Value(0)).current;
  
  // Determine size based on prop
  const spinnerSize = size === 'small' ? 24 : 48;
  const spinnerColor = color || (isDark ? '#F4F4F5' : '#262626');
  
  // Set up rotation animation
  useEffect(() => {
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true
      })
    ).start();
  }, [spinValue]);
  
  // Map 0-1 to 0-360 degrees
  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  });

  const styles = StyleSheet.create({
    spinner: {
      width: spinnerSize,
      height: spinnerSize,
      borderRadius: spinnerSize / 2,
      borderWidth: spinnerSize / 10,
      borderColor: spinnerColor,
      borderTopColor: 'transparent',
      borderRightColor: spinnerColor,
      borderLeftColor: spinnerColor,
    }
  });

  return (
    <Animated.View
      style={[
        styles.spinner,
        { transform: [{ rotate: spin }] }
      ]}
    />
  );
};

export default CustomLoadingSpinner;

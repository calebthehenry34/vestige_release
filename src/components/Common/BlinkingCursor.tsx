import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, ViewStyle } from 'react-native';

interface BlinkingCursorProps {
  isFocused?: boolean;
  cursorColor?: string;
  cursorWidth?: number;
  cursorHeight?: number; // Optional: If not provided, will try to match text height
  style?: ViewStyle;
}

const BlinkingCursor: React.FC<BlinkingCursorProps> = ({
  isFocused = true,
  cursorColor = '#00FF00', // Classic green
  cursorWidth = 8,
  cursorHeight,
  style,
}) => {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isFocused) {
      const blinkAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 0, // Appear instantly
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 500, // Stay visible
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: 0, // Disappear instantly
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: 500, // Stay invisible
            useNativeDriver: true,
          }),
        ])
      );
      blinkAnimation.start();
      return () => blinkAnimation.stop();
    } else {
      opacity.setValue(0); // Ensure cursor is hidden when not focused
    }
  }, [isFocused, opacity]);

  const cursorStyle: ViewStyle = {
    backgroundColor: cursorColor,
    width: cursorWidth,
    height: cursorHeight ?? 18, // Default height or use provided
    opacity: opacity,
    marginLeft: 2, // Small gap after text
  };

  // Only render the cursor if the input is focused
  if (!isFocused) {
    return null;
  }

  return <Animated.View style={[styles.cursor, cursorStyle, style]} />;
};

const styles = StyleSheet.create({
  cursor: {
    // Base styles if needed, most are dynamic
  },
});

export default BlinkingCursor;

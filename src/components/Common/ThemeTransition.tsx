import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

interface ThemeTransitionProps {
  isVisible: boolean;
  onAnimationComplete: () => void;
  targetTheme?: 'light' | 'dark';
}

const ThemeTransition: React.FC<ThemeTransitionProps> = ({
  isVisible,
  onAnimationComplete,
  targetTheme,
}) => {
  // Force high-priority rendering
  React.useLayoutEffect(() => {
    if (isVisible) {
      // Trigger immediate layout calculation for smoother transition
      requestAnimationFrame(() => {
        // This empty callback forces the transition to be calculated as a high-priority task
      });
    }
  }, [isVisible]);
  const { themeMode } = useTheme();

  // Determine which icon to show based on the target theme
  const showDarkIcon = targetTheme === 'dark';
  const backgroundColor = showDarkIcon ? '#000000' : '#FFFFFF';
  const iconColor = showDarkIcon ? '#FFFFFF' : '#000000';
  const opacity = useRef(new Animated.Value(isVisible ? 1 : 0)).current;
  const iconSize = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    if (isVisible) {
      // Reset values when becoming visible
      opacity.setValue(1);
      iconSize.setValue(30);

      // Grow icon slightly
      Animated.spring(iconSize, {
        toValue: 50,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }).start();

      // Delay for 2 seconds before fading out
      setTimeout(() => {
        // Fade out
        Animated.timing(opacity, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }).start(() => {
          onAnimationComplete();
        });
      }, 2000); // Show for 2 seconds
    }
  }, [isVisible, opacity, iconSize, onAnimationComplete]);

  if (!isVisible) return null;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor,
          opacity,
        },
      ]}
    >
      <Animated.View
        style={{
          transform: [
            {
              scale: iconSize.interpolate({
                inputRange: [30, 50],
                outputRange: [1, 1.5],
              }),
            },
          ],
        }}
      >
        <Feather
          name={showDarkIcon ? 'moon' : 'sun'}
          size={60}
          color={iconColor}
        />
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default ThemeTransition;

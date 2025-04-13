import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { useTheme } from '../../../context/ThemeContext';

const TypingIndicator: React.FC = () => {
  const { isDarkMode } = useTheme();
  const styles = createStyles(isDarkMode);

  const dot1Anim = useRef(new Animated.Value(0)).current;
  const dot2Anim = useRef(new Animated.Value(0)).current;
  const dot3Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const createAnimation = (animValue: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.timing(animValue, {
            toValue: 1,
            duration: 300,
            delay: delay,
            useNativeDriver: true,
          }),
          Animated.timing(animValue, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ])
      );
    };

    const animation1 = createAnimation(dot1Anim, 0);
    const animation2 = createAnimation(dot2Anim, 150);
    const animation3 = createAnimation(dot3Anim, 300);

    animation1.start();
    animation2.start();
    animation3.start();

    return () => {
      animation1.stop();
      animation2.stop();
      animation3.stop();
    };
  }, [dot1Anim, dot2Anim, dot3Anim]);

  const translateY = (animValue: Animated.Value) => {
    return animValue.interpolate({
      inputRange: [0, 1],
      outputRange: [0, -5], // How high the dot jumps
    });
  };

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.dot, { transform: [{ translateY: translateY(dot1Anim) }] }]} />
      <Animated.View style={[styles.dot, { transform: [{ translateY: translateY(dot2Anim) }] }]} />
      <Animated.View style={[styles.dot, { transform: [{ translateY: translateY(dot3Anim) }] }]} />
    </View>
  );
};

const createStyles = (isDarkMode: boolean) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    alignSelf: 'flex-start', // Align to the left like incoming messages
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: isDarkMode ? '#888888' : '#AAAAAA',
    marginHorizontal: 3,
  },
});

export default TypingIndicator;

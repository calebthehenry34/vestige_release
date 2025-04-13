import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';

export const useSlideAnimation = (height: number) => {
  const slideAnim = useRef(new Animated.Value(height)).current;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      damping: 20,
      mass: 1,
      stiffness: 100,
    }).start();
  }, []);

  return slideAnim;
};

export default useSlideAnimation;

import { useRef, useMemo } from 'react';
import { Animated, PanResponder, Dimensions } from 'react-native';

const MOMENTUM_FRICTION = 6;
const MOMENTUM_DURATION = 300;

interface GestureConfig {
  minScale?: number;
  maxScale?: number;
  maxTranslation?: number;
  onScaleChange?: (scale: number) => void;
  onTranslateChange?: (translateY: number) => void;
}

export const useGestureHandler = ({
  minScale = 1,
  maxScale = 3,
  maxTranslation,
  onScaleChange,
  onTranslateChange,
}: GestureConfig = {}) => {
  // Animated values
  const scale = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const bounceBack = useRef(new Animated.Value(0)).current;

  // Gesture state refs
  const lastScale = useRef(1);
  const lastTranslateY = useRef(0);
  const initialTouchDistance = useRef(0);
  const velocityY = useRef(0);

  // Calculate distance between two touches
  const getTouchDistance = (touches: { pageX: number; pageY: number }[]) => {
    const dx = touches[1].pageX - touches[0].pageX;
    const dy = touches[1].pageY - touches[0].pageY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  // Apply momentum scrolling
  const applyMomentum = (velocity: number, currentTranslate: number) => {
    const maxDist = maxTranslation || 0;
    const targetTranslate = currentTranslate + (velocity * MOMENTUM_DURATION) / MOMENTUM_FRICTION;
    const clampedTranslate = Math.max(-maxDist, Math.min(maxDist, targetTranslate));

    Animated.decay(translateY, {
      velocity,
      useNativeDriver: true,
      deceleration: 0.997,
    }).start(({ finished }) => {
      if (finished) {
        // If we went beyond bounds, bounce back
        if (Math.abs(clampedTranslate) >= maxDist) {
          Animated.spring(translateY, {
            toValue: clampedTranslate > 0 ? maxDist : -maxDist,
            useNativeDriver: true,
            tension: 40,
            friction: 7,
          }).start();
        }
      }
    });
  };

  // Pan responder for gesture handling
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          if (e.nativeEvent.touches.length === 2) {
            initialTouchDistance.current = getTouchDistance(e.nativeEvent.touches);
          }
          let currentScale = 1;
          let currentTranslateY = 0;
          
          // Get current values
          scale.addListener(({ value }) => {
            currentScale = value;
          });
          translateY.addListener(({ value }) => {
            currentTranslateY = value;
          });

          lastScale.current = currentScale;
          lastTranslateY.current = currentTranslateY;
          scale.setOffset(lastScale.current);
          translateY.setOffset(lastTranslateY.current);
          scale.setValue(0);
          translateY.setValue(0);
          velocityY.current = 0;
        },
        onPanResponderMove: (e, gestureState) => {
          if (e.nativeEvent.touches.length === 2) {
            const currentDistance = getTouchDistance(e.nativeEvent.touches);
            const newScale = Math.min(
              maxScale,
              Math.max(
                minScale,
                (lastScale.current * currentDistance) / initialTouchDistance.current
              )
            );
            scale.setValue(newScale - lastScale.current);
            onScaleChange?.(newScale);
          } else {
            const maxDist = maxTranslation || 0;
            const newTranslateY = Math.max(
              -maxDist,
              Math.min(maxDist, gestureState.dy)
            );
            
            if (Math.abs(newTranslateY) > maxDist) {
              Animated.spring(bounceBack, {
                toValue: newTranslateY > 0 ? 1 : -1,
                useNativeDriver: true,
                tension: 40,
                friction: 7,
              }).start(() => {
                bounceBack.setValue(0);
              });
            }
            
            translateY.setValue(newTranslateY);
            velocityY.current = gestureState.vy;
            onTranslateChange?.(newTranslateY);
          }
        },
        onPanResponderRelease: () => {
          scale.flattenOffset();
          translateY.flattenOffset();
          initialTouchDistance.current = 0;

          // Apply momentum if we have velocity
          let currentTranslateY = 0;
          translateY.addListener(({ value }) => {
            currentTranslateY = value;
          });

          if (Math.abs(velocityY.current) > 0.1) {
            applyMomentum(velocityY.current, currentTranslateY);
          }
        },
      }),
    [scale, translateY, bounceBack, minScale, maxScale, maxTranslation, onScaleChange, onTranslateChange]
  );

  // Reset transformations
  const reset = () => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        tension: 40,
        friction: 7,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 40,
        friction: 7,
      }),
    ]).start();
  };

  return {
    scale,
    translateY,
    bounceBack,
    panResponder,
    reset,
  };
};

export default useGestureHandler;

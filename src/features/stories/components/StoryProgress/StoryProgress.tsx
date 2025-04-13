import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Animated, Dimensions, Easing } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const DOT_SIZE = 6;
const ACTIVE_DOT_HEIGHT = 40;
const DOT_SPACING = 8;

interface StoryProgressProps {
  totalStories: number;
  currentIndex: number;
  progress: number;
  verticalLayout?: boolean;
  onAnimationComplete?: () => void;
}

const StoryProgress: React.FC<StoryProgressProps> = ({
  totalStories,
  currentIndex,
  progress,
  verticalLayout = true,
  onAnimationComplete,
}) => {
  const dotScaleAnim = useRef(new Animated.Value(1)).current;
  const dotPositionAnim = useRef(new Animated.Value(0)).current;

  // Animation configurations
  const ANIMATION_CONFIG = {
    duration: 150,
    easing: Easing.linear,
    useNativeDriver: true
  };

  useEffect(() => {
    // Update the scale animation based on progress
    Animated.timing(dotScaleAnim, {
      toValue: 1 - (progress / 100),
      duration: 16, // Update smoothly but quickly
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();

    // When progress reaches 100%, trigger the animation complete callback
    if (progress >= 99 && onAnimationComplete) {
      onAnimationComplete();
    }
  }, [progress, onAnimationComplete]);

  useEffect(() => {
    // Reset scale animation when index changes
    dotScaleAnim.setValue(1);
    
    // Update position animation
    const newPosition = currentIndex * DOT_SPACING;
    Animated.timing(dotPositionAnim, {
      toValue: newPosition,
      ...ANIMATION_CONFIG,
    }).start();
  }, [currentIndex]);

  return (
    <View style={[
      styles.container,
      verticalLayout ? styles.verticalContainer : styles.horizontalContainer
    ]}>
      {/* Static dots */}
      {Array.from({ length: totalStories }).map((_, index) => {
        const isPast = index < currentIndex;
        const isFuture = index > currentIndex;
        
        return (
          <View 
            key={`dot-${index}`} 
            style={[
              verticalLayout ? styles.dot : styles.horizontalDot,
              isPast && styles.pastDot,
              isFuture && styles.futureDot
            ]} 
          />
        );
      })}
      
      {/* Animated active dot */}
      <Animated.View
        style={[
          verticalLayout ? styles.activeDot : styles.horizontalActiveDot,
          {
            height: verticalLayout ? ACTIVE_DOT_HEIGHT : DOT_SIZE,
            width: verticalLayout ? DOT_SIZE : ACTIVE_DOT_HEIGHT,
            transform: verticalLayout 
              ? [
                  { translateY: dotPositionAnim },
                  { scaleY: dotScaleAnim }
                ]
              : [
                  { translateX: dotPositionAnim },
                  { scaleX: dotScaleAnim }
                ],
            top: verticalLayout ? 0 : undefined,
            left: !verticalLayout ? 0 : undefined,
          }
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verticalContainer: {
    right: 16,
    height: '40%',
    top: '10%',
  },
  horizontalContainer: {
    top: 56, // Below the header
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    padding: 8,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: '#FFFFFF',
    marginVertical: DOT_SPACING / 2,
    opacity: 0.25,
  },
  horizontalDot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: '#FFFFFF',
    marginHorizontal: DOT_SPACING / 2,
    opacity: 0.25,
  },
  activeDot: {
    position: 'absolute',
    width: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: '#FFFFFF',
    right: 0,
    opacity: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 2,
    elevation: 4,
    transformOrigin: 'top',
  },
  horizontalActiveDot: {
    position: 'absolute',
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: '#FFFFFF',
    bottom: 0,
    opacity: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 2,
    elevation: 4,
    transformOrigin: 'left',
  },
  pastDot: {
    opacity: 0.2,
  },
  futureDot: {
    opacity: 0.3,
  },
});

export default StoryProgress;

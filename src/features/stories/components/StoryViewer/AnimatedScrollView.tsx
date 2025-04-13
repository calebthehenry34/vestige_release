import React, { forwardRef } from 'react';
import { ScrollView, ScrollViewProps, Animated, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';

interface AnimatedScrollViewProps extends Omit<ScrollViewProps, 'onScroll'> {
  onScroll?: ReturnType<typeof Animated.event>;
}

const AnimatedScrollViewComponent = Animated.createAnimatedComponent(ScrollView);

const AnimatedScrollView = forwardRef<ScrollView, AnimatedScrollViewProps>((props, ref) => {
  return (
    <AnimatedScrollViewComponent
      {...props}
      ref={ref as any}
    />
  );
});

AnimatedScrollView.displayName = 'AnimatedScrollView';

export default AnimatedScrollView;

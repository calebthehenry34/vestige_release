import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, Animated, Pressable } from 'react-native';
import { Icon, useTheme } from '@rneui/themed';
import { useUpload } from '../../context/UploadContext';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Stop,
  Path,
} from 'react-native-svg'; // Re-import SVG components
import AnimatedReanimated, { FadeIn, FadeOut } from 'react-native-reanimated'; // Keep reanimated for icons

const AnimatedViewReanimated = AnimatedReanimated.createAnimatedComponent(View); // For icon fade
const AnimatedCircle = Animated.createAnimatedComponent(Circle); // For SVG animation

const CIRCLE_RADIUS = 12; // Keep original SVG constants
const CIRCLE_LENGTH = 2 * Math.PI * CIRCLE_RADIUS;

const UploadProgress: React.FC = () => {
  const { uploadState } = useUpload();
  const { theme } = useTheme();
  const [showSuccessState, setShowSuccessState] = useState(false);

  const { isUploading, success, error, lastUploadTimestamp } = uploadState;

  // Animation for the SVG spinner
  const spinAnimation = useRef(new Animated.Value(0)).current;

  // Start/Stop spinning animation based on isUploading state
  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(spinAnimation, {
        toValue: 1,
        duration: 1200, // Adjust duration as needed
        useNativeDriver: true,
      })
    );

    if (isUploading) {
      animation.start();
    } else {
      animation.stop();
      spinAnimation.setValue(0); // Reset animation value when not uploading
    }

    return () => animation.stop(); // Cleanup on unmount or state change
  }, [isUploading, spinAnimation]);

  // Effect to manage the timed display of the success state (same as before)
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (success && lastUploadTimestamp > 0) {
      const timeSinceUpload = Date.now() - lastUploadTimestamp;
      if (timeSinceUpload < 4000) {
        setShowSuccessState(true);
        timer = setTimeout(() => {
          setShowSuccessState(false);
        }, 4000 - timeSinceUpload);
      } else {
        setShowSuccessState(false);
      }
    } else {
      setShowSuccessState(false);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [success, lastUploadTimestamp]);

  // Interpolate rotation for the SVG spinner
  const spin = spinAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const renderIndicator = () => {
    // Priority: Uploading > Success > Error > Idle
    if (isUploading) {
      return (
        // Use Animated.View for the rotation transform
        <Animated.View
          style={[styles.centered, { transform: [{ rotate: spin }] }]}
        >
          <Svg width={32} height={32}>
            <Defs>
              {/* Use theme-appropriate gradient or single color */}
              <LinearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={'#000000'} />
                <Stop offset="1" stopColor={theme.colors.primary} />
              </LinearGradient>
            </Defs>
            {/* Background circle */}
            <Circle
              cx={13}
              cy={13}
              r={CIRCLE_RADIUS}
              stroke={'#000000'} // Muted background stroke
              strokeWidth={2.5}
              fill="transparent"
            />
            {/* Animated progress part of the circle (partial arc) */}
            <AnimatedCircle
              cx={13}
              cy={13}
              r={CIRCLE_RADIUS}
              stroke="url(#grad)"
              strokeWidth={2.5}
              fill="#000"
              strokeDasharray={[CIRCLE_LENGTH * 0.6, CIRCLE_LENGTH * 0.4]} // Adjust arc length (e.g., 60%)
              strokeDashoffset={CIRCLE_LENGTH * 0.25} // Adjust starting point
              strokeLinecap="round"
              // No need for transform rotate here, handled by Animated.View
            />
          </Svg>
        </Animated.View>
      );
    }

    if (showSuccessState) {
      return (
        <AnimatedViewReanimated
          entering={FadeIn}
          exiting={FadeOut.duration(500)}
          key="success"
          style={styles.centered}
        >
          <Icon
            name="check-circle"
            type="material-community"
            color={theme.colors.success}
            size={24}
          />
        </AnimatedViewReanimated>
      );
    }

    if (error) {
      return (
        <AnimatedViewReanimated
          entering={FadeIn}
          exiting={FadeOut}
          key="error"
          style={styles.centered}
        >
          <Icon
            name="cloud-off-outline"
            type="material-community"
            color={theme.colors.error}
            size={24}
          />
        </AnimatedViewReanimated>
      );
    }

    // Default Idle/Disabled state
    return (
      <AnimatedViewReanimated
        entering={FadeIn}
        exiting={FadeOut}
        key="idle"
        style={styles.centered}
      >
        <Icon
          name="cloud-upload-outline"
          type="material-community"
          color={theme.colors.grey3}
          size={21}
        />
      </AnimatedViewReanimated>
    );
  };

  return (
    <Pressable
      style={styles.container}
      onPress={() =>
        console.log('Upload Indicator Pressed. State:', uploadState)
      }
    >
      {renderIndicator()}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    height: '100%',
  },
});

export default UploadProgress;

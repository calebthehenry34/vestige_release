import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { Icon, useTheme } from '@rneui/themed';
import { useUpload } from '../../context/UploadContext';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

const AnimatedView = Animated.createAnimatedComponent(View);

const UploadIndicator: React.FC = () => {
  const { uploadState } = useUpload();
  const { themeMode } = useTheme();
  const [showSuccess, setShowSuccess] = useState(false);

  const { isUploading, success, error, lastUploadTimestamp } = uploadState;

  useEffect(() => {
    if (success && lastUploadTimestamp > 0) {
      setShowSuccess(true);
      const timer = setTimeout(() => {
        setShowSuccess(false);
      }, 4000); // Match the context delay

      return () => clearTimeout(timer);
    } else {
      // Ensure success state is cleared if context resets prematurely or on error
      setShowSuccess(false);
    }
  }, [success, lastUploadTimestamp]);

  const renderIndicator = () => {
    if (isUploading) {
      return (
        <AnimatedView entering={FadeIn} exiting={FadeOut} key="uploading">
          <ActivityIndicator size="small" color={theme.colors.primary} />
        </AnimatedView>
      );
    }

    if (showSuccess) {
      return (
        <AnimatedView
          entering={FadeIn}
          exiting={FadeOut.duration(500)}
          key="success"
        >
          <Icon
            name="check-circle"
            type="material-community"
            color={theme.colors.success}
            size={24}
          />
        </AnimatedView>
      );
    }

    if (error) {
      return (
        <AnimatedView entering={FadeIn} exiting={FadeOut} key="error">
          <Icon
            name="cloud-off-outline"
            type="material-community"
            color={theme.colors.error}
            size={24}
          />
        </AnimatedView>
      );
    }

    // Idle/Disabled state
    return (
      <AnimatedView entering={FadeIn} exiting={FadeOut} key="idle">
        <Icon
          name="cloud-upload-outline"
          type="material-community"
          color={theme.colors.grey3} // Disabled appearance
          size={24}
        />
      </AnimatedView>
    );
  };

  // Add a Pressable wrapper if interaction is needed later (e.g., show upload details)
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
    width: 40, // Ensure consistent size
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8, // Add some spacing if needed in the header
  },
});

export default UploadIndicator;

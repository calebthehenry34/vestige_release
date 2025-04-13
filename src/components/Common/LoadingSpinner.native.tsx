import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { LoaderKit } from 'react-native-loader-kit';

interface LoadingSpinnerProps {
  size?: 'small' | 'large';
  color?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'large',
  color
}) => {
  const { isDarkMode } = useTheme();
  const isDark = isDarkMode;

  const spinnerColor = color || (isDark ? '#F4F4F5' : '#262626');
  const sizeValue = size === 'small' ? 30 : 50; // Convert size for LoaderKit

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: isDark ? '#121212' : '#FFFFFF',
    },
  });

  return (
    <View style={styles.container}>
      <LoaderKit
        style={{ width: sizeValue, height: sizeValue }}
        name="BallClipRotatePulse" // Or choose another loader type
        size={sizeValue}
        color={spinnerColor}
      />
    </View>
  );
};

export default LoadingSpinner;

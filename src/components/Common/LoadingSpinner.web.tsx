import React from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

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
      <ActivityIndicator
        size={size}
        color={spinnerColor}
      />
    </View>
  );
};

export default LoadingSpinner;

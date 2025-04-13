import React from 'react';
import { View, StyleSheet, ViewProps, Platform } from 'react-native';
import { BlurView } from 'expo-blur';

interface GlassCardProps extends ViewProps {
  intensity?: number;
  backgroundColor?: string;
}

export const GlassCard: React.FC<GlassCardProps> = ({ 
  children, 
  style, 
  intensity = 50,
  backgroundColor = 'rgba(0, 0, 0, 0.75)',
  ...props 
}) => {
  const containerStyle = React.useMemo(() => {
    return [
      styles.container,
      Platform.OS === 'ios' ? {} : styles.androidGlass,
      { backgroundColor: Platform.OS === 'android' ? backgroundColor : undefined },
      style
    ];
  }, [style, backgroundColor]);

  if (Platform.OS === 'ios') {
    return (
      <View style={[styles.wrapper, style]}>
        <BlurView
          intensity={intensity}
          tint="dark"
          style={containerStyle}
          {...props}
        >
          {children}
        </BlurView>
      </View>
    );
  }

  // Fallback for Android
  return (
    <View style={[styles.wrapper, style]}>
      <View
        style={containerStyle}
        {...props}
      >
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 30,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  container: {
    borderRadius: 30,
    overflow: 'hidden',
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
  },
  androidGlass: {
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
  },
});

export default GlassCard;

import React, { useEffect } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

const usePulseAnimation = () => {
  const pulseAnim = new Animated.Value(0.3);

  useEffect(() => {
    const pulse = Animated.sequence([
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(pulseAnim, {
        toValue: 0.3,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]);

    Animated.loop(pulse).start();

    return () => {
      pulseAnim.stopAnimation();
    };
  }, []);

  return pulseAnim;
};

interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  marginBottom?: number;
}

const SkeletonBlock: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 20,
  borderRadius = 8,
  marginBottom = 0,
}) => {
  const pulseAnim = usePulseAnimation();
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';

  return (
    <Animated.View
      style={{
        width: typeof width === 'number' ? width : width,
        height,
        borderRadius,
        marginBottom,
        backgroundColor: isDark ? '#262626' : '#E5E5E5',
        opacity: pulseAnim,
      }}
    />
  );
};

export const NotificationSkeleton: React.FC = () => {
  const styles = StyleSheet.create({
    container: {
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    leftContent: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    textContainer: {
      marginLeft: 16,
      flex: 1,
    },
    rightImage: {
      marginLeft: 16,
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.leftContent}>
        <SkeletonBlock width={48} height={48} borderRadius={12} />
        <View style={styles.textContainer}>
          <SkeletonBlock width={100} height={16} marginBottom={8} />
          <SkeletonBlock width={120} height={12} marginBottom={8} />
          <SkeletonBlock width={80} height={8} />
        </View>
      </View>
      <View style={styles.rightImage}>
        <SkeletonBlock width={48} height={48} borderRadius={12} />
      </View>
    </View>
  );
};

export const PostSkeleton: React.FC = () => {
  const windowWidth = Dimensions.get('window').width;
  const imageHeight = windowWidth;

  const styles = StyleSheet.create({
    container: {
      width: '100%',
      marginBottom: 12,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
    },
    headerContent: {
      marginLeft: 12,
      flex: 1,
    },
    content: {
      width: '100%',
    },
    footer: {
      padding: 16,
    },
    actions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 16,
    },
    actionGroup: {
      flexDirection: 'row',
      gap: 16,
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <SkeletonBlock width={32} height={32} borderRadius={8} />
        <View style={styles.headerContent}>
          <SkeletonBlock width={120} height={14} marginBottom={4} />
          <SkeletonBlock width={80} height={12} />
        </View>
      </View>
      <View style={styles.content}>
        <SkeletonBlock
          width={windowWidth}
          height={imageHeight}
          borderRadius={0}
        />
      </View>
      <View style={styles.footer}>
        <View style={styles.actions}>
          <View style={styles.actionGroup}>
            <SkeletonBlock width={24} height={24} borderRadius={12} />
            <SkeletonBlock width={24} height={24} borderRadius={12} />
            <SkeletonBlock width={24} height={24} borderRadius={12} />
          </View>
          <SkeletonBlock width={24} height={24} borderRadius={12} />
        </View>
        <SkeletonBlock width={200} height={16} marginBottom={8} />
        <SkeletonBlock width={160} height={16} />
      </View>
    </View>
  );
};

export const UserSuggestionSkeleton: React.FC = () => {
  const styles = StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
    },
    content: {
      marginLeft: 12,
      flex: 1,
    },
  });

  return (
    <View style={styles.container}>
      <SkeletonBlock width={40} height={40} borderRadius={20} />
      <View style={styles.content}>
        <SkeletonBlock width={100} height={16} marginBottom={4} />
        <SkeletonBlock width={120} height={12} />
      </View>
      <SkeletonBlock width={80} height={32} borderRadius={8} />
    </View>
  );
};

export default {
  NotificationSkeleton,
  PostSkeleton,
  UserSuggestionSkeleton,
};

import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

interface WebContentContainerProps {
  children: React.ReactNode;
}

/**
 * Container component for web that enforces a mobile-like width constraint
 * and centers content on larger screens.
 */
const WebContentContainer: React.FC<WebContentContainerProps> = ({ children }) => {
  const { isDarkMode } = useTheme();
  
  // Only apply special styling on web
  if (Platform.OS !== 'web') {
    return <>{children}</>;
  }
  
  if (Platform.OS === 'web') {
    // Apply web-specific styles directly as inline styles
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: '100vh',
          backgroundColor: isDarkMode ? '#000000' : '#f0f0f0',
          overflow: 'hidden', // Prevent content from extending past viewport
          padding: 0,
          margin: 0,
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 480,
            height: '100%',
            maxHeight: '100vh',
            backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
            boxShadow: '0px 2px 12px rgba(0, 0, 0, 0.15)',
            overflow: 'auto', // Allow scrolling within the container
            position: 'relative',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {children}
        </div>
      </div>
    );
  }
  
  // This return is actually unreachable, but TypeScript requires it
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {children}
      </View>
    </View>
  );
};

// We still need these styles for non-web platforms
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
    height: '100%',
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    height: '100%',
  },
});

export default WebContentContainer;

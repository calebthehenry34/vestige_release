import React, { useState, useCallback } from 'react';
import { WebView, WebViewMessageEvent } from 'react-native-webview'; // Changed import
import { StyleSheet, View, StyleProp, ViewStyle, Text, ActivityIndicator, Platform } from 'react-native'; // Added Platform
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface YouTubePlayerProps {
  videoId: string;
  style?: StyleProp<ViewStyle>;
}

const CustomYouTubePlayer: React.FC<YouTubePlayerProps> = ({ videoId, style }) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Construct the YouTube embed URL
  // modestbranding=1 hides YouTube logo (mostly)
  // playsinline=1 allows inline playback on iOS
  // rel=0 prevents related videos from showing at the end
  const youtubeEmbedUrl = `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1`;

  const handleError = useCallback((syntheticEvent: any) => { // onError gives a syntheticEvent
    const { nativeEvent } = syntheticEvent;
    console.warn('[YouTubePlayer] WebView error: ', nativeEvent);
    setHasError(true);
    setIsLoading(false);
  }, []);

  const handleLoadEnd = useCallback(() => {
    // onLoadEnd fires on success or failure, but we set error state in onError
    // So if we reach here without an error, loading is complete.
    // We might still show loading briefly even on error, which is acceptable.
    setIsLoading(false);
  }, []);


  if (!videoId) {
    return null;
  }

  // Render error state
  if (hasError) {
    return (
      <View style={[styles.container, style, styles.errorContainer]}>
        <MaterialCommunityIcons
          name="alert-circle-outline"
          size={24}
          color="#ffffff"
        />
        <Text style={styles.errorText}>
          Unable to load video
        </Text>
      </View>
    );
  }

  // Render WebView player
  return (
    <View style={[styles.container, style]}>
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="small" color="#ffffff" />
        </View>
      )}
      <WebView
        style={styles.webView} // Use a style for the WebView itself
        javaScriptEnabled={true}
        domStorageEnabled={true}
        allowsInlineMediaPlayback={true} // Important for iOS inline playback
        source={{ uri: youtubeEmbedUrl }}
        onError={handleError}
        onLoadEnd={handleLoadEnd}
        // Allow fullscreen on native only, web handles it via browser
        allowsFullscreenVideo={Platform.OS !== 'web'}
        // Add originWhitelist to allow YouTube communication
        originWhitelist={['https://*.youtube.com']}
        // Set background color to prevent white flash on load
        containerStyle={{ backgroundColor: '#000' }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#000', // Keep background for container
    aspectRatio: 16 / 9, // Maintain aspect ratio
    // minHeight removed, rely on aspectRatio
  },
  webView: {
    flex: 1, // Ensure WebView fills the container
    backgroundColor: '#000', // Match container background
  },
  loadingOverlay: { // Renamed from loadingContainer for clarity
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)', // Slightly darker overlay
    zIndex: 1,
    borderRadius: 8, // Match container
  },
  errorContainer: { // Added specific style for error state
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: { // Added specific style for error text
     color: '#ffffff',
     marginTop: 8,
     fontFamily: 'Roobert-Regular'
  }
});

export default CustomYouTubePlayer;

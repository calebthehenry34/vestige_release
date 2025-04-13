import React, { useState, useCallback } from 'react';
import { StyleSheet, View, StyleProp, ViewStyle, Text, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';

interface VimeoPlayerProps {
  videoId: string;
  style?: StyleProp<ViewStyle>;
}

const VimeoPlayer: React.FC<VimeoPlayerProps> = ({ videoId, style }) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const handleError = useCallback(() => {
    console.log('[VimeoPlayer] Error loading video:', videoId);
    setHasError(true);
    setIsLoading(false);
  }, [videoId]);

  if (!videoId) {
    return null;
  }

  if (hasError) {
    return (
      <View style={[styles.container, style, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }]}>
        <MaterialCommunityIcons 
          name="alert-circle-outline" 
          size={24} 
          color="#ffffff" 
        />
        <Text style={{ color: '#ffffff', marginTop: 8, fontFamily: 'Roobert-Regular' }}>
          Unable to load video
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#ffffff" />
        </View>
      )}
      <WebView
        style={styles.player}
        source={{
          uri: `https://player.vimeo.com/video/${videoId}?title=0&byline=0&portrait=0`,
        }}
        onError={handleError}
        onLoadEnd={() => setIsLoading(false)}
        allowsFullscreenVideo={true}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#000',
    minHeight: 250,
  },
  player: {
    borderRadius: 8,
    backgroundColor: '#000',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 1,
  },
});

export default VimeoPlayer;

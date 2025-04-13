import React, { useState, useCallback } from 'react';
import { StyleSheet, View, StyleProp, ViewStyle, Text, ActivityIndicator, TouchableOpacity, Linking } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';

interface InstagramPlayerProps {
  postId: string;
  style?: StyleProp<ViewStyle>;
}

const InstagramPlayer: React.FC<InstagramPlayerProps> = ({ postId, style }) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const handleError = useCallback(() => {
    console.log('[InstagramPlayer] Error loading post:', postId);
    setHasError(true);
    setIsLoading(false);
  }, [postId]);

  if (!postId) {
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
          Unable to load post
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style, styles.errorContainer]}>
      <MaterialCommunityIcons 
        name="alert-circle-outline" 
        size={48} 
        color="#FF453A" 
      />
      <Text style={styles.errorText}>
        Instagram links are not currently supported
      </Text>
      <Text style={styles.errorSubtext}>
        Please share content directly on Vestige instead
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  errorContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    minHeight: 300,
    backgroundColor: '#1C1C1E',
  },
  errorText: {
    color: '#ffffff',
    fontFamily: 'Roobert-Medium',
    fontSize: 16,
    marginTop: 12,
    textAlign: 'center',
  },
  errorSubtext: {
    color: '#ffffff99',
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  container: {
    marginVertical: 8,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#000',
    minHeight: 450, // Instagram posts can vary in height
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

export default InstagramPlayer;

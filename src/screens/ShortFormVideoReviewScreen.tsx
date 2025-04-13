import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { RouteProp } from '@react-navigation/native';
import { MainStackNavigationProp, MainStackParamList } from '../types/navigation';
import { useUploadManager } from '../hooks/useUploadManager';
import VideoEditor from '../features/mediaEditor/components/VideoEditor/VideoEditor';

interface Props {
  route: RouteProp<MainStackParamList, 'ShortFormVideoReview'>;
  navigation: MainStackNavigationProp<'ShortFormVideoReview'>;
}

const ShortFormVideoReviewScreen: React.FC<Props> = ({ navigation, route }) => {
  const [uploading, setUploading] = useState(false);
  const { uploadStory } = useUploadManager();
  const { videoUri } = route.params || {};

  const handleSave = async (options: {
    uri: string;
    trimStart: number;
    trimEnd: number;
    text: Array<{
      content: string;
      position: { x: number; y: number };
      style?: {
        fontSize?: number;
        color?: string;
        fontFamily?: string;
      };
    }>;
    stickers: Array<{
      type: 'gif' | 'emoji';
      uri?: string;
      code?: string;
      position: { x: number; y: number };
      scale?: number;
    }>;
  }) => {
    try {
      setUploading(true);

      // Get file size and validate
      const response = await fetch(options.uri);
      const blob = await response.blob();
      const fileSize = blob.size;
      
      // Check file size (100MB limit)
      const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB in bytes
      if (fileSize > MAX_FILE_SIZE) {
        Alert.alert('Error', 'Video file is too large. Maximum size is 100MB.');
        return;
      }

      // Validate trim duration
      const trimDuration = options.trimEnd - options.trimStart;
      if (trimDuration > 60) {
        Alert.alert('Error', 'Video length cannot exceed 60 seconds.');
        return;
      }

      // Start the upload and wait for it to begin
      await Promise.race([
        uploadStory(options.uri, {
          trimStart: options.trimStart,
          trimEnd: options.trimEnd,
          text: options.text,
          stickers: options.stickers,
        }),
        // Wait for upload to start (give it 2 seconds)
        new Promise((_, reject) => setTimeout(() => reject(new Error('Upload timeout')), 2000))
      ]).catch(error => {
        if (error.message === 'Upload timeout') {
          // Upload started successfully, we can proceed
          return;
        }
        throw error;
      });

      // Navigate back to home immediately so upload can continue in background
      navigation.navigate('Home', { refresh: true });
    } catch (error) {
      console.error('Error uploading story:', error);
      let errorMessage = 'Failed to upload story. Please try again.';
      
      if (error instanceof Error) {
        if (error.message.includes('timeout')) {
          errorMessage = 'Upload timed out. Please check your connection and try again.';
        } else if (error.message.includes('Network')) {
          errorMessage = 'Network error. Please check your connection and try again.';
        }
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setUploading(false);
    }
  };

  if (!videoUri) {
    navigation.goBack();
    return null;
  }

  return (
    <View style={styles.container}>
      {!uploading && (
        <VideoEditor
          uri={videoUri}
          onSave={handleSave}
          onCancel={() => navigation.goBack()}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  uploadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default ShortFormVideoReviewScreen;

import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';

interface Props {}

const ShortFormVideoCreator: React.FC<Props> = () => {
  const params = useLocalSearchParams();

  const videoUri = params?.videoUri;
  const userId = params?.userId;
  // Check if this is for a story or short-form video
  const isStory = params?.isStory;

  const validateAndNavigate = async (uri: string) => {
    try {
      console.log('[ShortFormVideoCreator] Starting validation:', { uri });

      // Get file size using FileSystem
      const fileInfo = await FileSystem.getInfoAsync(uri);
      console.log('[ShortFormVideoCreator] File info:', fileInfo);

      if (!fileInfo.exists || !fileInfo.size) {
        throw new Error('Could not get file info');
      }
      const fileSize = fileInfo.size;

      // Check file size (100MB limit)
      const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB in bytes
      if (fileSize > MAX_FILE_SIZE) {
        Alert.alert('Error', 'Video file is too large. Maximum size is 100MB.');
        router.back();
        return;
      }

      // Check if the file is an image
      const isImage =
        uri.toLowerCase().endsWith('.jpg') ||
        uri.toLowerCase().endsWith('.jpeg') ||
        uri.toLowerCase().endsWith('.png');

      console.log('[ShortFormVideoCreator] Media type:', {
        isStory,
        isImage,
        fileSize,
        uri,
      });

      // Navigate to appropriate screen
      if (isStory) {
        router.push(
          `/story-creator?videoUri=${uri}&isImage=${isImage}&isStory=true&userId=${userId}`
        );

        // navigation.navigate('StoryCreator', {
        //   videoUri: uri,
        //   isImage,
        //   isStory: true,
        //   userId,
        // });
      } else {
        if (isImage) {
          Alert.alert('Error', 'Images can only be used for stories.');
          router.back();
          return;
        }
        router.push(`/short-form-video-review?videoUri=${uri}`);
        // navigation.navigate('ShortFormVideoReview', { videoUri: uri });
      }
    } catch (error) {
      console.error('Error validating video:', error);
      Alert.alert('Error', 'Failed to process video. Please try again.');
      router.back();
    } finally {
    }
  };

  React.useEffect(() => {
    if (videoUri) {
      validateAndNavigate(videoUri as string);
    } else {
      router.back();
    }
  }, [videoUri]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#FFFFFF" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default ShortFormVideoCreator;

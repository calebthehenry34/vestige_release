import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import { RouteProp } from '@react-navigation/native';
import { MainStackNavigationProp, MainStackParamList } from '../types/navigation';
import { postService } from '../services/postService';

interface Props {
  route: RouteProp<MainStackParamList, 'ShortFormVideoCreator'>;
  navigation: MainStackNavigationProp<'ShortFormVideoCreator'>;
}

const ShortFormVideoCreator: React.FC<Props> = ({ navigation, route }) => {
  const [uploading, setUploading] = useState(false);
  const { videoUri } = route.params || {};

  const validateAndNavigate = async (uri: string) => {
    try {
      console.log('[ShortFormVideoCreator] Starting validation:', { uri });
      setUploading(true);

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
        navigation.goBack();
        return;
      }

      // Check if this is for a story or short-form video
      const isStory = route.params?.isStory;
      
      // Check if the file is an image
      const isImage = uri.toLowerCase().endsWith('.jpg') || 
                     uri.toLowerCase().endsWith('.jpeg') || 
                     uri.toLowerCase().endsWith('.png');

      console.log('[ShortFormVideoCreator] Media type:', {
        isStory,
        isImage,
        fileSize,
        uri
      });

      // Navigate to appropriate screen
      if (isStory) {
        const { userId } = route.params;
        console.log('[ShortFormVideoCreator] Navigating to StoryCreator:', {
          uri,
          isImage,
          isStory,
          userId
        });
        navigation.navigate('StoryCreator', { 
          videoUri: uri,
          isImage,
          isStory: true,
          userId
        });
      } else {
        if (isImage) {
          Alert.alert('Error', 'Images can only be used for stories.');
          navigation.goBack();
          return;
        }
        navigation.navigate('ShortFormVideoReview', { videoUri: uri });
      }
    } catch (error) {
      console.error('Error validating video:', error);
      Alert.alert('Error', 'Failed to process video. Please try again.');
      navigation.goBack();
    } finally {
      setUploading(false);
    }
  };

  React.useEffect(() => {
    if (videoUri) {
      validateAndNavigate(videoUri);
    } else {
      navigation.goBack();
    }
  }, [videoUri, navigation]);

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
  }
});

export default ShortFormVideoCreator;

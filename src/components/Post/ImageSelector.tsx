import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, FlatList, Image, StyleSheet, Platform, Dimensions, ActivityIndicator, Alert } from 'react-native';
const { width: SCREEN_WIDTH } = Dimensions.get('window');
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as ImageManipulator from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { AspectRatio } from '../../types/post';

type ImageItem = {
  uri: string;
};

type ImageSelectResult = {
  uri: string;
  aspectRatio: AspectRatio;
};

const ImageSelector = ({ onImageSelect }: { onImageSelect: (result: ImageSelectResult) => void }) => {
  const [photos, setPhotos] = useState<string[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [endCursor, setEndCursor] = useState<string | undefined>(undefined);
  const [hasMore, setHasMore] = useState(true);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

  useEffect(() => {
    const requestPermissions = async () => {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Sorry, we need media library permissions to make this work!');
        return;
      }
      loadPhotos();
    };

    requestPermissions();
  }, []);

  const formatUri = (uri: string) => {
    // Ensure proper file:// protocol for Android
    if (Platform.OS === 'android' && !uri.startsWith('file://')) {
      return `file://${uri}`;
    }
    return uri;
  };

  const loadPhotos = useCallback(async (loadMore = false) => {
    try {
      setIsLoading(true);
      const { assets, endCursor: newEndCursor, hasNextPage } = await MediaLibrary.getAssetsAsync({
        first: loadMore ? 20 : 30,
        after: loadMore ? endCursor : undefined,
        mediaType: 'photo',
        sortBy: [MediaLibrary.SortBy.creationTime],
      });

      // Format URIs with proper protocol
      const newPhotos = assets.map(asset => formatUri(asset.uri));
      
      setPhotos(prev => loadMore ? [...prev, ...newPhotos] : newPhotos);
      setEndCursor(newEndCursor);
      setHasMore(hasNextPage);
    } catch (error) {
      console.error('Error loading photos:', error);
    } finally {
      setIsLoading(false);
    }
  }, [endCursor]);

  const detectAspectRatio = (width: number, height: number): AspectRatio => {
    const ratio = width / height;
    
    // For landscape images (width > height)
    if (ratio > 1) {
      // If close to 16:9
      if (Math.abs(ratio - 16/9) < 0.2) return '16:9';
      // Default wide images to 16:9
      if (ratio > 1.5) return '16:9';
    }
    
    // For portrait images (height > width)
    if (ratio < 1) {
      // If very tall (close to or taller than 9:16)
      if (ratio <= 0.6) return '9:16';
      // If close to 4:5
      if (Math.abs(ratio - 4/5) < 0.1) return '4:5';
    }
    
    // Default to 4:5 for anything else
    return '4:5';
  };

  const processImage = async (uri: string, width: number, height: number) => {
    // For 9:16 images, constrain to 7:12 ratio
    if (width / height <= 0.6) {
      const newHeight = Math.round((width * 12) / 7);
      const result = await ImageManipulator.manipulateAsync(
        uri,
        [
          {
            crop: {
              width,
              height: newHeight,
              originX: 0,
              originY: (height - newHeight) / 2 // Center crop
            }
          }
        ],
        {
          compress: 1,
          format: ImageManipulator.SaveFormat.JPEG
        }
      );
      return result.uri;
    }
    return uri;
  };

  const handleSelectImage = async (uri: string) => {
    try {
      // Check and process image dimensions before selecting
      type ImageDimensions = { width: number; height: number };
      
      const dimensions: ImageDimensions = await new Promise((resolve, reject) => {
        Image.getSize(uri, 
          (width, height) => resolve({ width, height }),
          (error) => {
            console.error('Error getting image dimensions:', error);
            reject(error);
          }
        );
      });
      
      const { width, height } = dimensions;
      
      let processedUri = uri;
      
      // First, handle 9:16 constraint if needed
      processedUri = await processImage(uri, width, height);
      
      // Then handle resizing if needed
      if (width > 4096 || height > 4096) {
        const scale = Math.min(4096 / width, 4096 / height);
        const newWidth = Math.round(width * scale);
        const newHeight = Math.round(height * scale);
        
        const result = await ImageManipulator.manipulateAsync(
          uri,
          [
            {
              resize: {
                width: newWidth,
                height: newHeight,
              },
            },
          ],
          {
            compress: 1, // No compression at this stage
            format: ImageManipulator.SaveFormat.JPEG,
          }
        );
        
        const finalUri = result.uri;
        const aspectRatio = detectAspectRatio(newWidth, newHeight);
        setSelectedImage(finalUri);
        onImageSelect({ uri: finalUri, aspectRatio });
      } else {
        const aspectRatio = detectAspectRatio(width, height);
        setSelectedImage(processedUri);
        onImageSelect({ uri: processedUri, aspectRatio });
      }
    } catch (error) {
      console.error('Error selecting image:', error);
      setFailedImages(prev => new Set(prev).add(uri));
      Alert.alert('Error', 'Failed to load image. Please try another one.');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Sorry, we need camera permissions to make this work!');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = formatUri(result.assets[0].uri);
        const { width, height } = result.assets[0];
        const aspectRatio = detectAspectRatio(width, height);
        handleSelectImage(uri);
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    }
  };

  const [selectedAspectRatio, setSelectedAspectRatio] = useState<AspectRatio>('4:5');

  const renderImage = ({ item }: { item: string }) => {
    const imageSource = failedImages.has(item) 
      ? require('../../../assets/default-avatar.png')
      : { uri: item };

    return (
      <TouchableOpacity
        style={[
          styles.imageContainer,
          selectedImage === item && styles.selectedImage
        ]}
        onPress={() => handleSelectImage(item)}
      >
        {selectedImage === item ? (
          <View style={styles.previewContainer}>
            <Image
              source={imageSource}
              style={[
                styles.previewImage,
                selectedAspectRatio === '16:9' && styles.preview16x9,
                selectedAspectRatio === '4:5' && styles.preview4x5,
                selectedAspectRatio === '9:16' && styles.preview9x16,
              ]}
              resizeMode="contain"
              onError={(event: { nativeEvent: { error: string } }) => {
                console.log('Image load error:', event.nativeEvent.error, 'for URI:', item);
                setFailedImages(prev => new Set(prev).add(item));
              }}
            />
          </View>
        ) : (
          <>
            <Image
              source={imageSource}
              style={styles.image}
              resizeMode="cover"
              onError={(event: { nativeEvent: { error: string } }) => {
                console.log('Image load error:', event.nativeEvent.error, 'for URI:', item);
                setFailedImages(prev => new Set(prev).add(item));
              }}
            />
            {failedImages.has(item) && (
              <View style={styles.failedImageOverlay}>
                <Ionicons name="image" size={24} color="#fff" />
              </View>
            )}
          </>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={photos}
        numColumns={4}
        keyExtractor={(item) => item}
        renderItem={renderImage}
        contentContainerStyle={styles.listContent}
        onEndReached={() => hasMore && loadPhotos(true)}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={
          <TouchableOpacity 
            style={styles.cameraButton}
            onPress={handleTakePhoto}
          >
            <Ionicons name="camera" size={24} color="#fff" />
            <Text style={styles.cameraText}>Camera</Text>
          </TouchableOpacity>
        }
      />
      {isLoading && <ActivityIndicator size="large" color="#1e90ff" style={styles.loader} />}
    </View>
  );
};

const styles = StyleSheet.create({
  previewContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
  },
  preview16x9: {
    aspectRatio: 16/9,
  },
  preview4x5: {
    aspectRatio: 4/5,
  },
  preview9x16: {
    aspectRatio: 7/12, // Constrained to 7:12 as specified
  },
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  listContent: {
    padding: 4,
  },
  imageContainer: {
    width: '25%',
    aspectRatio: 1,
    padding: 2,
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 4,
  },
  selectedImage: {
    borderWidth: 2,
    borderColor: '#1e90ff',
    borderRadius: 6,
  },
  cameraButton: {
    width: '25%',
    aspectRatio: 1,
    padding: 2,
    backgroundColor: '#222',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraText: {
    color: '#fff',
    fontSize: 12,
    marginTop: 4,
  },
  loader: {
    marginVertical: 20,
  },
  failedImageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  }
});

export default ImageSelector;

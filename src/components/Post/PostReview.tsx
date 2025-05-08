import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Dimensions,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
  ScrollView,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AspectRatio } from '../../types/post';
import { router, useLocalSearchParams } from 'expo-router';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

type PostReviewParams = {
  imageUri: string;
  aspectRatio: AspectRatio;
  cropPosition: {
    scale: number;
    translateY: number;
    filterType: string;
  };
  adjustments: {
    brightness: number;
    contrast: number;
    saturation: number;
    temperature: number;
    sharpness: number;
  };
};

const ASPECT_RATIOS = {
  '16:9': { width: 16, height: 9 },
  '4:5': { width: 4, height: 5 },
  '9:16': { width: 9, height: 16 },
} as const;

const PostReview = () => {
  const params = useLocalSearchParams();

  const insets = useSafeAreaInsets();

  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [imageDimensions, setImageDimensions] = useState<{
    width: number;
    height: number;
    scale: number;
  } | null>(null);

  // Calculate image dimensions and scale based on aspect ratio
  useEffect(() => {
    if (!params.imageUri) return;

    Image.getSize(params.imageUri, (imageWidth, imageHeight) => {
      const containerWidth = SCREEN_WIDTH;
      const maxHeight = SCREEN_HEIGHT * 0.6; // Max 60% of screen height
      const ratio = ASPECT_RATIOS[params.aspectRatio];
      const targetRatio = ratio.width / ratio.height;
      const imageRatio = imageWidth / imageHeight;

      let targetWidth = containerWidth;
      let targetHeight = containerWidth / targetRatio;
      let scale = 1;

      // If target height exceeds max height, scale down
      if (targetHeight > maxHeight) {
        const scaleDown = maxHeight / targetHeight;
        targetWidth *= scaleDown;
        targetHeight = maxHeight;
      }

      // Calculate scale to fill container while maintaining aspect ratio
      if (imageRatio > targetRatio) {
        // Image is wider than container - scale to match height
        scale = targetHeight / (imageHeight * (targetWidth / imageWidth));
      } else {
        // Image is taller than container - scale to match width
        scale = 1;
      }

      setImageDimensions({
        width: targetWidth,
        height: targetHeight,
        scale: scale * params.cropPosition.scale,
      });
    });
  }, [params.imageUri, params.aspectRatio, params.cropPosition.scale]);

  const handlePost = useCallback(async () => {
    if (!params.imageUri) return;
    setIsPosting(true);
    try {
      navigation.navigate('Feed');
    } catch (error) {
      console.error('Error creating post:', error);
    } finally {
      setIsPosting(false);
    }
  }, [params, caption, location, navigation]);

  if (!imageDimensions) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color="#1e90ff" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New Post</Text>
        </View>
        {!isPosting && (
          <TouchableOpacity style={styles.shareButton} onPress={handlePost}>
            <Text style={styles.shareButtonText}>Share</Text>
          </TouchableOpacity>
        )}
        {isPosting && <ActivityIndicator color="#1e90ff" />}
      </View>

      <View style={styles.contentContainer}>
        <View
          style={[styles.previewContainer, { height: imageDimensions.height }]}
        >
          <View
            style={[styles.imageWrapper, { height: imageDimensions.height }]}
          >
            <Image
              source={{ uri: params.imageUri }}
              style={[
                styles.previewImage,
                {
                  width: imageDimensions.width,
                  height: imageDimensions.height,
                  transform: [
                    { scale: imageDimensions.scale },
                    { translateY: params.cropPosition.translateY },
                  ],
                },
              ]}
              resizeMode="cover"
            />
          </View>
          <View style={styles.aspectRatioBadge}>
            <Text style={styles.aspectRatioText}>{params.aspectRatio}</Text>
          </View>
        </View>

        <ScrollView style={styles.formContainer}>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.captionInput}
              placeholder="Write a caption..."
              placeholderTextColor="#666"
              value={caption}
              onChangeText={setCaption}
              multiline
              maxLength={2200}
              autoFocus
            />
          </View>

          <TouchableOpacity style={styles.inputRow} onPress={() => {}}>
            <Ionicons
              name="location-outline"
              size={24}
              color="#fff"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.locationInput}
              placeholder="Add location"
              placeholderTextColor="#666"
              value={location}
              onChangeText={setLocation}
            />
          </TouchableOpacity>

          {params.cropPosition.filterType &&
            params.cropPosition.filterType !== 'none' && (
              <View style={styles.filterInfo}>
                <Ionicons name="color-filter-outline" size={20} color="#666" />
                <Text style={styles.filterText}>
                  {params.cropPosition.filterType}
                </Text>
              </View>
            )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 56,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  shareButton: {
    backgroundColor: '#1e90ff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 4,
  },
  shareButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  contentContainer: {
    flex: 1,
  },
  previewContainer: {
    width: '100%',
    backgroundColor: '#111',
    position: 'relative',
  },
  imageWrapper: {
    width: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  aspectRatioBadge: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  aspectRatioText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  formContainer: {
    flex: 1,
    padding: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  inputIcon: {
    marginRight: 12,
  },
  captionInput: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    minHeight: 40,
    textAlignVertical: 'top',
  },
  locationInput: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
  },
  filterInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  filterText: {
    color: '#666',
    fontSize: 14,
  },
});

export default PostReview;

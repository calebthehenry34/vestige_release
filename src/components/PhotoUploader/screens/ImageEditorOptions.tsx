import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import { useTheme } from '../../../context/ThemeContext';
import { DraftImage } from '../../../types/draft';
import * as ImageManipulator from 'expo-image-manipulator';
import { router, useLocalSearchParams } from 'expo-router';

type Props = NativeStackScreenProps<MainStackParamList, 'ImageEditorOptions'>;

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

function ImageEditorOptions() {
  const params = useLocalSearchParams();
  const { uri, editorFailed: pEditorFailed } = params;
  const { themeMode, isDarkMode } = useTheme();
  const isDark = isDarkMode;
  const [imageLoading, setImageLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  // Track editor attempt and failures for fallback
  const [editorAttempted, setEditorAttempted] = useState(false);
  const [editorFailed, setEditorFailed] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false); // Prevent multiple taps

  // Check if there was a previous failure from navigation state params
  useEffect(() => {
    if (pEditorFailed) {
      setEditorFailed(true);
      setEditorAttempted(true);
    }
  }, [pEditorFailed]);

  // Add cleanup on component unmount
  useEffect(() => {
    let activeTimeouts: NodeJS.Timeout[] = [];

    return () => {
      // Clear any active timeouts when component unmounts
      activeTimeouts.forEach((id) => clearTimeout(id));
    };
  }, []);

  // Navigate directly to the advanced editor - much simpler now with official example implementation
  const goToAdvancedEditor = () => {
    if (isNavigating) {
      console.log('[ImageEditorOptions] Navigation already in progress');
      return;
    }

    setIsNavigating(true);

    try {
      // Simple validation
      if (!uri) {
        console.error('[ImageEditorOptions] Cannot navigate with empty URI');
        setIsNavigating(false);
        return;
      }

      // Navigate directly to PhotoEditor (which is our PinturaEditor component)
      router.push(
        `/photo-editor?uri=${uri}&theme=${isDark ? 'dark' : 'light'}`
      );
      // navigation.navigate('PhotoEditor', {
      //   uri,
      //   theme: isDark ? 'dark' : 'light',
      // });

      // Reset navigation lock after a short delay
      setTimeout(() => {
        setIsNavigating(false);
      }, 300);
    } catch (error) {
      console.error('[ImageEditorOptions] Error navigating to editor:', error);
      setIsNavigating(false);

      // Always use main PhotoEditor - just with simplified options if needed
      router.push(
        `/photo-editor?uri=${uri}&theme=${isDark ? 'dark' : 'light'}`
      );
      // navigation.navigate('PhotoEditor', {
      //   uri,
      //   theme: isDark ? 'dark' : 'light',
      //   // Use reduced toolset if editor previously failed
      //   utils: editorFailed ? ['crop', 'filter'] : undefined,
      //   quickMode: editorFailed, // Set quickMode flag if editor previously failed
      // });
    }
  };

  // Continue directly to caption
  const continueToCaption = async () => {
    try {
      // Basic preparation of the image for better quality
      const manipResult = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 1080 } }],
        { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG }
      );

      const draftImage: DraftImage = {
        uri: manipResult.uri,
        order: 0,
        aspectRatio: imageSize
          ? `${imageSize.width}:${imageSize.height}`
          : '4:5', // Use actual aspect ratio
        scale: 1,
        translateY: 0,
        filter: 'normal',
        adjustments: {
          brightness: 0,
          contrast: 0,
          saturation: 0,
          temperature: 0,
          fade: 0,
          highlights: 0,
          shadows: 0,
          vignette: 0,
        },
      };

      // Create a deep copy of the draftImage to avoid reference issues
      const imagesToPass = [{ ...draftImage }];

      // Navigate to post review
      router.push(
        // `/post-review?images=${JSON.stringify(imagesToPass)}&caption=&location=&taggedUsers=`
        {
          pathname: '/(app)/(stacks)/(main)/post-review',
          params: {
            images: JSON.stringify(imagesToPass),
            caption: '',
            location: '',
            taggedUsers: '',
          },
        }
      );
      // navigation.navigate('PostReview', {
      //   images: imagesToPass,
      //   caption: '',
      //   location: '',
      //   taggedUsers: '',
      // });
    } catch (error) {
      console.error('Failed to process image:', error);
      setLoadError('Failed to process image for posting');
    }
  };

  // Handle image load and get dimensions
  const handleImageLoad = (event: any) => {
    const { width, height } = event.nativeEvent.source;
    setImageSize({ width, height });
    setImageLoading(false);
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: isDark ? '#000' : '#fff' }]}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={router.back} style={styles.backButton}>
          <MaterialCommunityIcons
            name="close"
            size={28}
            color={isDark ? '#fff' : '#000'}
          />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: isDark ? '#fff' : '#000' }]}>
          New Post
        </Text>
        <TouchableOpacity
          onPress={continueToCaption}
          style={styles.continueButton}
        >
          <Text style={styles.continueText}>Continue</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.contentContainer}>
        <View style={styles.imageContainer}>
          {imageLoading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#ae52e4" />
            </View>
          )}

          {loadError ? (
            <View style={styles.errorContainer}>
              <MaterialCommunityIcons
                name="alert-circle"
                size={40}
                color="#ff5252"
              />
              <Text style={styles.errorText}>{loadError}</Text>
            </View>
          ) : (
            <Image
              source={{ uri }}
              style={styles.image}
              resizeMode="contain"
              onLoad={handleImageLoad}
              onError={() => {
                setImageLoading(false);
                setLoadError('Failed to load image');
              }}
            />
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.editorButton,
            { backgroundColor: isDark ? '#1a1a1a' : '#f0f0f0' },
          ]}
          onPress={goToAdvancedEditor}
        >
          <MaterialCommunityIcons
            name="image-edit-outline"
            size={24}
            color="#ae52e4"
          />
          <Text
            style={[
              styles.editorButtonText,
              { color: isDark ? '#fff' : '#000' },
            ]}
          >
            Advanced Editor
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.1)',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  continueButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  continueText: {
    color: '#ae52e4',
    fontWeight: '600',
    fontSize: 16,
  },
  contentContainer: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
    justifyContent: 'space-between',
    paddingVertical: 24,
  },
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    maxHeight: SCREEN_HEIGHT * 0.7,
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    color: '#ff5252',
    marginTop: 8,
    textAlign: 'center',
  },
  editorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    width: '100%',
    gap: 10,
  },
  editorButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  editorWarning: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 183, 77, 0.2)',
    width: '100%',
  },
  warningText: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '500',
  },
});

export default ImageEditorOptions;

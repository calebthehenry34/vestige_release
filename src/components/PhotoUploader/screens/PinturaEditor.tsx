import React, { useRef, useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import * as FileSystem from 'expo-file-system';
import { DraftImage } from '../../../types/draft';

// Import PinturaEditor exactly as shown in the example
import PinturaEditor from '@pqina/react-native-pintura';

// Import Pintura utilities exactly as shown in the example
import {
  createMarkupEditorToolStyle,
  createMarkupEditorToolStyles,
} from '@pqina/pintura';
import { router, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/src/context/ThemeContext';

type PhotoEditorProps = NativeStackScreenProps<
  MainStackParamList,
  'PhotoEditor'
>;

const ASPECT_RATIOS = {
  PORTRAIT: 4 / 5,
  LANDSCAPE: 16 / 9,
  STORY: 9 / 16,
};

function PhotoEditor() {
  const { themeMode } = useTheme();
  const params = useLocalSearchParams();
  const {
    uri,
    theme = 'light',
    utils: customUtils,
    AIenhanced,
    location = '',
    taggedUsers = '',
    onComplete,
    quickMode = false, // Added support for quickMode
  } = params;

  const [imageSource, setImageSource] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Use the ref exactly as shown in the example but with proper typing
  const editorRef = useRef<any>(null);

  // If in quickMode or customUtils provided, use those, otherwise use full toolset
  const editorUtils =
    customUtils ||
    (quickMode
      ? ['crop', 'filter']
      : ['crop', 'filter', 'finetune', 'redact', 'decorate', 'sticker']);

  useEffect(() => {
    let isMounted = true;

    const loadImage = async () => {
      if (!uri) {
        if (isMounted) {
          setError('No image URI provided');
          setIsLoading(false);
        }
        return;
      }

      try {
        console.log('Loading image from URI:', uri);

        // Check if file exists before trying to read it
        const fileInfo = await FileSystem.getInfoAsync(uri);
        if (!fileInfo.exists) {
          throw new Error('Image file not found');
        }

        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        if (!base64 || base64.length === 0) {
          throw new Error('Failed to read image data - empty result');
        }

        if (isMounted) {
          setImageSource(`data:image/jpeg;base64,${base64}`);
          setIsLoading(false);
          console.log('Image loaded successfully');
        }
      } catch (error) {
        console.error('Error loading image:', error);
        if (isMounted) {
          setError(
            `Failed to load image: ${error instanceof Error ? error.message : String(error)}`
          );
          setIsLoading(false);
        }
      }
    };

    loadImage();

    return () => {
      isMounted = false;
    };
  }, [uri]);

  if (error) {
    return (
      <View
        style={[
          styles.container,
          styles.centered,
          { backgroundColor: themeMode === 'dark' ? '#111' : '#fff' },
        ]}
      >
        <Text
          style={{
            color: 'red',
            fontSize: 16,
            textAlign: 'center',
            margin: 20,
          }}
        >
          {error}
        </Text>
        <Text
          style={{
            color: themeMode === 'dark' ? '#fff' : '#000',
            fontSize: 16,
            marginTop: 20,
            padding: 10,
            textDecorationLine: 'underline',
          }}
          onPress={() => router.back()}
        >
          Go Back
        </Text>
      </View>
    );
  }

  if (isLoading || !imageSource) {
    return (
      <View
        style={[
          styles.container,
          styles.centered,
          { backgroundColor: themeMode === 'dark' ? '#111' : '#fff' },
        ]}
      >
        <ActivityIndicator size="large" color="#ae52e4" />
        <Text
          style={{
            color: themeMode === 'dark' ? '#fff' : '#000',
            marginTop: 20,
          }}
        >
          Loading editor...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Add header with back/next navigation buttons */}
      <View
        style={[
          styles.header,
          { backgroundColor: themeMode === 'dark' ? '#111' : '#fff' },
        ]}
      >
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => router.back()}
        >
          <Text
            style={[
              styles.headerButtonText,
              { color: themeMode === 'dark' ? '#fff' : '#000' },
            ]}
          >
            Back
          </Text>
        </TouchableOpacity>

        <Text
          style={[
            styles.headerTitle,
            { color: themeMode === 'dark' ? '#fff' : '#000' },
          ]}
        >
          Edit Photo
        </Text>

        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => {
            // Access editor methods through the ref
            if (editorRef.current) {
              // Process the image (same as clicking the 'Done' button)
              editorRef.current.editor.processImage();
            }
          }}
        >
          <Text style={[styles.headerButtonText, { color: '#ae52e4' }]}>
            Next
          </Text>
        </TouchableOpacity>
      </View>

      {/* The Pintura Editor component with ref exactly as shown in the example */}
      <PinturaEditor
        ref={editorRef}
        style={styles.editor}
        // Add custom CSS to adjust the tools position
        styleRules={`
          .pintura-editor {
            --color-background: ${themeMode === 'dark' ? '0, 0, 0' : '255, 255, 255'};
            --color-foreground: ${themeMode === 'dark' ? '255, 255, 255' : '0, 0, 0'};
            --color-primary: 236, 72, 153;
            
            /* Fix for tools being hidden - move them up */
            --panel-padding-bottom: 80px;  /* Add extra padding to move tools up */
            padding-bottom: 80px;  /* Additional padding at bottom */
          }
          
          /* Move the toolbar up */
          .pintura-editor-panel-toolbar {
            bottom: 80px !important;  /* Move toolbar up */
          }
          
          /* Ensure main canvas has enough space at the bottom */
          .pintura-editor-view {
            margin-bottom: 80px;
          }
        `}
        markupEditorToolStyles={createMarkupEditorToolStyles({
          text: createMarkupEditorToolStyle('text', {
            fontSize: '10%',
          }),
        })}
        utils={editorUtils}
        stickers={[
          '🎉',
          '😄',
          '👍',
          '❤️',
          '🔥',
          '⭐',
          '🌟',
          '✨',
          '💫',
          '🎨',
          '📸',
        ]}
        imageCropAspectRatio={ASPECT_RATIOS.PORTRAIT}
        cropSelectPresetOptions={[
          [ASPECT_RATIOS.PORTRAIT, 'Portrait'],
          [ASPECT_RATIOS.LANDSCAPE, 'Landscape'],
          [ASPECT_RATIOS.STORY, 'Story'],
        ]}
        src={imageSource}
        onLoaderror={(err) => {
          console.log('Editor load error:', err);
          setError('Failed to load editor');
        }}
        onLoad={({ size }) => {
          console.log('Editor loaded, image size:', size);
        }}
        onClose={() => {
          console.log('Editor closed');
          router.back();
        }}
        onProcess={async ({ dest, imageState }) => {
          console.log('Processing image with state:', imageState);

          if (!dest) {
            console.error('Missing destination in process callback');
            return;
          }

          try {
            // Extract aspect ratio from crop data
            const cropAspectRatio = imageState?.crop?.aspectRatio;

            // Store full crop data for better accuracy
            let aspectRatioString = '4:5'; // Default
            if (cropAspectRatio === ASPECT_RATIOS.LANDSCAPE)
              aspectRatioString = '16:9';
            else if (cropAspectRatio === ASPECT_RATIOS.STORY)
              aspectRatioString = '9:16';

            // Try to process the image for higher quality if AIenhanced is enabled
            let processedUri = dest;
            if (AIenhanced) {
              try {
                const { preprocessImage } =
                  await require('../../../utils/enhancedImageUtils');
                processedUri = await preprocessImage(dest);
                console.log(
                  'Successfully preprocessed image for higher quality'
                );
              } catch (processingError) {
                console.error('Image preprocessing failed:', processingError);
                // Continue with original image if preprocessing fails
              }
            }

            // Extract crop position information - critical for vertical images
            let cropPosition = 0;
            if (imageState?.crop) {
              // Record complete crop data for better processing decisions
              const cropData = {
                width: imageState.crop.width || 1,
                height: imageState.crop.height || 1,
                x: imageState.crop.center?.x || 0,
                y: imageState.crop.center?.y || 0,
              };

              // Crop center is measured from -0.5 to 0.5 where 0 is centered
              // We normalize to -1 to 1 range for more intuitive values
              // This is especially critical for vertical images (9:16, 4:5)
              // Center-Y is in the range of -0.5 to 0.5, where 0 is the center
              const centerY = imageState.crop.center?.y || 0;
              cropPosition = centerY * 2;

              console.log('Extracted crop data:', {
                cropData,
                centerY,
                normalizedPosition: cropPosition,
                aspectRatio: aspectRatioString,
              });
            }

            // Create a DraftImage with the current state and complete crop information
            const draftImage: DraftImage = {
              uri: processedUri,
              order: 0,
              aspectRatio: aspectRatioString,
              scale: 1,
              translateY: cropPosition, // Store normalized crop position (-1 to 1)
              cropPosition: cropPosition, // For backward compatibility
              filter: imageState?.filter?.id || 'normal',
              adjustments: {
                brightness: imageState?.finetune?.brightness || 0,
                contrast: imageState?.finetune?.contrast || 0,
                saturation: imageState?.finetune?.saturation || 0,
                temperature: imageState?.finetune?.temperature || 0,
                fade: imageState?.finetune?.fade || 0,
                highlights: imageState?.finetune?.highlights || 0,
                shadows: imageState?.finetune?.shadows || 0,
                vignette: imageState?.finetune?.vignette || 0,
              },
              // Store complete crop data for more precise processing
              cropData: imageState?.crop
                ? {
                    width: imageState.crop.width || 1,
                    height: imageState.crop.height || 1,
                    x: imageState.crop.center?.x || 0,
                    y: imageState.crop.center?.y || 0,
                  }
                : undefined,
            };

            console.log('Created DraftImage with position data:', {
              aspectRatio: draftImage.aspectRatio,
              translateY: draftImage.translateY,
              cropPosition: draftImage.cropPosition,
              cropData: draftImage.cropData,
            });

            // Keep using the array format for React Navigation
            // but ensure it's properly formatted for Expo Router
            console.log('[PinturaEditor] Navigating to PostReview with images');

            // Create a deep copy of the image to avoid reference issues
            const imagesToPass = [{ ...draftImage }];

            // Navigate with proper types
            router.push({
              pathname: '/(app)/(stacks)/(main)/post-review',
              params: {
                images: imagesToPass,
                caption: '',
                location: location,
                taggedUsers: taggedUsers,
              },
            });
            // navigation.navigate('PostReview', {
            //   images: imagesToPass,
            //   caption: '',
            //   location: location,
            //   taggedUsers: taggedUsers,
            // });

            // Call the onComplete callback if provided
            if (onComplete) {
              onComplete(processedUri);
            }
          } catch (error) {
            console.error('Error processing image:', error);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    // Add padding at the bottom to ensure controls are visible
    paddingBottom: 80,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.1)',
    zIndex: 10, // Ensure header is above the editor
  },
  headerButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  headerButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  editor: {
    width: '100%',
    // Adjust height to leave space for header and bottom tools
    height: '85%',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default PhotoEditor;

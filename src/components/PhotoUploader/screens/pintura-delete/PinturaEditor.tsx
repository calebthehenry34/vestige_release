import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Platform,
  useColorScheme,
  ActivityIndicator,
  Text,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import * as FileSystem from 'expo-file-system';
import PinturaEditor from '@pqina/react-native-pintura';
import {
  createMarkupEditorToolStyle,
  createMarkupEditorToolStyles,
} from '@pqina/pintura';
import { DraftImage } from '../../../types/draft';
import { router } from 'expo-router';

type PhotoEditorProps = NativeStackScreenProps<
  MainStackParamList,
  'PhotoEditor'
>;

const ASPECT_RATIOS = {
  PORTRAIT: 4 / 5,
  LANDSCAPE: 16 / 9,
  STORY: 9 / 16,
};

export const PhotoEditor = ({ route, navigation }: PhotoEditorProps) => {
  const insets = useSafeAreaInsets();
  const {
    uri,
    theme: propTheme,
    utils: customUtils,
    quickMode,
    presetStyle,
    AIenhanced,
    editorFailedCallback,
  } = route.params;
  const systemTheme = useColorScheme();
  const theme = propTheme || systemTheme || 'light';
  const [imageData, setImageData] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editorReady, setEditorReady] = useState(false);
  const [editorMounted, setEditorMounted] = useState(false);

  // Don't use refs for the container to avoid null reference issues
  const [containerHeight, setContainerHeight] = useState<number>(0);
  const [containerWidth, setContainerWidth] = useState<number>(0);

  // Set default tools based on mode
  const editorUtils =
    customUtils ||
    (quickMode
      ? ['crop', 'filter']
      : ['crop', 'filter', 'finetune', 'redact', 'decorate', 'sticker']);

  // Handle initialization of the editor
  useEffect(() => {
    // Set a flag that will render the editor only when everything is ready
    setEditorReady(false);
    let isMounted = true;

    const loadImage = async () => {
      if (!uri) {
        setError('No image URI provided');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        console.log('[PhotoEditor] Loading image from URI:', uri);

        // Check if file exists before trying to read it
        const fileInfo = await FileSystem.getInfoAsync(uri);
        if (!fileInfo.exists) {
          throw new Error('Image file not found');
        }

        try {
          const base64 = await FileSystem.readAsStringAsync(uri, {
            encoding: FileSystem.EncodingType.Base64,
          });

          if (!base64 || base64.length === 0) {
            throw new Error('Failed to read image data - empty result');
          }

          if (isMounted) {
            setImageData(`data:image/jpeg;base64,${base64}`);
            console.log('[PhotoEditor] Image loaded successfully');
          }
        } catch (readError) {
          console.error('[PhotoEditor] Error reading image data:', readError);
          throw new Error('Failed to read image data');
        } finally {
          if (isMounted) {
            setIsLoading(false);
          }
        }
      } catch (error) {
        if (isMounted) {
          console.error('[PhotoEditor] Failed to load image:', error);
          setError('Failed to load image');
          setIsLoading(false);
        }
      }
    };

    loadImage();

    // Clean up function
    return () => {
      isMounted = false;
      // Clean up any temp files or resources
      if (imageData && imageData.startsWith('data:')) {
        setImageData(undefined);
      }

      console.log('[PhotoEditor] Component unmounting, cleaning up resources');
    };
  }, [uri]); // Removed imageData dependency to avoid circular dependencies

  // Setup error handling with a timeout safety net
  useEffect(() => {
    // Error safety timeout - if component doesn't fully initialize in a reasonable time
    const safetyTimeout = setTimeout(() => {
      console.warn(
        '[PhotoEditor] Safety timeout triggered - editor might be hung'
      );
      if (editorFailedCallback && !editorMounted) {
        console.log('[PhotoEditor] Calling error callback due to timeout');
        editorFailedCallback();
      }
    }, 15000); // 15 seconds should be more than enough

    return () => {
      console.log('[PhotoEditor] Component unmounting, cleaning up resources');
      // Clear image data on unmount
      setImageData(undefined);
      // Set editor not ready
      setEditorReady(false);
      setEditorMounted(false);
      // Clear safety timeout
      clearTimeout(safetyTimeout);
    };
  }, [editorFailedCallback, editorMounted]);

  // Use a more predictable approach for editor mounting
  useEffect(() => {
    let isActive = true;

    // Two-step initialization with proper cleanup
    const initStep1 = setTimeout(() => {
      if (!isActive) return;

      if (imageData && !isLoading && !error) {
        console.log('[PhotoEditor] Setting editor ready to true');
        setEditorReady(true);

        // Ensure container has dimensions before proceeding
        if (containerWidth > 0 && containerHeight > 0) {
          const initStep2 = setTimeout(() => {
            if (!isActive) return;
            console.log('[PhotoEditor] Setting editor mounted to true');
            setEditorMounted(true);
          }, 500);

          return () => clearTimeout(initStep2);
        }
      }
    }, 700);

    return () => {
      isActive = false;
      clearTimeout(initStep1);
    };
  }, [imageData, isLoading, error, containerWidth, containerHeight]);

  // Use a callback function to capture layout dimensions reliably
  const handleEditorLayout = useCallback((event: any) => {
    const { width, height } = event.nativeEvent.layout;
    console.log('[PhotoEditor] Editor container laid out:', width, height);
    setContainerWidth(width);
    setContainerHeight(height);
  }, []);

  // Wrap the editor in a try-catch to handle rendering errors
  const renderEditor = () => {
    try {
      return (
        <View
          style={[
            styles.container,
            { backgroundColor: themeMode === 'dark' ? '#111' : '#fff' },
          ]}
        >
          <View style={styles.editor} onLayout={handleEditorLayout}>
            <PinturaEditor
              // Don't use style on PinturaEditor to avoid style-related crashes
              styleRules={`
                html, body {
                  fontFamily: 'Roobert-Medium', sans-serif;
                  height: 100%;
                  margin: 0;
                  padding: 0;
                  overflow: hidden;
                }
                .pintura-editor {
                  fontFamily: 'Roobert-Medium', sans-serif;
                  --color-background: ${themeMode === 'dark' ? '17, 17, 17' : '255, 255, 255'};
                  --color-foreground: ${themeMode === 'dark' ? '255, 255, 255' : '0, 0, 0'};
                  --color-primary: 236, 72, 153;
                  --color-secondary: ${themeMode === 'dark' ? '75, 85, 99' : '156, 163, 175'};
                  --editor-position: fixed;
                  --editor-top: ${Platform.OS === 'ios' ? insets.top : 0}px;
                  --editor-button-cancel-label: 'Cancel';
                  --editor-button-confirm-label: 'Next';
                  position: absolute !important;
                  top: var(--editor-top) !important;
                  left: 0 !important;
                  right: 0 !important;
                  bottom: 0 !important;
                  height: auto !important;
                }

                /* Bottom panels */
                .pintura-editor .pintura-editor-panel,
                .pintura-editor .pintura-editor-toolbar {
                  position: fixed !important;
                  left: 0 !important;
                  right: 0 !important;
                  bottom: 0 !important;
                  width: 100% !important;
                  z-index: 999 !important;
                  background: ${themeMode === 'dark' ? 'rgb(17, 17, 17)' : 'rgb(255, 255, 255)'} !important;
                }

                /* Navigation */
                .pintura-editor .pintura-editor-navigation {
                  position: fixed !important;
                  top: var(--editor-top) !important;
                  left: 0 !important;
                  right: 0 !important;
                  height: 60px !important;
                  display: flex !important;
                  justify-content: space-between !important;
                  align-items: center !important;
                  padding: 16px !important;
                  z-index: 1000 !important;
                  background: ${themeMode === 'dark' ? 'rgba(17, 17, 17, 0.95)' : 'rgba(255, 255, 255, 0.95)'} !important;
                  backdrop-filter: blur(10px) !important;
                }

                /* Navigation buttons */
                .pintura-editor .pintura-editor-navigation button {
                  padding: 8px 16px !important;
                  border-radius: 8px !important;
                  font-weight: 600 !important;
                  font-size: 16px !important;
                  font-family: 'Roobert', sans-serif !important;
                  margin: 0 !important;
                  height: 36px !important;
                  min-width: 80px !important;
                }

                /* Cancel button */
                .pintura-editor .pintura-editor-navigation button:first-child {
                  color: ${themeMode === 'dark' ? 'white' : 'black'} !important;
                  background: ${themeMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'} !important;
                  display: flex !important;
                  align-items: center !important;
                  justify-content: center !important;
                  font-size: 16px !important;
                  font-weight: 500 !important;
                }

                /* Cancel button hover state */
                .pintura-editor .pintura-editor-navigation button:first-child:hover {
                  background: ${themeMode === 'dark' ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.1)'} !important;
                }

                /* Next button */
                .pintura-editor .pintura-editor-navigation button:last-child {
                  background: rgb(236, 72, 153) !important;
                  color: white !important;
                }

                /* Dark mode adjustments */
                .pintura-editor[data-theme='dark'] {
                  --color-background: 17, 17, 17;
                  --color-foreground: 255, 255, 255;
                }

                /* Tool button styles */
                .pintura-editor button {
                  color: ${themeMode === 'dark' ? 'rgb(255, 255, 255)' : 'rgb(0, 0, 0)'} !important;
                  background: ${themeMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'} !important;
                }

                .pintura-editor button:hover {
                  background: ${themeMode === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.1)'} !important;
                }

                /* Active tool state */
                .pintura-editor button[data-active='true'] {
                  background: rgb(236, 72, 153) !important;
                  color: white !important;
                }

                /* Hide unnecessary crop controls */
                .pintura-editor [data-view='crop'] .PinturaButtonFlipVertical,
                .pintura-editor [data-view='crop'] .PinturaButtonFlipHorizontal,
                .pintura-editor [data-view='crop'] .PinturaButtonRotateLeft,
                .pintura-editor [data-view='crop'] .PinturaButtonRotateRight,
                .pintura-editor [data-view='crop'] .PinturaDropdown[title='Zoom'],
                .pintura-editor [data-view='crop'] .PinturaSlider[title='Zoom'] {
                  display: none !important;
                }

                /* Sticker panel styling */
                .pintura-editor [data-view='sticker'] .PinturaButtonGroup {
                  display: grid !important;
                  grid-template-columns: repeat(4, 1fr) !important;
                  gap: 8px !important;
                  padding: 16px !important;
                }

                .pintura-editor [data-view='sticker'] button {
                  font-size: 24px !important;
                  aspect-ratio: 1 !important;
                  padding: 12px !important;
                  display: flex !important;
                  align-items: center !important;
                  justify-content: center !important;
                }

                /* Move aspect ratio buttons to top */
                .pintura-editor [data-view='crop'] .PinturaButtonGroup {
                  position: fixed !important;
                  top: calc(var(--editor-top) + 0px) !important;
                  left: 0 !important;
                  right: 0 !important;
                  display: flex !important;
                  justify-content: center !important;
                  gap: 12px !important;
                  z-index: 1000 !important;
                  padding: 12px !important;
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
              src={imageData}
              onLoaderror={(err: Error) => {
                console.error('[PhotoEditor] Load error:', err);
                setError('Failed to load editor');
                if (editorFailedCallback) {
                  editorFailedCallback();
                }
              }}
              onLoad={({
                size,
              }: {
                size: { width: number; height: number };
              }) => {
                console.log('[PhotoEditor] Editor loaded, image size:', size);
              }}
              onClose={() => {
                console.log('[PhotoEditor] Editor closed');
                navigation.goBack();
              }}
              onProcess={async ({
                dest,
                imageState,
              }: {
                dest: string;
                imageState: any;
              }) => {
                // Prevent potential null references during processing
                if (!dest) {
                  console.error(
                    '[PhotoEditor] Missing destination in process callback'
                  );
                  setError('Processing error: Missing output file path');
                  return;
                }
                try {
                  console.log(
                    '[PhotoEditor] Processing with image state:',
                    JSON.stringify(imageState, null, 2)
                  );

                  // Extract aspect ratio from crop data
                  const cropAspectRatio = imageState?.crop?.aspectRatio;
                  const cropRect = imageState?.crop?.rect;

                  // Store full crop data for better accuracy
                  let aspectRatioString = '4:5'; // Default
                  if (cropAspectRatio === ASPECT_RATIOS.LANDSCAPE)
                    aspectRatioString = '16:9';
                  else if (cropAspectRatio === ASPECT_RATIOS.STORY)
                    aspectRatioString = '9:16';

                  // Store original dimensions from the crop rect if available
                  let originalDimensions:
                    | { width: number; height: number; x: number; y: number }
                    | undefined = undefined;
                  if (
                    cropRect &&
                    typeof cropRect.width === 'number' &&
                    typeof cropRect.height === 'number'
                  ) {
                    originalDimensions = {
                      width: cropRect.width,
                      height: cropRect.height,
                      x: cropRect.x || 0,
                      y: cropRect.y || 0,
                    };
                  }

                  // Try to process the image for higher quality
                  try {
                    const { preprocessImage } = await import(
                      '../../../utils/enhancedImageUtils'
                    );
                    const processedImage = await preprocessImage(dest);
                    console.log(
                      '[PhotoEditor] Successfully preprocessed image for higher quality'
                    );

                    // Create a DraftImage with the current state and enhanced quality
                    const draftImage: DraftImage = {
                      uri: processedImage,
                      order: 0,
                      aspectRatio: aspectRatioString,
                      scale: 1,
                      translateY: 0,
                      cropData: originalDimensions,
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
                    };

                    // Check if we have location data from previous screen
                    const location = route.params.location || '';
                    const taggedUsers = route.params.taggedUsers || '';

                    router.push('/(app)/(stacks)/(main)/post-review', {
                      images: [draftImage],
                      caption: '',
                      location: location,
                      taggedUsers: taggedUsers,
                    });
                    // navigation.navigate('PostReview', {
                    //   images: [draftImage],
                    //   caption: '',
                    //   location: location,
                    //   taggedUsers: taggedUsers,
                    // });
                  } catch (processingError) {
                    console.error(
                      '[PhotoEditor] Image preprocessing failed:',
                      processingError
                    );

                    // Fall back to using the original image
                    const draftImage: DraftImage = {
                      uri: dest,
                      order: 0,
                      aspectRatio: aspectRatioString,
                      scale: 1,
                      translateY: 0,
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
                    };

                    // Check if we have location data from previous screen
                    const location = route.params.location || '';
                    const taggedUsers = route.params.taggedUsers || '';

                    router.push('/(app)/(stacks)/(main)/post-review', {
                      images: [draftImage],
                      caption: '',
                      location: location,
                      taggedUsers: taggedUsers,
                    });
                    // navigation.navigate('PostReview', {
                    //   images: [draftImage],
                    //   caption: '',
                    //   location: location,
                    //   taggedUsers: taggedUsers,
                    // });
                  }

                  if (route.params.onComplete) {
                    route.params.onComplete(dest);
                  }
                } catch (error) {
                  console.error('[PhotoEditor] Error processing image:', error);
                  setError(
                    `Error processing image: ${error instanceof Error ? error.message : String(error)}`
                  );
                  if (editorFailedCallback) {
                    editorFailedCallback();
                  }
                }
              }}
            />
          </View>
        </View>
      );
    } catch (error) {
      console.error('[PhotoEditor] Error rendering editor:', error);
      if (editorFailedCallback) {
        editorFailedCallback();
      }

      // Return error UI on render failure
      return (
        <View
          style={[
            styles.container,
            styles.centerContent,
            { backgroundColor: themeMode === 'dark' ? '#111' : '#fff' },
          ]}
        >
          <Text style={{ color: 'red', textAlign: 'center' }}>
            {`Editor rendering error: ${error instanceof Error ? error.message : 'Unknown error'}`}
          </Text>
          <Text
            style={{
              color: themeMode === 'dark' ? '#fff' : '#000',
              marginTop: 16,
              textDecorationLine: 'underline',
            }}
            onPress={() => navigation.goBack()}
          >
            Go Back
          </Text>
        </View>
      );
    }
  };

  if (isLoading) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          { backgroundColor: themeMode === 'dark' ? '#111' : '#fff' },
        ]}
      >
        <ActivityIndicator size="large" color="#ae52e4" />
        <Text
          style={{
            color: themeMode === 'dark' ? '#fff' : '#000',
            marginTop: 16,
          }}
        >
          Loading editor...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          { backgroundColor: themeMode === 'dark' ? '#111' : '#fff' },
        ]}
      >
        <Text style={{ color: 'red', textAlign: 'center' }}>{error}</Text>
        <Text
          style={{
            color: themeMode === 'dark' ? '#fff' : '#000',
            marginTop: 16,
            textDecorationLine: 'underline',
          }}
          onPress={() => navigation.goBack()}
        >
          Go Back
        </Text>
      </View>
    );
  }

  // Handle loading, error, and initialization states
  if (isLoading || !imageData || !editorReady || !editorMounted) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          { backgroundColor: themeMode === 'dark' ? '#111' : '#fff' },
        ]}
      >
        <ActivityIndicator size="large" color="#ae52e4" />
        <Text
          style={{
            color: themeMode === 'dark' ? '#fff' : '#000',
            marginTop: 16,
          }}
        >
          {isLoading
            ? 'Loading image...'
            : !editorReady
              ? 'Initializing editor...'
              : 'Preparing editor...'}
        </Text>
      </View>
    );
  }

  return renderEditor();
};

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  editor: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});

// Export both as named export and default export
export default PhotoEditor;

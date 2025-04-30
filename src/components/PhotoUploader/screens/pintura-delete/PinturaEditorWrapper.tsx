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

import * as FileSystem from 'expo-file-system';
import { DraftImage } from '../../../types/draft';
q;
import { router, useLocalSearchParams } from 'expo-router';

// Import dynamically to avoid initialization issues
let PinturaEditor: any = null;
let createMarkupEditorToolStyle: any = null;
let createMarkupEditorToolStyles: any = null;

const ASPECT_RATIOS = {
  PORTRAIT: 4 / 5,
  LANDSCAPE: 16 / 9,
  STORY: 9 / 16,
};

export const PinturaEditorWrapper = ({}) => {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const {
    uri,
    theme: propTheme,
    utils: customUtils,
    quickMode,
    presetStyle,
    AIenhanced,
    editorFailedCallback,
  } = params;
  const systemTheme = useColorScheme();
  const theme = propTheme || systemTheme || 'light';
  const [imageData, setImageData] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editorLoaded, setEditorLoaded] = useState(false);
  const [editorMounted, setEditorMounted] = useState(false);

  // Use state for container dimensions instead of refs to avoid null references
  const [containerHeight, setContainerHeight] = useState<number>(0);
  const [containerWidth, setContainerWidth] = useState<number>(0);

  // Setup error handling with a timeout safety net
  useEffect(() => {
    // Error safety timeout - if component doesn't fully initialize in a reasonable time
    const safetyTimeout = setTimeout(() => {
      console.warn(
        '[PinturaEditorWrapper] Safety timeout triggered - editor might be hung'
      );
      if (editorFailedCallback && !editorMounted) {
        console.log(
          '[PinturaEditorWrapper] Calling error callback due to timeout'
        );
        editorFailedCallback();
      }
    }, 15000); // 15 seconds should be more than enough

    return () => {
      clearTimeout(safetyTimeout);
    };
  }, [editorFailedCallback, editorMounted]);

  // Load the editor components dynamically to avoid initialization issues
  useEffect(() => {
    let isMounted = true;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    // Add a small timeout to ensure component is fully mounted

    // Set a global timeout to detect if initialization is taking too long
    const globalTimeoutId = setTimeout(() => {
      if (isMounted) {
        console.warn(
          '[PinturaEditorWrapper] Editor initialization taking too long, might be stuck'
        );
        if (editorFailedCallback) {
          editorFailedCallback();
        }
      }
    }, 10000); // 10 second timeout for the entire initialization process

    const initializeEditor = async () => {
      try {
        // Dynamic imports to avoid early initialization
        console.log(
          '[PinturaEditorWrapper] Starting dynamic import of editor modules'
        );

        // Import the modules separately and handle any errors
        let pinturaModule;
        let pinturaUtilsModule;

        try {
          // Wrapping in a timeout to prevent race conditions
          timeoutId = setTimeout(async () => {
            try {
              pinturaModule = await import('@pqina/react-native-pintura');
              console.log(
                '[PinturaEditorWrapper] Successfully imported react-native-pintura module'
              );

              // Check if component is still mounted before proceeding
              if (!isMounted) return;

              try {
                pinturaUtilsModule = await import('@pqina/pintura');
                console.log(
                  '[PinturaEditorWrapper] Successfully imported pintura utils module'
                );

                // Check if component is still mounted before proceeding
                if (!isMounted) return;

                // Assign to our module variables
                PinturaEditor = pinturaModule.default;

                if (!PinturaEditor) {
                  throw new Error(
                    'PinturaEditor component was not found in the imported module'
                  );
                }

                createMarkupEditorToolStyle =
                  pinturaUtilsModule.createMarkupEditorToolStyle;
                createMarkupEditorToolStyles =
                  pinturaUtilsModule.createMarkupEditorToolStyles;

                if (
                  !createMarkupEditorToolStyle ||
                  !createMarkupEditorToolStyles
                ) {
                  console.warn(
                    '[PinturaEditorWrapper] Some utility functions were not found, editor styling might be limited'
                  );
                }

                if (isMounted) {
                  setEditorLoaded(true);
                  console.log(
                    '[PinturaEditorWrapper] Editor components loaded successfully'
                  );
                  clearTimeout(globalTimeoutId);
                }
              } catch (importError: any) {
                handleInitializationError(
                  importError,
                  'Failed to import pintura utils'
                );
              }
            } catch (importError: any) {
              handleInitializationError(
                importError,
                'Failed to import react-native-pintura'
              );
            }
          }, 1000); // Increased delay to ensure component is properly mounted
        } catch (error) {
          handleInitializationError(error, 'Error in import initialization');
        }
      } catch (outerError) {
        handleInitializationError(outerError, 'Outer initialization error');
      }
    };

    const handleInitializationError = (error: any, context: string) => {
      if (!isMounted) return;

      console.error(`[PinturaEditorWrapper] ${context}:`, error);

      // Set the local error
      const errorMessage = `${context}: ${error?.message || 'Unknown error'}`;
      setError(errorMessage);

      // Call the error callback if provided
      if (editorFailedCallback) {
        console.log(
          '[PinturaEditorWrapper] Calling error callback due to initialization error'
        );
        editorFailedCallback();
      }

      // Clear the global timeout
      clearTimeout(globalTimeoutId);
    };

    // Start initialization process
    initializeEditor();

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
      clearTimeout(globalTimeoutId);
    };
  }, [editorFailedCallback]);

  // Set default tools based on mode
  const editorUtils =
    customUtils ||
    (quickMode
      ? ['crop', 'filter']
      : ['crop', 'filter', 'finetune', 'redact', 'decorate', 'sticker']);

  // Load image effect
  useEffect(() => {
    let isMounted = true;

    const loadImage = async () => {
      if (!uri) {
        setError('No image URI provided');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        console.log('[PinturaEditorWrapper] Loading image from URI:', uri);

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
            console.log('[PinturaEditorWrapper] Image loaded successfully');
          }
        } catch (readError) {
          console.error(
            '[PinturaEditorWrapper] Error reading image data:',
            readError
          );
          throw new Error('Failed to read image data');
        } finally {
          if (isMounted) {
            setIsLoading(false);
          }
        }
      } catch (error) {
        if (isMounted) {
          console.error('[PinturaEditorWrapper] Failed to load image:', error);
          setError(
            `Failed to load image: ${error instanceof Error ? error.message : String(error)}`
          );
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

      console.log(
        '[PinturaEditorWrapper] Component unmounting, cleaning up resources'
      );
    };
  }, [uri]);

  // Final editor mount check with error handling
  useEffect(() => {
    let mountTimer: ReturnType<typeof setTimeout> | null = null;

    if (editorLoaded && imageData && !isLoading && !error) {
      try {
        // Set a small timeout to ensure all layout calculations are complete
        mountTimer = setTimeout(() => {
          try {
            console.log(
              '[PinturaEditorWrapper] Setting editor mounted to true'
            );
            setEditorMounted(true);
          } catch (err) {
            console.error(
              '[PinturaEditorWrapper] Error in mount timer callback:',
              err
            );
            if (editorFailedCallback) editorFailedCallback();
          }
        }, 500);
      } catch (err) {
        console.error('[PinturaEditorWrapper] Error in mount effect:', err);
        if (editorFailedCallback) editorFailedCallback();
      }

      return () => {
        if (mountTimer) clearTimeout(mountTimer);
      };
    }
  }, [editorLoaded, imageData, isLoading, error, editorFailedCallback]);

  // Use a callback function to capture layout dimensions reliably
  const handleEditorLayout = useCallback((event: any) => {
    const { width, height } = event.nativeEvent.layout;
    console.log(
      '[PinturaEditorWrapper] Editor container laid out:',
      width,
      height
    );
    setContainerWidth(width);
    setContainerHeight(height);
  }, []);

  // Safe render function with error boundary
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
              style={styles.editor}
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
              markupEditorToolStyles={
                createMarkupEditorToolStyles && createMarkupEditorToolStyle
                  ? createMarkupEditorToolStyles({
                      text: createMarkupEditorToolStyle('text', {
                        fontSize: '10%',
                      }),
                    })
                  : undefined
              }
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
                console.error('[PinturaEditorWrapper] Load error:', err);
                setError('Failed to load editor');
                if (editorFailedCallback) editorFailedCallback();
              }}
              onLoad={({
                size,
              }: {
                size: { width: number; height: number };
              }) => {
                console.log(
                  '[PinturaEditorWrapper] Editor loaded, image size:',
                  size
                );
              }}
              onClose={() => {
                console.log('[PinturaEditorWrapper] Editor closed');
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
                    '[PinturaEditorWrapper] Missing destination in process callback'
                  );
                  setError('Processing error: Missing output file path');
                  return;
                }
                try {
                  console.log(
                    '[PinturaEditorWrapper] Processing with image state:',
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
                      '[PinturaEditorWrapper] Successfully preprocessed image for higher quality'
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
                      '[PinturaEditorWrapper] Image preprocessing failed:',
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
                  console.error(
                    '[PinturaEditorWrapper] Error processing image:',
                    error
                  );
                  setError(
                    `Error processing image: ${error instanceof Error ? error.message : String(error)}`
                  );
                }
              }}
            />
          </View>
        </View>
      );
    } catch (err) {
      console.error('[PinturaEditorWrapper] Error in render:', err);
      // Call the error callback if provided
      if (editorFailedCallback) {
        editorFailedCallback();
      }

      // Return error UI
      return (
        <View
          style={[
            styles.container,
            styles.centerContent,
            { backgroundColor: themeMode === 'dark' ? '#111' : '#fff' },
          ]}
        >
          <Text style={{ color: 'red', textAlign: 'center' }}>
            {`Render error: ${err instanceof Error ? err.message : 'Unknown error'}`}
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

  // Rendering decision logic
  if (isLoading || !editorLoaded) {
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
          {!editorLoaded ? 'Initializing editor...' : 'Loading image...'}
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

  if (!imageData || !PinturaEditor || !editorMounted) {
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
          Preparing editor...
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

export default PinturaEditorWrapper;

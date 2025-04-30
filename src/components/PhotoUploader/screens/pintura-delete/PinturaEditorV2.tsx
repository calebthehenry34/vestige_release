import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  useColorScheme,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import * as FileSystem from 'expo-file-system';
import { DraftImage } from '../../../types/draft';

// PinturaEditor component import
import PinturaEditor from '@pqina/react-native-pintura';

// Pintura imports
import {
  createMarkupEditorToolStyle,
  createMarkupEditorToolStyles,
} from '@pqina/pintura';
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

const PinturaEditorV2 = ({ route, navigation }: PhotoEditorProps) => {
  const insets = useSafeAreaInsets();
  const {
    uri,
    theme: propTheme,
    utils: customUtils,
    quickMode,
    presetStyle,
    AIenhanced,
    editorFailedCallback,
    location,
    taggedUsers,
    onComplete,
  } = route.params;

  // State management
  const systemTheme = useColorScheme();
  const activeTheme = propTheme || systemTheme || 'light';
  const [imageData, setImageData] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditorMounted, setIsEditorMounted] = useState(false);

  // Editor ref - used to access editor methods
  const editorRef = useRef(null);

  // Set default tools based on mode
  const editorUtils =
    customUtils ||
    (quickMode
      ? ['crop', 'filter']
      : ['crop', 'filter', 'finetune', 'redact', 'decorate', 'sticker']);

  // Load the image data on component mount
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
        console.log('[PinturaEditorV2] Loading image from URI:', uri);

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
          setImageData(`data:image/jpeg;base64,${base64}`);
          setIsLoading(false);
          console.log('[PinturaEditorV2] Image loaded successfully');
        }
      } catch (error) {
        console.error('[PinturaEditorV2] Error loading image:', error);
        if (isMounted) {
          setError(
            `Failed to load image: ${error instanceof Error ? error.message : String(error)}`
          );
          setIsLoading(false);

          if (editorFailedCallback) {
            editorFailedCallback();
          }
        }
      }
    };

    loadImage();

    // Setup a safety timeout to ensure we detect initialization failures
    const safetyTimeout = setTimeout(() => {
      if (isMounted && isLoading && !imageData) {
        console.warn(
          '[PinturaEditorV2] Safety timeout triggered - editor might be hung'
        );
        if (editorFailedCallback) {
          editorFailedCallback();
        }
      }
    }, 15000); // 15 seconds

    // This function runs when the component unmounts
    return () => {
      isMounted = false;
      clearTimeout(safetyTimeout);

      // Clear image data on unmount
      setImageData(undefined);
      setIsEditorMounted(false);

      console.log(
        '[PinturaEditorV2] Component unmounting, cleaning up resources'
      );
    };
  }, [uri, editorFailedCallback, isLoading, imageData]);

  // Safe function to handle editor actions - with proper ref checks
  const handleEditorUndo = useCallback(() => {
    if (editorRef.current) {
      try {
        // @ts-ignore - Access editor methods through ref
        editorRef.current.editor?.history?.undo();
      } catch (error) {
        console.error(
          '[PinturaEditorV2] Error accessing editor functions:',
          error
        );
      }
    } else {
      console.warn('[PinturaEditorV2] Editor ref not available yet');
    }
  }, []);

  // Process image when editor completes
  const handleEditorProcess = useCallback(
    async ({ dest, imageState }: { dest: string; imageState: any }) => {
      if (!dest) {
        console.error(
          '[PinturaEditorV2] Missing destination in process callback'
        );
        return;
      }

      try {
        console.log(
          '[PinturaEditorV2] Processing with image state:',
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

        // Try to process the image for higher quality if AIenhanced is enabled
        let processedUri = dest;
        if (AIenhanced) {
          try {
            const { preprocessImage } = await import(
              '../../../utils/enhancedImageUtils'
            );
            processedUri = await preprocessImage(dest);
            console.log(
              '[PinturaEditorV2] Successfully preprocessed image for higher quality'
            );
          } catch (processingError) {
            console.error(
              '[PinturaEditorV2] Image preprocessing failed:',
              processingError
            );
            // Continue with original image if preprocessing fails
          }
        }

        // Create a DraftImage with the current state
        const draftImage: DraftImage = {
          uri: processedUri,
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

        router.push('/(app)/(stacks)/(main)/post-review', {
          images: [draftImage],
          caption: '',
          location: location || '',
          taggedUsers: taggedUsers || '',
        });
        // Navigate to PostReview screen with the processed image
        // navigation.navigate('PostReview', {
        //   images: [draftImage],
        //   caption: '',
        //   location: location || '',
        //   taggedUsers: taggedUsers || '',
        // });

        // Call the onComplete callback if provided
        if (onComplete) {
          onComplete(processedUri);
        }
      } catch (error) {
        console.error('[PinturaEditorV2] Error processing image:', error);
        setError(
          `Error processing image: ${error instanceof Error ? error.message : String(error)}`
        );

        if (editorFailedCallback) {
          editorFailedCallback();
        }
      }
    },
    [
      navigation,
      location,
      taggedUsers,
      onComplete,
      editorFailedCallback,
      AIenhanced,
    ]
  );

  // Handle editor component load errors
  const handleEditorLoadError = useCallback(
    (err: Error) => {
      console.error('[PinturaEditorV2] Editor load error:', err);
      setError('Failed to load editor');

      if (editorFailedCallback) {
        editorFailedCallback();
      }
    },
    [editorFailedCallback]
  );

  // Handle editor component load success
  const handleEditorLoad = useCallback(
    ({ size }: { size: { width: number; height: number } }) => {
      console.log('[PinturaEditorV2] Editor loaded, image size:', size);
      setIsEditorMounted(true);
    },
    []
  );

  // Handle editor close event
  const handleEditorClose = useCallback(() => {
    console.log('[PinturaEditorV2] Editor closed');
    navigation.goBack();
  }, [navigation]);

  // Error state
  if (error) {
    return (
      <View
        style={[
          styles.container,
          styles.centered,
          { backgroundColor: activethemeMode === 'dark' ? '#111' : '#fff' },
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
            color: activethemeMode === 'dark' ? '#fff' : '#000',
            fontSize: 16,
            marginTop: 20,
            padding: 10,
            textDecorationLine: 'underline',
          }}
          onPress={() => navigation.goBack()}
        >
          Go Back
        </Text>
      </View>
    );
  }

  // Loading state
  if (isLoading || !imageData) {
    return (
      <View
        style={[
          styles.container,
          styles.centered,
          { backgroundColor: activethemeMode === 'dark' ? '#111' : '#fff' },
        ]}
      >
        <ActivityIndicator size="large" color="#ae52e4" />
        <Text
          style={{
            color: activethemeMode === 'dark' ? '#fff' : '#000',
            marginTop: 20,
          }}
        >
          Loading editor...
        </Text>
      </View>
    );
  }

  // Render the editor
  return (
    <View style={styles.container}>
      <PinturaEditor
        // Modified to use ref={editorRef} instead of editorRef={editorRef}
        ref={editorRef}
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
            --color-background: ${activethemeMode === 'dark' ? '17, 17, 17' : '255, 255, 255'};
            --color-foreground: ${activethemeMode === 'dark' ? '255, 255, 255' : '0, 0, 0'};
            --color-primary: 236, 72, 153;
            --color-secondary: ${activethemeMode === 'dark' ? '75, 85, 99' : '156, 163, 175'};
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
            background: ${activethemeMode === 'dark' ? 'rgb(17, 17, 17)' : 'rgb(255, 255, 255)'} !important;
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
            background: ${activethemeMode === 'dark' ? 'rgba(17, 17, 17, 0.95)' : 'rgba(255, 255, 255, 0.95)'} !important;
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
            color: ${activethemeMode === 'dark' ? 'white' : 'black'} !important;
            background: ${activethemeMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'} !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            font-size: 16px !important;
            font-weight: 500 !important;
          }

          /* Cancel button hover state */
          .pintura-editor .pintura-editor-navigation button:first-child:hover {
            background: ${activethemeMode === 'dark' ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.1)'} !important;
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
            color: ${activethemeMode === 'dark' ? 'rgb(255, 255, 255)' : 'rgb(0, 0, 0)'} !important;
            background: ${activethemeMode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'} !important;
          }

          .pintura-editor button:hover {
            background: ${activethemeMode === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.1)'} !important;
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
        onLoaderror={handleEditorLoadError}
        onLoad={handleEditorLoad}
        onClose={handleEditorClose}
        onProcess={handleEditorProcess}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  editor: {
    width: '100%',
    height: '100%',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default PinturaEditorV2;

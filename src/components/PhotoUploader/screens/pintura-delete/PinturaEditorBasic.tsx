import React, { useState, useEffect, useCallback } from 'react';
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

import * as FileSystem from 'expo-file-system';

// Import Pintura components
import PinturaEditor from '@pqina/react-native-pintura';
import {
  createMarkupEditorToolStyle,
  createMarkupEditorToolStyles,
} from '@pqina/pintura';
import { router, useLocalSearchParams } from 'expo-router';

const ASPECT_RATIOS = {
  PORTRAIT: 4 / 5,
  LANDSCAPE: 16 / 9,
  STORY: 9 / 16,
};

const PinturaEditorBasic = ({}) => {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const {
    uri,
    theme: propTheme,
    utils: customUtils,
    quickMode,
    AIenhanced,
    editorFailedCallback,
    location = '',
    taggedUsers = '',
    onComplete,
  } = params;

  // State management
  const systemTheme = useColorScheme();
  const activeTheme = propTheme || systemTheme || 'light';
  const [imageData, setImageData] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        console.log('[PinturaEditorBasic] Loading image from URI:', uri);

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
          console.log('[PinturaEditorBasic] Image loaded successfully');
        }
      } catch (error) {
        console.error('[PinturaEditorBasic] Error loading image:', error);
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
          '[PinturaEditorBasic] Safety timeout triggered - editor might be hung'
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
      setImageData(undefined);
      console.log(
        '[PinturaEditorBasic] Component unmounting, cleaning up resources'
      );
    };
  }, [uri, editorFailedCallback, isLoading, imageData]);

  // Handle editor component load errors
  const handleEditorLoadError = useCallback(
    (err: Error) => {
      console.error('[PinturaEditorBasic] Editor load error:', err);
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
      console.log('[PinturaEditorBasic] Editor loaded, image size:', size);
    },
    []
  );

  // Handle editor close event
  const handleEditorClose = useCallback(() => {
    console.log('[PinturaEditorBasic] Editor closed');
    router.back();
  }, []);

  // Process image when editor completes
  const handleEditorProcess = useCallback(
    async ({ dest, imageState }: { dest: string; imageState: any }) => {
      if (!dest) {
        console.error(
          '[PinturaEditorBasic] Missing destination in process callback'
        );
        return;
      }

      try {
        console.log(
          '[PinturaEditorBasic] Processing with image state:',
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
              '[PinturaEditorBasic] Successfully preprocessed image for higher quality'
            );
          } catch (processingError) {
            console.error(
              '[PinturaEditorBasic] Image preprocessing failed:',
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
          location: location,
          taggedUsers: taggedUsers,
        });

        // Navigate to PostReview screen with the processed image
        // navigation.navigate('PostReview', {
        //   images: [draftImage],
        //   caption: '',
        //   location: location,
        //   taggedUsers: taggedUsers,
        // });

        // Call the onComplete callback if provided
        if (onComplete) {
          onComplete(processedUri);
        }
      } catch (error) {
        console.error('[PinturaEditorBasic] Error processing image:', error);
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
          onPress={() => router.back()}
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

  // Render the editor with a simpler approach that matches the example repo
  return (
    <View style={styles.container}>
      <PinturaEditor
        style={styles.editor}
        styleRules={`
          .pintura-editor {
            --color-background: ${activethemeMode === 'dark' ? '17, 17, 17' : '255, 255, 255'};
            --color-foreground: ${activethemeMode === 'dark' ? '255, 255, 255' : '0, 0, 0'};
            --color-primary: 236, 72, 153;
            --editor-button-cancel-label: 'Cancel';
            --editor-button-confirm-label: 'Next';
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

export default PinturaEditorBasic;

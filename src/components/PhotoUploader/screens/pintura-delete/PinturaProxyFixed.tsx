import React, { useState, useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import * as FileSystem from 'expo-file-system';
import { DraftImage } from '../../../types/draft';
import { router } from 'expo-router';

// Import directly, no dynamic loading
import PinturaEditor from '@pqina/react-native-pintura';

type PinturaProxyFixedProps = NativeStackScreenProps<
  MainStackParamList,
  'PhotoEditor'
>;

const ASPECT_RATIOS = {
  PORTRAIT: 4 / 5,
  LANDSCAPE: 16 / 9,
  STORY: 9 / 16,
};

const PinturaProxyFixed = ({ route, navigation }: PinturaProxyFixedProps) => {
  const {
    uri,
    theme = 'light',
    utils: customUtils,
    quickMode,
    AIenhanced,
    editorFailedCallback,
    location = '',
    taggedUsers = '',
    onComplete,
  } = route.params;

  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Set default tools based on mode
  const editorUtils =
    customUtils ||
    (quickMode
      ? ['crop', 'filter']
      : ['crop', 'filter', 'finetune', 'redact', 'decorate', 'sticker']);

  // Load the image data only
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
        console.log('[PinturaProxyFixed] Loading image from URI:', uri);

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
          setImageBase64(`data:image/jpeg;base64,${base64}`);
          setIsLoading(false);
          console.log('[PinturaProxyFixed] Image loaded successfully');
        }
      } catch (error) {
        console.error('[PinturaProxyFixed] Error loading image:', error);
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

    return () => {
      isMounted = false;
      console.log('[PinturaProxyFixed] Component unmounting');
    };
  }, [uri, editorFailedCallback]);

  // Process image when editor completes
  const handleEditorProcess = async ({
    dest,
    imageState,
  }: {
    dest: string;
    imageState: any;
  }) => {
    if (!dest) {
      console.error(
        '[PinturaProxyFixed] Missing destination in process callback'
      );
      return;
    }

    try {
      console.log('[PinturaProxyFixed] Processing image');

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
          const { preprocessImage } = await import(
            '../../../utils/enhancedImageUtils'
          );
          processedUri = await preprocessImage(dest);
          console.log(
            '[PinturaProxyFixed] Successfully preprocessed image for higher quality'
          );
        } catch (processingError) {
          console.error(
            '[PinturaProxyFixed] Image preprocessing failed:',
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
      console.error('[PinturaProxyFixed] Error processing image:', error);

      if (editorFailedCallback) {
        editorFailedCallback();
      }
    }
  };

  // Handle editor component load errors
  const handleEditorLoadError = (err: Error) => {
    console.error('[PinturaProxyFixed] Editor load error:', err);
    setError('Failed to load editor');

    if (editorFailedCallback) {
      editorFailedCallback();
    }
  };

  // Handle editor component load success
  const handleEditorLoad = ({
    size,
  }: {
    size: { width: number; height: number };
  }) => {
    console.log('[PinturaProxyFixed] Editor loaded, image size:', size);
  };

  // Handle editor close event
  const handleEditorClose = () => {
    console.log('[PinturaProxyFixed] Editor closed');
    navigation.goBack();
  };

  // Error state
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
          onPress={() => navigation.goBack()}
        >
          Go Back
        </Text>
      </View>
    );
  }

  // Loading state
  if (isLoading || !imageBase64) {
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

  // Render the editor with the exact structure from the example - no refs, no nested components
  return (
    <View style={styles.container}>
      <PinturaEditor
        style={styles.editor}
        styleRules={`
          .pintura-editor {
            --color-background: ${themeMode === 'dark' ? '17, 17, 17' : '255, 255, 255'};
            --color-foreground: ${themeMode === 'dark' ? '255, 255, 255' : '0, 0, 0'};
            --color-primary: 236, 72, 153;
            --editor-button-cancel-label: 'Cancel';
            --editor-button-confirm-label: 'Next';
          }
        `}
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
        src={imageBase64}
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

export default PinturaProxyFixed;

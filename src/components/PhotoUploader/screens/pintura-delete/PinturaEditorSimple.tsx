import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import * as FileSystem from 'expo-file-system';
import { DraftImage } from '../../../types/draft';

// Import the editor component directly
import PinturaEditorComponent from '@pqina/react-native-pintura';
import { router } from 'expo-router';

type PinturaEditorSimpleProps = NativeStackScreenProps<
  MainStackParamList,
  'PhotoEditor'
>;

const ASPECT_RATIOS = {
  PORTRAIT: 4 / 5,
  LANDSCAPE: 16 / 9,
  STORY: 9 / 16,
};

const PinturaEditorSimple = ({
  route,
  navigation,
}: PinturaEditorSimpleProps) => {
  const { uri, theme = 'light', utils, editorFailedCallback } = route.params;
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load image on mount
  useEffect(() => {
    let isMounted = true;
    const loadImage = async () => {
      try {
        if (!uri) {
          throw new Error('No image URI provided');
        }

        console.log('[PinturaEditorSimple] Loading image from URI:', uri);

        // Read image as base64
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        if (isMounted) {
          setImageBase64(`data:image/jpeg;base64,${base64}`);
          setIsLoading(false);
        }
      } catch (error) {
        console.error('[PinturaEditorSimple] Error loading image:', error);
        if (isMounted) {
          setError(
            `Failed to load image: ${error instanceof Error ? error.message : String(error)}`
          );
          setIsLoading(false);

          // Call failure callback
          if (editorFailedCallback) {
            editorFailedCallback();
          }
        }
      }
    };

    loadImage();

    // Handle hardware back button
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        navigation.goBack();
        return true;
      }
    );

    return () => {
      isMounted = false;
      backHandler.remove();
    };
  }, [uri, editorFailedCallback, navigation]);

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
          Loading Image Editor...
        </Text>
      </View>
    );
  }

  // Render the editor when everything is ready
  return (
    <View style={styles.container}>
      {/* No nested conditional rendering, no refs */}
      <PinturaEditorComponent
        src={imageBase64}
        utils={utils || ['crop', 'filter', 'finetune']}
        styleRules={`
          .pintura-editor {
            --color-background: ${themeMode === 'dark' ? '17, 17, 17' : '255, 255, 255'};
            --color-foreground: ${themeMode === 'dark' ? '255, 255, 255' : '0, 0, 0'};
          }
        `}
        imageCropAspectRatio={ASPECT_RATIOS.PORTRAIT}
        cropSelectPresetOptions={[
          [ASPECT_RATIOS.PORTRAIT, 'Portrait'],
          [ASPECT_RATIOS.LANDSCAPE, 'Landscape'],
          [ASPECT_RATIOS.STORY, 'Story'],
        ]}
        onLoaderror={(err: Error) => {
          console.error('[PinturaEditorSimple] Editor load error:', err);
          if (editorFailedCallback) {
            editorFailedCallback();
          }
        }}
        onClose={() => {
          navigation.goBack();
        }}
        onProcess={async ({
          dest,
          imageState,
        }: {
          dest: string;
          imageState: any;
        }) => {
          try {
            if (!dest) {
              console.error(
                '[PinturaEditorSimple] Missing destination in process callback'
              );
              return;
            }

            // Get aspect ratio
            const cropAspectRatio = imageState?.crop?.aspectRatio;
            let aspectRatioString = '4:5'; // Default
            if (cropAspectRatio === ASPECT_RATIOS.LANDSCAPE)
              aspectRatioString = '16:9';
            else if (cropAspectRatio === ASPECT_RATIOS.STORY)
              aspectRatioString = '9:16';

            // Create draft image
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

            // Navigate to review screen
            router.push('/(app)/(stacks)/(main)/post-review', {
              images: [draftImage],
              caption: '',
              location: route.params.location || '',
              taggedUsers: route.params.taggedUsers || '',
            });
            // navigation.navigate('PostReview', {
            //   images: [draftImage],
            //   caption: '',
            //   location: route.params.location || '',
            //   taggedUsers: route.params.taggedUsers || '',
            // });

            // Call onComplete if provided
            if (route.params.onComplete) {
              route.params.onComplete(dest);
            }

            // Return a promise to satisfy TypeScript
            return Promise.resolve();
          } catch (error) {
            console.error(
              '[PinturaEditorSimple] Error in process callback:',
              error
            );
            if (editorFailedCallback) {
              editorFailedCallback();
            }
            // Return a rejected promise on error
            return Promise.reject(error);
          }
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default PinturaEditorSimple;

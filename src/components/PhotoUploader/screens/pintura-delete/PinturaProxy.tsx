import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import * as FileSystem from 'expo-file-system';
import { DraftImage } from '../../../types/draft';
import { router } from 'expo-router';

// SafeView is a wrapper component that doesn't use refs
const SafeView: React.FC<{
  children: React.ReactNode;
  style?: any;
  onLayout?: (event: any) => void;
}> = ({ children, style, onLayout }) => {
  return (
    <View style={style} onLayout={onLayout}>
      {children}
    </View>
  );
};

type PinturaProxyProps = NativeStackScreenProps<
  MainStackParamList,
  'PhotoEditor'
>;

const PinturaProxy = ({ route, navigation }: PinturaProxyProps) => {
  const { uri, theme, editorFailedCallback } = route.params;
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editorReady, setEditorReady] = useState(false);
  const [PinturaEditor, setPinturaEditor] = useState<any>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);

  // Load the Pintura editor with a safe import
  useEffect(() => {
    let isMounted = true;

    const loadEditor = async () => {
      try {
        setIsLoading(true);
        console.log('[PinturaProxy] Dynamically importing editor...');

        // Import with timeout protection
        const importTimeout = setTimeout(() => {
          if (isMounted) {
            console.warn('[PinturaProxy] Editor import timeout');
            if (editorFailedCallback) {
              editorFailedCallback();
            }
          }
        }, 10000);

        // Use dynamic import with a slight delay to avoid race conditions
        setTimeout(async () => {
          try {
            // Import editor dynamically
            const { default: EditorComponent } = await import(
              '@pqina/react-native-pintura'
            );
            clearTimeout(importTimeout);

            if (isMounted) {
              console.log('[PinturaProxy] Editor imported successfully');
              setPinturaEditor(() => EditorComponent); // Use function form to avoid reference issues
              setEditorReady(true);
            }
          } catch (error) {
            console.error(
              '[PinturaProxy] Failed to import Pintura editor:',
              error
            );
            if (isMounted) {
              setError('Failed to load editor component');
              if (editorFailedCallback) {
                editorFailedCallback();
              }
            }
          } finally {
            if (isMounted) {
              setIsLoading(false);
            }
          }
        }, 1000);
      } catch (error) {
        console.error('[PinturaProxy] Editor initialization error:', error);
        if (isMounted) {
          setError('Failed to initialize editor');
          if (editorFailedCallback) {
            editorFailedCallback();
          }
        }
      }
    };

    loadEditor();

    return () => {
      isMounted = false;
    };
  }, [editorFailedCallback]);

  // Load image data separately
  useEffect(() => {
    let isMounted = true;

    const loadImage = async () => {
      if (!uri) {
        setError('No image URI provided');
        return;
      }

      try {
        // Check if file exists
        const fileInfo = await FileSystem.getInfoAsync(uri);
        if (!fileInfo.exists) {
          throw new Error('Image file not found');
        }

        // Read image as base64
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        if (!base64) {
          throw new Error('Failed to read image data');
        }

        if (isMounted) {
          console.log('[PinturaProxy] Image loaded successfully');
          setImageBase64(`data:image/jpeg;base64,${base64}`);
        }
      } catch (error) {
        console.error('[PinturaProxy] Failed to load image:', error);
        if (isMounted) {
          setError('Failed to load image');
          if (editorFailedCallback) {
            editorFailedCallback();
          }
        }
      }
    };

    loadImage();

    return () => {
      isMounted = false;
    };
  }, [uri, editorFailedCallback]);

  // Error state UI
  if (error) {
    return (
      <View
        style={[
          styles.container,
          styles.centered,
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

  // Loading state UI
  if (isLoading || !editorReady || !imageBase64) {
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
            marginTop: 16,
          }}
        >
          {isLoading
            ? 'Loading editor...'
            : !imageBase64
              ? 'Loading image...'
              : 'Preparing editor...'}
        </Text>
      </View>
    );
  }

  // Safely render the editor when everything is ready
  return (
    <SafeView style={styles.container}>
      <SafeView style={styles.editorContainer}>
        <PinturaEditor
          // Basic properties only to minimize potential issues
          src={imageBase64}
          utils={route.params.utils || ['crop', 'filter', 'finetune']}
          onClose={() => navigation.goBack()}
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
                  '[PinturaProxy] Missing destination in process callback'
                );
                return;
              }

              // Create a basic draft image
              const draftImage: DraftImage = {
                uri: dest,
                order: 0,
                aspectRatio: '4:5',
                scale: 1,
                translateY: 0,
                filter: imageState?.filter?.id || 'normal',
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

              router.push('/(app)/(stacks)/(main)/post-review', {
                images: [draftImage],
                caption: '',
                location: route.params.location || '',
                taggedUsers: route.params.taggedUsers || '',
              });
              // Navigate to review screen
              // navigation.navigate('PostReview', {
              //   images: [draftImage],
              //   caption: '',
              //   location: route.params.location || '',
              //   taggedUsers: route.params.taggedUsers || '',
              // });

              // Call onComplete callback if provided
              if (route.params.onComplete) {
                route.params.onComplete(dest);
              }
            } catch (error) {
              console.error('[PinturaProxy] Error in process callback:', error);
              if (editorFailedCallback) {
                editorFailedCallback();
              }
            }
          }}
          onLoaderror={() => {
            console.error('[PinturaProxy] Editor load error');
            if (editorFailedCallback) {
              editorFailedCallback();
            }
          }}
        />
      </SafeView>
    </SafeView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  editorContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});

export default PinturaProxy;

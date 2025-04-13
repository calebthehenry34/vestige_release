import React, { useCallback, useEffect, useState, useRef } from 'react';
import { View, StyleSheet, ActivityIndicator, Dimensions, Text } from 'react-native';
import { Surface } from 'gl-react-native';
import { Node } from 'gl-react';
import { MediaItem, MediaAdjustments } from '../../utils/types';
import { shaders } from '../../utils/glProcessing';
import { GLSurface } from '../../../../components/PhotoUploader/components/GLSurface';
import { useGL } from '../../../../components/PhotoUploader/context/GLContext';

interface MediaPreviewProps {
  item: MediaItem;
  adjustments: MediaAdjustments;
  onLoad?: () => void;
}

export const MediaPreview: React.FC<MediaPreviewProps> = ({ item, adjustments, onLoad }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    calculateDimensions();
  }, [item]);

  const calculateDimensions = useCallback(() => {
    const screenWidth = Dimensions.get('window').width;
    const screenHeight = Dimensions.get('window').height * 0.5; // Use half screen height for preview

    if (item.width && item.height) {
      const aspectRatio = item.width / item.height;
      let width = screenWidth;
      let height = screenWidth / aspectRatio;

      if (height > screenHeight) {
        height = screenHeight;
        width = screenHeight * aspectRatio;
      }

      setDimensions({ width, height });
    } else {
      setDimensions({ width: screenWidth, height: screenHeight });
    }
  }, [item]);

  const handleLoad = useCallback(() => {
    setLoading(false);
    onLoad?.();
  }, [onLoad]);

  const handleError = useCallback((err: Error) => {
    setLoading(false);
    setError(err.message);
  }, []);

  const renderContent = () => {
    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Error loading media: {error}</Text>
        </View>
      );
    }

    const surfaceProps = {
      width: dimensions.width,
      height: dimensions.height,
      pixelRatio: 1,
      preload: true,
      onLoad: handleLoad,
    };

    const { isReady } = useGL();
    
    if (!isReady) {
      return (
        <View style={[styles.surfaceContainer, { width: dimensions.width, height: dimensions.height }]}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Initializing editor...</Text>
          </View>
        </View>
      );
    }

    return (
      <View style={[styles.surfaceContainer, { width: dimensions.width, height: dimensions.height }]}>
        <GLSurface style={{ width: dimensions.width, height: dimensions.height }}>
          <Node
            shader={shaders.adjustments}
            uniforms={{
              t: { uri: item.uri },
              brightness: adjustments.brightness,
              contrast: adjustments.contrast,
              saturation: adjustments.saturation,
              temperature: adjustments.temperature,
              tint: adjustments.tint,
              highlights: adjustments.highlights,
              shadows: adjustments.shadows,
              sharpness: adjustments.sharpness,
              vignette: adjustments.vignette,
            }}
          />
        </GLSurface>
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {renderContent()}
    </View>
  );
};

const styles = StyleSheet.create({
  loadingText: {
    color: '#fff',
    marginTop: 10,
    fontSize: 14,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  surfaceContainer: {
    backgroundColor: '#111',
    overflow: 'hidden',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#FF3B30',
    textAlign: 'center',
    fontSize: 16,
  },
});

import React, { useState, useCallback } from 'react';
import { Surface } from 'gl-react-expo';
import { Image } from 'gl-react-image';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { ImageShader } from './ImageShader';
import { InstagramFilter } from './filters/InstagramFilters';

interface GLImageProps {
  uri: string;
  width: number;
  height: number;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  filter?: 'brannan' | 'valencia' | 'none';
}

const GLImage: React.FC<GLImageProps> = ({
  uri,
  width,
  height,
  brightness = 1.0,
  contrast = 1.0,
  saturation = 1.0,
  filter = 'none'
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const handleLoad = useCallback(() => setIsLoading(false), []);

  return (
    <View style={styles.container}>
      <Surface style={{ width, height }}>
        <InstagramFilter filter={filter}>
          <ImageShader
            brightness={brightness}
            contrast={contrast}
            saturation={saturation}
          >
            <Image
              source={{ uri }}
              resizeMode="contain"
              onLoad={handleLoad}
            />
          </ImageShader>
        </InstagramFilter>
      </Surface>
      {isLoading && (
        <View style={[styles.loadingContainer, { width, height }]}>
          <ActivityIndicator size="large" color="#ae52e4" />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#111',
  },
});

export default GLImage;

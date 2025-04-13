import React, { useState, useEffect } from 'react';
import { Image, ImageURISource, View, StyleSheet, ImageStyle, ViewStyle, StyleProp, Dimensions, ImageProps } from 'react-native';

interface AutoScaleImageProps extends Omit<ImageProps, 'source' | 'style'> {
  source: number | ImageURISource;
  width?: number;
  height?: number;
  style?: StyleProp<ImageStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  maxWidth?: number;
  maxHeight?: number;
}

/**
 * AutoScaleImage - A custom component that automatically scales images while maintaining aspect ratio
 * 
 * This component is compatible with React 18.3.1 and doesn't rely on outdated dependencies.
 * It acts as a replacement for react-native-auto-scale-image or react-native-scalable-image.
 * 
 * @param source - The image source (required)
 * @param width - Desired width of the image
 * @param height - Desired height of the image
 * @param style - Additional style for the image
 * @param containerStyle - Style for the container View
 * @param maxWidth - Maximum width constraint
 * @param maxHeight - Maximum height constraint
 * @param props - Any other Image props
 */
const AutoScaleImage: React.FC<AutoScaleImageProps> = ({
  source,
  width,
  height,
  style,
  containerStyle,
  maxWidth = Dimensions.get('window').width,
  maxHeight,
  ...props
}) => {
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [scaledSize, setScaledSize] = useState({ width: 0, height: 0 });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (typeof source === 'number') {
      // Handle require('./image.png')
      const { width: w, height: h } = Image.resolveAssetSource(source);
      calculateSize(w, h);
    } else if (typeof source === 'object' && 'uri' in source && source.uri) {
      // Handle { uri: 'https://...' }
      if ('width' in source && 'height' in source && source.width && source.height) {
        calculateSize(source.width, source.height);
      } else {
        // Get image dimensions from remote URI
        Image.getSize(
          source.uri,
          (w, h) => calculateSize(w, h),
          () => setIsLoading(false)
        );
      }
    }
  }, [source, width, height, maxWidth, maxHeight]);

  const calculateSize = (originalWidth: number, originalHeight: number) => {
    setImageSize({ width: originalWidth, height: originalHeight });

    let newWidth = width || originalWidth;
    let newHeight = height || originalHeight;

    // If only width is specified, calculate height based on aspect ratio
    if (width && !height) {
      newHeight = (originalHeight / originalWidth) * width;
    } 
    // If only height is specified, calculate width based on aspect ratio
    else if (height && !width) {
      newWidth = (originalWidth / originalHeight) * height;
    }

    // Apply max constraints
    if (maxWidth && newWidth > maxWidth) {
      newWidth = maxWidth;
      newHeight = (originalHeight / originalWidth) * maxWidth;
    }

    if (maxHeight && newHeight > maxHeight) {
      const aspectRatio = originalWidth / originalHeight;
      newHeight = maxHeight;
      newWidth = aspectRatio * maxHeight;
    }

    setScaledSize({ width: newWidth, height: newHeight });
    setIsLoading(false);
  };

  // Skip rendering until we have dimensions
  if (isLoading || (scaledSize.width === 0 && scaledSize.height === 0)) {
    return <View style={[styles.container, containerStyle]} />;
  }

  return (
    <View style={[styles.container, containerStyle]}>
      <Image
        source={source}
        style={[
          {
            width: scaledSize.width,
            height: scaledSize.height,
          },
          style,
        ]}
        {...props}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default AutoScaleImage;

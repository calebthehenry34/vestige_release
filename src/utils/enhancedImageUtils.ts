import { Platform, Image, ImageSourcePropType } from 'react-native';
import { MediaItem } from '../types/post';
import * as FileSystem from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImageManipulator from 'expo-image-manipulator';
import { getApiUrl, getImageUrl } from '../config/config';

// Define the standard aspect ratios supported by the platform
export const SUPPORTED_ASPECT_RATIOS = {
  LANDSCAPE_WIDESCREEN: 16 / 9, // 16:9
  PORTRAIT_WIDESCREEN: 9 / 16, // 9:16
  PORTRAIT_CLASSIC: 4 / 5, // 4:5
  PORTRAIT_TALL: 7 / 12, // 7:12
};

// Format for display purposes
export const SUPPORTED_ASPECT_RATIOS_DISPLAY = {
  LANDSCAPE_WIDESCREEN: '16:9',
  PORTRAIT_WIDESCREEN: '9:16',
  PORTRAIT_CLASSIC: '4:5',
  PORTRAIT_TALL: '7:12',
};

// Import our enhanced image service
import {
  enhancedImageService,
  loadImage,
  prefetchImages as servicePrefetchImages,
  getImageDimensions,
  ImagePriority,
  ImageType,
} from './EnhancedImageService';

// Import necessary config values and the helper
import config, { getImageUrl as configGetImageUrl } from '../config/config';

// Re-export ImagePriority
export { ImagePriority };

// Default avatar - same as in the original imageUtils.ts
export const DEFAULT_AVATAR = require('../../assets/default-avatar.png');

export const getDefaultAvatar = (): any => {
  return DEFAULT_AVATAR;
};

// Function to get the best URL from a MediaItem (prioritizing highest quality)
const getBestMediaUrl = (mediaItem: MediaItem): string => {
  // For videos, prioritize the video URL within variants
  if (mediaItem.type === 'video') {
    const originalVideo = mediaItem.variants?.original?.urls?.video;
    if (originalVideo) return getImageUrl(originalVideo); // Use getImageUrl to handle potential keys/full URLs

    // Fallback check for older structure (if needed)
    if (mediaItem.videoUrl) return getImageUrl(mediaItem.videoUrl);
  }

  // For images (or if video URL wasn't found)
  if (mediaItem.variants) {
    const originalJpeg = mediaItem.variants?.original?.urls?.jpeg;
    if (originalJpeg) return getImageUrl(originalJpeg);
    const originalWebp = mediaItem.variants?.original?.urls?.webp;
    if (originalWebp) return getImageUrl(originalWebp);
    const mediumJpeg = mediaItem.variants?.medium?.urls?.jpeg;
    if (mediumJpeg) return getImageUrl(mediumJpeg);
    // Add checks for other variants (e.g., thumbnail) if needed as fallbacks
  }

  // Fallback to top-level url if no variants match
  if (mediaItem.url) {
    return getImageUrl(mediaItem.url);
  }

  console.warn(
    '[getBestMediaUrl] No suitable URL found for media item:',
    mediaItem
  );
  return ''; // Return empty if no URL found
};

/**
 * Get the media URL for a media item or string URL
 */
export function getMediaUrl(mediaItem: MediaItem): string;
export function getMediaUrl(url: string): string;
export function getMediaUrl(input: MediaItem | string): string {
  try {
    // Handle string input (URL or key)
    if (typeof input === 'string') {
      if (!input) {
        console.log('[getMediaUrl] Received empty string input.');
        return '';
      }

      // Check if it's a data URI (base64)
      if (input.startsWith('data:')) {
        console.log('[getMediaUrl] Input is a data URI, returning directly.');
        return input;
      }

      // Check if it's a full HTTP/HTTPS URL
      if (input.startsWith('http://') || input.startsWith('https://')) {
        // Check if it's an S3 URL from our bucket that should be converted to CloudFront
        const s3Pattern = new RegExp(
          `https://${config.S3_BUCKET}\\.s3\\.[^./]+\\.amazonaws\\.com/`
        );
        const isConvertibleS3Url =
          config.CLOUDFRONT_URL && s3Pattern.test(input);

        if (isConvertibleS3Url) {
          try {
            const url = new URL(input);
            const key = url.pathname.replace(/^\//, ''); // Extract the object key
            console.log(
              `[getMediaUrl] Detected S3 URL (${input}), converting to CloudFront using key: ${key}`
            );
            // Use the config helper to get the proper CloudFront URL with params
            return configGetImageUrl(key);
          } catch (e) {
            console.warn(
              '[getMediaUrl] Failed to parse/convert S3 URL, returning original:',
              input,
              e
            );
            return input; // Fallback to the original S3 URL if conversion fails
          }
        } else {
          // If it's a full URL but not a convertible S3 URL, return it directly
          return input;
        }
      } else {
        // If it's not a full URL, assume it's a key and use the config helper
        console.log(
          `[getMediaUrl] Input is not a full URL, treating as key: ${input}`
        );
        return configGetImageUrl(input);
      }
    }
    // Handle MediaItem input
    else if (input && typeof input === 'object') {
      // If input is null or undefined (already checked by typeof string)
      if (!input) {
        console.log('[getMediaUrl] Received null/undefined MediaItem input.');
        return '';
      }
      // Get the best available URL from the MediaItem object
      console.log('[getMediaUrl] Input is MediaItem, getting best URL.');
      return getBestMediaUrl(input);
    }
    // Handle invalid input type
    else {
      console.warn(
        '[getMediaUrl] Received invalid input type:',
        typeof input,
        input
      );
      return '';
    }
  } catch (error) {
    console.error('[getMediaUrl] Unexpected error:', error, 'Input:', input);
    return ''; // Return empty string on any unexpected error
  }
}

/**
 * Preload an image and return its cached path
 */
export const preloadImage = async (
  uri: string | null | undefined,
  retries = 3
): Promise<string> => {
  if (!uri) {
    console.warn('[preloadImage] No URI provided');
    return '';
  }

  try {
    // Pass through local file URIs
    if (
      uri.startsWith('file://') ||
      uri.startsWith('assets-library://') ||
      uri.startsWith('content://') ||
      uri.startsWith('data:')
    ) {
      // For local files, just check if they exist and return the URI
      if (uri.startsWith('file://')) {
        const fileInfo = await FileSystem.getInfoAsync(uri);
        if (!fileInfo.exists) {
          console.warn('[preloadImage] Local file does not exist:', uri);
          return '';
        }
      }
      return uri;
    }

    // For remote URLs, use our enhanced image service
    return await loadImage(uri, {
      priority: ImagePriority.HIGH,
      forceReload: false,
    });
  } catch (error) {
    console.error('[preloadImage] Error:', uri, error);
    return '';
  }
};

/**
 * Preprocess an image before uploading - preserves maximum quality
 */
export const preprocessImage = async (uri: string): Promise<string> => {
  try {
    // Enhanced logging for debugging
    console.log('[preprocessImage] Processing input:', {
      uri,
      platform: Platform.OS,
      isFileUri: uri.startsWith('file://'),
      length: uri.length,
    });

    // Normalize URI based on platform
    let processedUri = uri;
    if (Platform.OS === 'ios' && uri.startsWith('file://')) {
      processedUri = uri.replace('file://', '');
    } else if (
      Platform.OS === 'android' &&
      !uri.startsWith('file://') &&
      !uri.startsWith('content://') &&
      !uri.startsWith('data:')
    ) {
      processedUri = `file://${uri}`;
    }

    // Check if file exists before processing
    if (
      processedUri.startsWith('file://') ||
      (Platform.OS === 'ios' && !processedUri.startsWith('data:'))
    ) {
      try {
        const checkUri =
          Platform.OS === 'ios' && !processedUri.startsWith('file://')
            ? `file://${processedUri}`
            : processedUri;

        const fileInfo = await FileSystem.getInfoAsync(checkUri);
        console.log('[preprocessImage] File check:', fileInfo);

        if (!fileInfo.exists) {
          console.error('[preprocessImage] File not found:', checkUri);
          throw new Error('Image file not found');
        }
      } catch (fileCheckErr) {
        console.warn('[preprocessImage] File check error:', fileCheckErr);
        // Continue despite error - the manipulator will throw a clearer error if file is inaccessible
      }
    }

    // Process image with absolute maximum quality settings
    // No compression, no metadata stripping
    const result = await manipulateAsync(
      processedUri,
      [], // No manipulations to preserve original image exactly
      {
        format: SaveFormat.JPEG,
        compress: 1.0, // Maximum quality - no compression at all
        base64: false,
        // Note: exif preservation is automatic when not explicitly removed
      }
    );

    // Get original and new file info for logging
    try {
      const originalInfo = await FileSystem.getInfoAsync(processedUri);
      const newInfo = await FileSystem.getInfoAsync(result.uri);
      const originalSize = originalInfo.exists
        ? (originalInfo as any).size || 0
        : 0;
      const newSize = newInfo.exists ? (newInfo as any).size || 0 : 0;
      console.log('[preprocessImage] File info comparison:', {
        original: originalSize,
        new: newSize,
        ratio: originalSize > 0 ? newSize / originalSize : 1,
      });
    } catch (sizeError) {
      console.warn(
        '[preprocessImage] Could not get file size info:',
        sizeError
      );
    }

    // Verify the result file exists and has content
    try {
      const resultInfo = await FileSystem.getInfoAsync(result.uri);
      if (!resultInfo.exists || ((resultInfo as any).size || 0) === 0) {
        console.error('[preprocessImage] Result file invalid:', resultInfo);
        throw new Error('Failed to process image - result file invalid');
      }
    } catch (verifyError) {
      console.warn('[preprocessImage] Result verification error:', verifyError);
    }

    console.log('[preprocessImage] Successfully processed:', {
      input: uri.substring(0, 50) + (uri.length > 50 ? '...' : ''),
      output:
        result.uri.substring(0, 50) + (result.uri.length > 50 ? '...' : ''),
    });

    return result.uri;
  } catch (error) {
    console.error('[preprocessImage] Processing error:', {
      error,
      message: error instanceof Error ? error.message : 'Unknown error',
      uri: uri.substring(0, 50) + (uri.length > 50 ? '...' : ''),
      platform: Platform.OS,
    });
    throw error;
  }
};

/**
 * Preprocess an image with a specific aspect ratio while preserving Pintura crop settings
 */
export const preprocessImageWithAspectRatio = async (
  uri: string,
  targetAspectRatio: number,
  maxDimension: number = 4096, // Increased from 2048 to support higher resolution
  onProgress?: (progress: number) => void
): Promise<string> => {
  try {
    onProgress?.(0.1);

    // Log the input parameters for debugging
    console.log('[preprocessImageWithAspectRatio] Inputs:', {
      uri: uri.substring(0, 50) + (uri.length > 50 ? '...' : ''),
      targetAspectRatio,
      maxDimension,
    });

    // First get accurate dimensions of the input image
    const dimensions = await getImageDimensions(uri);
    console.log(
      '[preprocessImageWithAspectRatio] Original dimensions:',
      dimensions
    );

    onProgress?.(0.2);

    // Check if the image metadata has Pintura crop information
    // This would typically be stored in EXIF data, but for our implementation
    // we'll assume Pintura already gave us the properly cropped image
    // and we just need to maintain the quality and aspect ratio

    // Normalize URI for platform differences
    let processedUri = uri;
    if (Platform.OS === 'ios' && uri.startsWith('file://')) {
      processedUri = uri.replace('file://', '');
    } else if (
      Platform.OS === 'android' &&
      !uri.startsWith('file://') &&
      !uri.startsWith('content://') &&
      !uri.startsWith('data:')
    ) {
      processedUri = `file://${uri}`;
    }

    // Calculate dimensions for resize operation while maintaining aspect ratio
    let { width, height } = dimensions;
    const imageRatio = width / height;
    let targetWidth = width;
    let targetHeight = height;

    onProgress?.(0.3);

    // Only resize if the image exceeds max dimensions, otherwise preserve original resolution
    if (width > maxDimension || height > maxDimension) {
      // Determine which dimension is limiting and scale accordingly
      const scale = maxDimension / Math.max(width, height);
      targetWidth = Math.round(width * scale);
      targetHeight = Math.round(height * scale);

      console.log('[preprocessImageWithAspectRatio] Resizing to:', {
        targetWidth,
        targetHeight,
        scale,
      });
    } else {
      console.log(
        '[preprocessImageWithAspectRatio] No resize needed, keeping original dimensions'
      );
    }

    // Perform high-quality resize if needed
    let resizedImageUri = processedUri;
    if (targetWidth !== width || targetHeight !== height) {
      const resizedImage = await manipulateAsync(
        processedUri,
        [{ resize: { width: targetWidth, height: targetHeight } }],
        {
          compress: 1.0, // No compression
          format: SaveFormat.JPEG,
          // Metadata preserved by default
        }
      );
      resizedImageUri = resizedImage.uri;
      onProgress?.(0.5);
    } else {
      onProgress?.(0.5);
    }

    // Now determine whether we need to crop to match the target aspect ratio
    // Only crop if the current aspect ratio is significantly different
    const ASPECT_RATIO_TOLERANCE = 0.02; // Allow 2% difference
    let finalImageUri = resizedImageUri;

    if (Math.abs(imageRatio - targetAspectRatio) > ASPECT_RATIO_TOLERANCE) {
      console.log(
        '[preprocessImageWithAspectRatio] Aspect ratio adjustment needed:',
        {
          current: imageRatio,
          target: targetAspectRatio,
          difference: Math.abs(imageRatio - targetAspectRatio),
        }
      );

      // Calculate crop dimensions to achieve target aspect ratio
      let cropWidth, cropHeight, cropX, cropY;

      if (imageRatio > targetAspectRatio) {
        // Image too wide - crop width
        cropHeight = targetHeight;
        cropWidth = targetHeight * targetAspectRatio;
        cropX = (targetWidth - cropWidth) / 2; // Center horizontally
        cropY = 0;
      } else {
        // Image too tall - crop height
        cropWidth = targetWidth;
        cropHeight = targetWidth / targetAspectRatio;
        cropX = 0;
        cropY = (targetHeight - cropHeight) / 2; // Center vertically
      }

      console.log('[preprocessImageWithAspectRatio] Cropping to:', {
        cropX,
        cropY,
        cropWidth,
        cropHeight,
      });

      // Ensure all crop values are definitely numbers (not undefined)
      const safeCropX = typeof cropX === 'number' ? cropX : 0;
      const safeCropY = typeof cropY === 'number' ? cropY : 0;
      const safeCropWidth =
        typeof cropWidth === 'number' ? cropWidth : targetWidth;
      const safeCropHeight =
        typeof cropHeight === 'number' ? cropHeight : targetHeight;

      // Perform precision cropping
      const croppedImage = await manipulateAsync(
        resizedImageUri,
        [
          {
            crop: {
              originX: safeCropX,
              originY: safeCropY,
              width: safeCropWidth,
              height: safeCropHeight,
            },
          },
        ],
        {
          compress: 1.0, // No compression
          format: SaveFormat.JPEG,
          // Metadata preserved by default
        }
      );
      finalImageUri = croppedImage.uri;

      onProgress?.(0.7);

      // Clean up intermediate file if it was created
      if (resizedImageUri !== processedUri) {
        try {
          await FileSystem.deleteAsync(resizedImageUri, { idempotent: true });
        } catch (cleanupError) {
          console.warn(
            '[preprocessImageWithAspectRatio] Cleanup error:',
            cleanupError
          );
          // Non-fatal, continue processing
        }
      }
    } else {
      console.log(
        '[preprocessImageWithAspectRatio] No crop needed, aspect ratio within tolerance'
      );
      onProgress?.(0.7);
    }

    // Apply final high-quality processing pass to ensure maximum quality
    const finalImage = await manipulateAsync(
      finalImageUri,
      [], // No manipulations - this is just to ensure highest quality output
      {
        compress: 1.0, // No compression - maximum quality
        format: SaveFormat.JPEG,
        // Metadata preserved by default
      }
    );

    // Clean up the penultimate file if it was created and is different
    if (finalImageUri !== processedUri && finalImageUri !== resizedImageUri) {
      try {
        await FileSystem.deleteAsync(finalImageUri, { idempotent: true });
      } catch (cleanupError) {
        console.warn(
          '[preprocessImageWithAspectRatio] Final cleanup error:',
          cleanupError
        );
        // Non-fatal, continue processing
      }
    }

    // Verify the final image has content
    try {
      const fileInfo = await FileSystem.getInfoAsync(finalImage.uri);
      console.log(
        '[preprocessImageWithAspectRatio] Final image info:',
        fileInfo
      );

      if (!fileInfo.exists || ((fileInfo as any).size || 0) === 0) {
        throw new Error('Final image file is empty or does not exist');
      }
    } catch (verifyError) {
      console.warn(
        '[preprocessImageWithAspectRatio] Result verification error:',
        verifyError
      );
    }

    onProgress?.(0.9);

    // Return the fully processed, maximum quality image
    return finalImage.uri;
  } catch (error) {
    console.error('[preprocessImageWithAspectRatio] Error:', error);
    // Provide a more detailed error for debugging
    throw new Error(
      `Image processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

/**
 * Queue an image for background download
 */
export const queueImageForDownload = (
  uri: string | null | undefined,
  priority: ImagePriority = ImagePriority.LOW
) => {
  if (!uri) return;

  enhancedImageService.queueImage(uri, priority);
};

/**
 * Prefetch multiple images
 */
export const prefetchImages = async (
  uris: (string | undefined | null)[],
  priority: ImagePriority = ImagePriority.LOW
): Promise<void> => {
  const validUris = uris.filter((uri) => !!uri) as string[];
  return servicePrefetchImages(validUris, priority);
};

/**
 * Prefetch profile images with HIGH priority
 */
export const prefetchProfileImages = async (
  profileImageUris: (string | undefined | null)[]
) => {
  return prefetchImages(profileImageUris, ImagePriority.HIGH);
};

/**
 * Prefetch explore images with MEDIUM priority
 */
export const prefetchExploreImages = async (
  exploreImageUris: (string | undefined | null)[]
) => {
  return prefetchImages(exploreImageUris, ImagePriority.MEDIUM);
};

/**
 * Create a thumbnail from an image
 */
export async function createThumbnail(
  uri: string,
  maxWidth: number = 300,
  maxHeight: number = 300
): Promise<string> {
  try {
    if (!uri) {
      throw new Error('No URI provided for thumbnail creation');
    }

    console.log('[createThumbnail] Creating thumbnail for:', uri);

    // Handle file URI based on platform
    const processedUri =
      Platform.OS === 'ios' && uri.startsWith('file://')
        ? uri.replace('file://', '')
        : uri;

    // Resize and compress the image for thumbnail
    const result = await ImageManipulator.manipulateAsync(
      processedUri,
      [{ resize: { width: maxWidth, height: maxHeight } }],
      {
        format: ImageManipulator.SaveFormat.JPEG,
        compress: 1, // Using 90% quality for thumbnails too
      }
    );

    console.log('[createThumbnail] Created successfully:', result.uri);
    return result.uri;
  } catch (error) {
    console.error('[createThumbnail] Error:', {
      error,
      uri,
      platform: Platform.OS,
    });
    throw error;
  }
}

/**
 * Ensure an image is loaded and get its dimensions
 */
export const ensureImageLoaded = async (
  uri: string | undefined | null
): Promise<{ width: number; height: number }> => {
  try {
    if (!uri) {
      console.warn('[ensureImageLoaded] Called with undefined uri');
      return { width: 300, height: 300 }; // Default dimensions
    }

    // For local resources, use the Image.getSize directly
    if (
      uri.startsWith('file://') ||
      uri.startsWith('assets-library://') ||
      uri.startsWith('content://') ||
      uri.startsWith('data:')
    ) {
      return new Promise<{ width: number; height: number }>((resolve) => {
        Image.getSize(
          uri,
          (width: number, height: number) => {
            resolve({ width, height });
          },
          (error: any) => {
            console.warn(
              `[ensureImageLoaded] Failed to get size for local image: ${uri}`,
              error
            );
            return resolve({ width: 300, height: 300 });
          }
        );
      });
    }

    // For remote URLs, use our enhanced image service
    return await getImageDimensions(uri);
  } catch (error) {
    console.error('[ensureImageLoaded] Error:', uri, error);
    return { width: 300, height: 300 }; // Default dimensions
  }
};

/**
 * Clean up a downloaded image
 */
export const cleanupImage = async (uri: string): Promise<void> => {
  try {
    if (uri.startsWith('file://')) {
      const fileInfo = await FileSystem.getInfoAsync(uri);
      if (fileInfo.exists) {
        await FileSystem.deleteAsync(uri, { idempotent: true });
      }
    }
  } catch (error) {
    console.error('[cleanupImage] Error:', error);
  }
};

/**
 * Clean the image cache
 */
export const cleanImageCache = async (): Promise<void> => {
  return enhancedImageService.cleanCache();
};

/**
 * Custom image preprocessing that respects vertical positioning from user crops
 * This is similar to preprocessImageWithAspectRatio but with position control
 */
export const customPreprocessImageWithPosition = async (
  uri: string,
  targetAspectRatio: number,
  verticalPosition: number = 0, // -1 to 1, where -1 is top, 0 is center, 1 is bottom
  maxDimension: number = 4096,
  onProgress?: (progress: number) => void
): Promise<string> => {
  try {
    onProgress?.(0.1);

    console.log('[customPreprocessImageWithPosition] Inputs:', {
      uri: uri.substring(0, 50) + (uri.length > 50 ? '...' : ''),
      targetAspectRatio,
      verticalPosition,
      maxDimension,
    });

    // First get accurate dimensions of the input image
    const dimensions = await getImageDimensions(uri);
    console.log(
      '[customPreprocessImageWithPosition] Original dimensions:',
      dimensions
    );

    onProgress?.(0.2);

    // Normalize URI for platform differences
    let processedUri = uri;
    if (Platform.OS === 'ios' && uri.startsWith('file://')) {
      processedUri = uri.replace('file://', '');
    } else if (
      Platform.OS === 'android' &&
      !uri.startsWith('file://') &&
      !uri.startsWith('content://') &&
      !uri.startsWith('data:')
    ) {
      processedUri = `file://${uri}`;
    }

    // Calculate dimensions for resize operation while maintaining aspect ratio
    let { width, height } = dimensions;
    const imageRatio = width / height;
    let targetWidth = width;
    let targetHeight = height;

    onProgress?.(0.3);

    // Only resize if the image exceeds max dimensions, otherwise preserve original resolution
    if (width > maxDimension || height > maxDimension) {
      // Determine which dimension is limiting and scale accordingly
      const scale = maxDimension / Math.max(width, height);
      targetWidth = Math.round(width * scale);
      targetHeight = Math.round(height * scale);

      console.log('[customPreprocessImageWithPosition] Resizing to:', {
        targetWidth,
        targetHeight,
        scale,
      });
    } else {
      console.log(
        '[customPreprocessImageWithPosition] No resize needed, keeping original dimensions'
      );
    }

    // Perform high-quality resize if needed
    let resizedImageUri = processedUri;
    if (targetWidth !== width || targetHeight !== height) {
      const resizedImage = await manipulateAsync(
        processedUri,
        [{ resize: { width: targetWidth, height: targetHeight } }],
        {
          compress: 1.0, // No compression
          format: SaveFormat.JPEG,
          // Metadata preserved by default
        }
      );
      resizedImageUri = resizedImage.uri;
      onProgress?.(0.5);
    } else {
      onProgress?.(0.5);
    }

    // Now determine whether we need to crop to match the target aspect ratio
    // Only crop if the current aspect ratio is significantly different
    const ASPECT_RATIO_TOLERANCE = 0.02; // Allow 2% difference
    let finalImageUri = resizedImageUri;

    if (Math.abs(imageRatio - targetAspectRatio) > ASPECT_RATIO_TOLERANCE) {
      console.log(
        '[customPreprocessImageWithPosition] Aspect ratio adjustment needed:',
        {
          current: imageRatio,
          target: targetAspectRatio,
          difference: Math.abs(imageRatio - targetAspectRatio),
        }
      );

      // Calculate crop dimensions to achieve target aspect ratio
      let cropWidth, cropHeight, cropX, cropY;

      if (imageRatio > targetAspectRatio) {
        // Image too wide - crop width
        cropHeight = targetHeight;
        cropWidth = targetHeight * targetAspectRatio;

        // For wide images, we handle horizontal positioning
        if (verticalPosition === 0) {
          // Center horizontally by default
          cropX = (targetWidth - cropWidth) / 2;
        } else {
          // Use verticalPosition for horizontal positioning in wide images
          const maxOffset = targetWidth - cropWidth;
          // Convert from [-1,1] to [0,1] range
          const normalizedPosition = (verticalPosition + 1) / 2;
          cropX = Math.max(
            0,
            Math.min(maxOffset, normalizedPosition * maxOffset)
          );
        }

        // Top aligned by default for wide images
        cropY = 0;

        console.log('[customPreprocessImageWithPosition] Wide image crop:', {
          cropX,
          cropY,
          cropWidth,
          cropHeight,
          verticalPosition,
          horizontalPosition: verticalPosition,
        });
      } else {
        // Image too tall - crop height - this is the critical part
        cropWidth = targetWidth;
        cropHeight = targetWidth / targetAspectRatio;
        cropX = 0; // Always left-aligned for tall images

        // Calculate Y origin based on verticalPosition parameter
        // This is the main fix for the positioning issue
        const maxOffset = targetHeight - cropHeight;

        if (verticalPosition === 0) {
          // Center crop
          cropY = maxOffset / 2;
        } else {
          // Convert from [-1,1] to [0,1] range for calculation
          const normalizedPosition = (verticalPosition + 1) / 2;

          // Apply the vertical position
          // For top (-1): normalizedPosition = 0, so cropY = 0
          // For center (0): normalizedPosition = 0.5, so cropY = maxOffset/2
          // For bottom (1): normalizedPosition = 1, so cropY = maxOffset
          cropY = Math.max(
            0,
            Math.min(maxOffset, normalizedPosition * maxOffset)
          );
        }

        console.log('[customPreprocessImageWithPosition] Tall image crop:', {
          cropX,
          cropY,
          cropWidth,
          cropHeight,
          originalHeight: targetHeight,
          maxOffset,
          verticalPosition,
          normalizedPosition: (verticalPosition + 1) / 2,
        });

        // Double check cropY is within valid range
        cropY = Math.max(0, Math.min(targetHeight - cropHeight, cropY));
      }

      console.log('[customPreprocessImageWithPosition] Cropping to:', {
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        verticalPosition,
      });

      // Ensure all crop values are definitely numbers (not undefined)
      const safeCropX = typeof cropX === 'number' ? cropX : 0;
      const safeCropY = typeof cropY === 'number' ? cropY : 0;
      const safeCropWidth =
        typeof cropWidth === 'number' ? cropWidth : targetWidth;
      const safeCropHeight =
        typeof cropHeight === 'number' ? cropHeight : targetHeight;

      console.log(
        '[customPreprocessImageWithPosition] Using safe crop values:',
        {
          originalValues: { cropX, cropY, cropWidth, cropHeight },
          safeValues: { safeCropX, safeCropY, safeCropWidth, safeCropHeight },
        }
      );

      const croppedImage = await manipulateAsync(
        resizedImageUri,
        [
          {
            crop: {
              originX: safeCropX,
              originY: safeCropY,
              width: safeCropWidth,
              height: safeCropHeight,
            },
          },
        ],
        {
          compress: 1.0, // No compression
          format: SaveFormat.JPEG,
          // Metadata preserved by default
        }
      );
      finalImageUri = croppedImage.uri;

      onProgress?.(0.7);

      // Clean up intermediate file if it was created
      if (resizedImageUri !== processedUri) {
        try {
          await FileSystem.deleteAsync(resizedImageUri, { idempotent: true });
        } catch (cleanupError) {
          console.warn(
            '[customPreprocessImageWithPosition] Cleanup error:',
            cleanupError
          );
          // Non-fatal, continue processing
        }
      }
    } else {
      console.log(
        '[customPreprocessImageWithPosition] No crop needed, aspect ratio within tolerance'
      );
      onProgress?.(0.7);
    }

    // Apply final high-quality processing pass to ensure maximum quality
    const finalImage = await manipulateAsync(
      finalImageUri,
      [], // No manipulations - this is just to ensure highest quality output
      {
        compress: 1.0, // No compression - maximum quality
        format: SaveFormat.JPEG,
        // Metadata preserved by default
      }
    );

    // Clean up the penultimate file if it was created and is different
    if (finalImageUri !== processedUri && finalImageUri !== resizedImageUri) {
      try {
        await FileSystem.deleteAsync(finalImageUri, { idempotent: true });
      } catch (cleanupError) {
        console.warn(
          '[customPreprocessImageWithPosition] Final cleanup error:',
          cleanupError
        );
        // Non-fatal, continue processing
      }
    }

    // Verify the final image has content
    try {
      const fileInfo = await FileSystem.getInfoAsync(finalImage.uri);
      console.log(
        '[customPreprocessImageWithPosition] Final image info:',
        fileInfo
      );

      if (!fileInfo.exists || ((fileInfo as any).size || 0) === 0) {
        throw new Error('Final image file is empty or does not exist');
      }
    } catch (verifyError) {
      console.warn(
        '[customPreprocessImageWithPosition] Result verification error:',
        verifyError
      );
    }

    onProgress?.(0.9);

    // Return the fully processed, maximum quality image
    return finalImage.uri;
  } catch (error) {
    console.error('[customPreprocessImageWithPosition] Error:', error);
    // Provide a more detailed error for debugging
    throw new Error(
      `Image processing with position control failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

/**
 * Get the closest supported aspect ratio for a given ratio
 * @param currentRatio Current aspect ratio of the image (width/height)
 * @param isVertical Whether the image is vertical (height > width)
 * @returns The closest supported aspect ratio value
 */
export const getClosestSupportedAspectRatio = (
  currentRatio: number,
  isVertical = true
): number => {
  // Define our fixed default fallback ratios
  const defaultVerticalRatio = SUPPORTED_ASPECT_RATIOS.PORTRAIT_WIDESCREEN; // 9:16
  const defaultLandscapeRatio = SUPPORTED_ASPECT_RATIOS.LANDSCAPE_WIDESCREEN; // 16:9

  // Create arrays of supported ratios
  const verticalRatios = [
    SUPPORTED_ASPECT_RATIOS.PORTRAIT_WIDESCREEN, // 9:16
    SUPPORTED_ASPECT_RATIOS.PORTRAIT_CLASSIC, // 4:5
    SUPPORTED_ASPECT_RATIOS.PORTRAIT_TALL, // 7:12
  ];

  const landscapeRatios = [
    SUPPORTED_ASPECT_RATIOS.LANDSCAPE_WIDESCREEN, // 16:9
  ];

  // Choose the appropriate array based on orientation
  const ratioOptions = isVertical ? verticalRatios : landscapeRatios;

  // If empty array (shouldn't happen), return appropriate default
  if (ratioOptions.length === 0) {
    return isVertical ? defaultVerticalRatio : defaultLandscapeRatio;
  }

  // Start with the first ratio as closest
  const initialRatio = ratioOptions[0];
  if (initialRatio === undefined) {
    // This should never happen, but TypeScript needs the check
    return isVertical ? defaultVerticalRatio : defaultLandscapeRatio;
  }

  let closestRatio = initialRatio;
  let minDifference = Math.abs(currentRatio - initialRatio);

  // Compare with other ratios to find closest match
  for (let i = 1; i < ratioOptions.length; i++) {
    const ratio = ratioOptions[i];
    // Extra null check for TypeScript
    if (ratio !== undefined) {
      const difference = Math.abs(currentRatio - ratio);
      if (difference < minDifference) {
        minDifference = difference;
        closestRatio = ratio;
      }
    }
  }

  // Guaranteed to be defined now, but add safety check for TypeScript
  return closestRatio !== undefined
    ? closestRatio
    : isVertical
      ? defaultVerticalRatio
      : defaultLandscapeRatio;
};
/**
 * Normalize a vertical image to fit one of the supported aspect ratios
 * This handles edge cases where images have unusual aspect ratios that would cause upload failures
 *
 * @param uri The image URI to process
 * @param translateY Optional vertical translation value to respect user crop position
 * @param onProgress Optional progress callback
 * @returns A Promise resolving to the URI of the normalized image
 */
export const normalizeVerticalImage = async (
  uri: string,
  translateY: number | undefined = 0,
  onProgress?: (progress: number) => void
): Promise<string> => {
  try {
    if (onProgress) onProgress(0.1);

    console.log(
      '[normalizeVerticalImage] Starting with image:',
      uri.substring(0, 30)
    );
    console.log(
      '[normalizeVerticalImage] Received crop position value:',
      translateY
    );

    // Process the translateY value - make sure it's a valid number between -1 and 1
    // where -1 is top, 0 is center, 1 is bottom
    const validTranslateY =
      typeof translateY === 'number' && !isNaN(translateY)
        ? Math.max(-1, Math.min(1, translateY))
        : 0;

    console.log(
      '[normalizeVerticalImage] Using position value:',
      validTranslateY
    );

    // First get the dimensions of the original image
    const dimensions = await getImageDimensions(uri);
    const { width, height } = dimensions;
    const isVertical = height > width;

    if (!isVertical) {
      console.log(
        '[normalizeVerticalImage] Image is not vertical, returning as-is'
      );
      if (onProgress) onProgress(1.0);
      return uri;
    }

    console.log('[normalizeVerticalImage] Image dimensions:', {
      width,
      height,
      ratio: width / height,
      isVertical,
    });

    if (onProgress) onProgress(0.2);

    // Normalize URI for platform differences
    let processedUri = uri;
    if (Platform.OS === 'ios' && uri.startsWith('file://')) {
      processedUri = uri.replace('file://', '');
    } else if (
      Platform.OS === 'android' &&
      !uri.startsWith('file://') &&
      !uri.startsWith('content://') &&
      !uri.startsWith('data:')
    ) {
      processedUri = `file://${uri}`;
    }

    if (onProgress) onProgress(0.3);

    // For vertical images, we need to manually apply the crop position
    // Define the target dimensions - always maintain the original width
    // but adjust the height based on the selected aspect ratio
    let targetWidth = width;
    let targetHeight = height;

    // First, resize if needed (for very large images)
    const MAX_DIMENSION = 4096;
    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
      const scale = MAX_DIMENSION / Math.max(width, height);
      targetWidth = Math.round(width * scale);
      targetHeight = Math.round(height * scale);

      console.log('[normalizeVerticalImage] Resizing large image:', {
        newWidth: targetWidth,
        newHeight: targetHeight,
      });

      // Apply resize
      const resizeResult = await manipulateAsync(
        processedUri,
        [{ resize: { width: targetWidth, height: targetHeight } }],
        { format: SaveFormat.JPEG, compress: 1.0 }
      );

      processedUri = resizeResult.uri;
    }

    if (onProgress) onProgress(0.5);

    // Calculate crop dimensions based on the target aspect ratio
    // Find the closest supported aspect ratio for the crop
    const originalRatio = targetWidth / targetHeight;
    const targetRatio = getClosestSupportedAspectRatio(
      originalRatio,
      isVertical
    );

    // For vertical images, we want to maintain aspect ratio properly
    let cropWidth = targetWidth;
    let cropHeight = targetWidth / targetRatio; // Initial calculation
    let cropX = 0;
    let cropY = 0;

    console.log('[normalizeVerticalImage] Initial crop calculation:', {
      cropWidth,
      cropHeight,
      targetHeight,
      targetRatio,
    });

    // Check if the calculated height exceeds the image height
    if (cropHeight > targetHeight) {
      console.log(
        '[normalizeVerticalImage] Calculated crop height exceeds image height, adjusting...'
      );

      // Adjust by scaling down the width instead, to maintain aspect ratio
      cropHeight = targetHeight;
      cropWidth = targetHeight * targetRatio;

      console.log('[normalizeVerticalImage] Adjusted crop dimensions:', {
        cropWidth,
        cropHeight,
        targetHeight,
        targetRatio,
      });
    }

    // Check if we need to crop (only if the aspect ratio is significantly different)
    const RATIO_TOLERANCE = 0.02; // 2% tolerance
    const needsCropping =
      Math.abs(originalRatio - targetRatio) > RATIO_TOLERANCE;

    if (!needsCropping) {
      console.log(
        '[normalizeVerticalImage] No need to crop, aspect ratio is close enough'
      );
      if (onProgress) onProgress(1.0);
      return processedUri;
    }

    // If we need to crop, apply the position
    // Calculate crop position (cropY) based on the translateY value

    if (cropWidth < targetWidth) {
      // If width was reduced, center horizontally
      cropX = (targetWidth - cropWidth) / 2;
      cropY = 0; // Use top of image
    } else {
      const heightDiff = targetHeight - cropHeight;

      if (heightDiff <= 0) {
        // If no cropping needed in height, use center
        cropY = 0;
        cropX = 0;
      } else {
        cropX = 0; // Always use full width

        // Map the position value to the crop position
        const normalizedPosition = (validTranslateY + 1) / 2;
        cropY = heightDiff * normalizedPosition;

        console.log('[normalizeVerticalImage] Crop details:', {
          originalHeight: targetHeight,
          cropHeight,
          heightDiff,
          normalizedPosition,
          cropY,
        });
      }
    }

    // Ensure crop coordinates are valid and within image bounds
    cropX = Math.max(0, Math.min(targetWidth - cropWidth, cropX));
    cropY = Math.max(0, Math.min(targetHeight - cropHeight, cropY));

    // Now we can apply the crop with the correct position
    console.log('[normalizeVerticalImage] Applying crop with position:', {
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      originalWidth: targetWidth,
      originalHeight: targetHeight,
    });

    // Apply the crop operation with exact positioning
    const croppedImage = await manipulateAsync(
      processedUri,
      [
        {
          crop: {
            originX: cropX,
            originY: cropY,
            width: cropWidth,
            height: cropHeight,
          },
        },
      ],
      { format: SaveFormat.JPEG, compress: 1.0 }
    );

    if (onProgress) onProgress(0.9);

    // Verify the result looks good
    const finalDimensions = await getImageDimensions(croppedImage.uri);
    console.log(
      '[normalizeVerticalImage] Final image dimensions:',
      finalDimensions
    );

    if (onProgress) onProgress(1.0);
    return croppedImage.uri;
  } catch (error) {
    console.error('[normalizeVerticalImage] Critical error:', error);
    throw new Error(
      `Failed to process vertical image: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
};

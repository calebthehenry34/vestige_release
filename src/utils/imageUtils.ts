/**
 * imageUtils.ts
 * 
 * This file has been updated to use the enhanced image loading service.
 * All functions maintain the same signatures for backwards compatibility.
 */

import { MediaItem } from '../types/post';
import { getApiUrl, getImageUrl } from '../config/config';
import * as FileSystem from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { ImageSourcePropType, Image, Platform } from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';

// Import from enhanced implementation
import {
  DEFAULT_AVATAR,
  getDefaultAvatar,
  getMediaUrl as enhancedGetMediaUrl,
  preloadImage as enhancedPreloadImage,
  preprocessImage as enhancedPreprocessImage,
  preprocessImageWithAspectRatio as enhancedPreprocessImageWithAspectRatio,
  cleanupImage as enhancedCleanupImage,
  queueImageForDownload as enhancedQueueImageForDownload,
  prefetchImages as enhancedPrefetchImages,
  prefetchProfileImages as enhancedPrefetchProfileImages,
  prefetchExploreImages as enhancedPrefetchExploreImages,
  createThumbnail as enhancedCreateThumbnail,
  ensureImageLoaded as enhancedEnsureImageLoaded,
  ImagePriority
} from './enhancedImageUtils';

// Re-export everything from enhanced implementation
export { DEFAULT_AVATAR, getDefaultAvatar, ImagePriority };

/**
 * Get image positioning style based on crop data for vertical/portrait images
 * This utility helps maintain consistent crop positioning for vertical images
 * across different views (feed, detail, etc.)
 * 
 * @param media The MediaItem containing crop positioning data
 * @param defaultValue Default position value if no crop data exists
 * @returns React Native style object with positioning properties
 */
export function getImagePositioningStyle(media: any, defaultValue: number = 0): any {
  if (!media) {
    return {
      justifyContent: 'center' as const,
      alignItems: 'center' as const
    };
  }

  // Check if this is a vertical/portrait image format that needs special handling
  const isVertical = 
    media.aspectRatio === '9:16' || 
    media.aspectRatio === '4:5' || 
    media.aspectRatio === '7:12';
  
  if (!isVertical) {
    // For non-vertical images, use center positioning
    return {
      justifyContent: 'center' as const,
      alignItems: 'center' as const
    };
  }
  
  // Use either cropPosition (new field) or translateY (for backward compatibility)
  // Default to the provided default value if neither exists
  const cropPosition = typeof media.cropPosition === 'number' 
    ? media.cropPosition 
    : (typeof media.translateY === 'number' ? media.translateY : defaultValue);
  
  // Handle all potential undefined values safely
  const safeUrl = media.url ? media.url.substring(0, 30) : 'undefined';
  const safeAspectRatio = media.aspectRatio || 'unknown';
  const safeTranslateY = typeof media.translateY === 'number' ? media.translateY : 'undefined';
  
  // Log the position value being used for debugging
  console.log('[imageUtils] Using crop position for vertical image:', {
    mediaId: safeUrl,
    aspectRatio: safeAspectRatio,
    cropPosition,
    translateY: safeTranslateY
  });
  
  // Convert the normalized position value (-1 to 1) to a more granular positioning
  // Instead of just 3 positions (top, center, bottom), use a continuous scale
  if (cropPosition <= -0.7) {
    // Strong top alignment (top 15%)
    return {
      justifyContent: 'flex-start' as const,
      alignItems: 'center' as const
    };
  } else if (cropPosition <= -0.3) {
    // Moderate top alignment (top 30%)
    return {
      justifyContent: 'flex-start' as const,
      alignItems: 'center' as const,
      paddingTop: '15%' // Add some padding to move down from the very top
    };
  } else if (cropPosition >= 0.7) {
    // Strong bottom alignment (bottom 15%)
    return {
      justifyContent: 'flex-end' as const,
      alignItems: 'center' as const
    };
  } else if (cropPosition >= 0.3) {
    // Moderate bottom alignment (bottom 30%)
    return {
      justifyContent: 'flex-end' as const,
      alignItems: 'center' as const,
      paddingBottom: '15%' // Add some padding to move up from the very bottom
    };
  } else {
    // Center alignment (between -0.3 and 0.3)
    return {
      justifyContent: 'center' as const,
      alignItems: 'center' as const
    };
  }
}

// Forward logging for monitoring the implementation change
const logForwarding = (from: string, to: string, args: any) => {
  console.log(`[ImageUtils] Forwarding call from ${from} to ${to}`, { args });
};

/**
 * GET MEDIA URL
 * 
 * Forward function for getMediaUrl - maintains the same signatures for backwards compatibility
 */
export function getMediaUrl(mediaItem: MediaItem): string;
export function getMediaUrl(url: string): string;
export function getMediaUrl(input: MediaItem | string): string {
  try {
    console.log(`[ImageUtils] Using enhanced implementation for getMediaUrl`);
    return enhancedGetMediaUrl(input as any);
  } catch (error) {
    console.error('Error in getMediaUrl:', error);
    return '';
  }
}

/**
 * PRELOAD IMAGE
 * 
 * Forward function for preloadImage with the same signature
 */
export const preloadImage = async (uri: string | null | undefined, retries = 3): Promise<string> => {
  try {
    console.log(`[ImageUtils] Using enhanced implementation for preloadImage`);
    return await enhancedPreloadImage(uri, retries);
  } catch (error) {
    console.error('Error in preloadImage:', uri, error);
    return '';
  }
};

/**
 * PREPROCESS IMAGE
 * 
 * Forward function for preprocessImage with the same signature
 */
export const preprocessImage = async (uri: string): Promise<string> => {
  try {
    console.log(`[ImageUtils] Using enhanced implementation for preprocessImage`);
    return await enhancedPreprocessImage(uri);
  } catch (error) {
    console.error('Error in preprocessImage:', error);
    throw error;
  }
};

/**
 * PREPROCESS IMAGE WITH ASPECT RATIO
 * 
 * Forward function for preprocessImageWithAspectRatio with the same signature
 */
export const preprocessImageWithAspectRatio = async (
  uri: string,
  targetAspectRatio: number,
  maxDimension: number = 2048,
  onProgress?: (progress: number) => void
): Promise<string> => {
  try {
    console.log(`[ImageUtils] Using enhanced implementation for preprocessImageWithAspectRatio`);
    return await enhancedPreprocessImageWithAspectRatio(uri, targetAspectRatio, maxDimension, onProgress);
  } catch (error) {
    console.error('Error in preprocessImageWithAspectRatio:', error);
    throw error;
  }
};

/**
 * CLEANUP IMAGE
 * 
 * Forward function for cleanupImage with the same signature
 */
export const cleanupImage = async (uri: string): Promise<void> => {
  try {
    console.log(`[ImageUtils] Using enhanced implementation for cleanupImage`);
    return await enhancedCleanupImage(uri);
  } catch (error) {
    console.error('Error in cleanupImage:', uri, error);
  }
};

/**
 * QUEUE IMAGE FOR DOWNLOAD
 * 
 * Forward function for queueImageForDownload with the same signature
 */
export const queueImageForDownload = (
  uri: string | null | undefined, 
  priority: ImagePriority = ImagePriority.LOW
) => {
  try {
    console.log(`[ImageUtils] Using enhanced implementation for queueImageForDownload`);
    enhancedQueueImageForDownload(uri, priority);
  } catch (error) {
    console.error('Error in queueImageForDownload:', uri, error);
  }
};

/**
 * PREFETCH IMAGES
 * 
 * Forward function for prefetchImages with the same signature
 */
export const prefetchImages = async (
  uris: (string | undefined | null)[], 
  priority: ImagePriority = ImagePriority.LOW
): Promise<void> => {
  try {
    console.log(`[ImageUtils] Using enhanced implementation for prefetchImages`);
    return await enhancedPrefetchImages(uris, priority);
  } catch (error) {
    console.error('Error in prefetchImages:', error);
  }
};

/**
 * PREFETCH PROFILE IMAGES
 * 
 * Forward function for prefetchProfileImages with the same signature
 */
export const prefetchProfileImages = async (profileImageUris: (string | undefined | null)[]) => {
  try {
    console.log(`[ImageUtils] Using enhanced implementation for prefetchProfileImages`);
    return await enhancedPrefetchProfileImages(profileImageUris);
  } catch (error) {
    console.error('Error in prefetchProfileImages:', error);
  }
};

/**
 * PREFETCH EXPLORE IMAGES
 * 
 * Forward function for prefetchExploreImages with the same signature
 */
export const prefetchExploreImages = async (exploreImageUris: (string | undefined | null)[]) => {
  try {
    console.log(`[ImageUtils] Using enhanced implementation for prefetchExploreImages`);
    return await enhancedPrefetchExploreImages(exploreImageUris);
  } catch (error) {
    console.error('Error in prefetchExploreImages:', error);
  }
};

/**
 * CREATE THUMBNAIL
 * 
 * Forward function for createThumbnail with the same signature
 */
export async function createThumbnail(
  uri: string, 
  maxWidth: number = 300, 
  maxHeight: number = 300
): Promise<string> {
  try {
    console.log(`[ImageUtils] Using enhanced implementation for createThumbnail`);
    return await enhancedCreateThumbnail(uri, maxWidth, maxHeight);
  } catch (error) {
    console.error('Error in createThumbnail:', uri, error);
    throw error;
  }
};

/**
 * ENSURE IMAGE LOADED
 * 
 * Forward function for ensureImageLoaded with the same signature
 */
export const ensureImageLoaded = async (
  uri: string | undefined | null
): Promise<{ width: number; height: number }> => {
  try {
    console.log(`[ImageUtils] Using enhanced implementation for ensureImageLoaded`);
    return await enhancedEnsureImageLoaded(uri);
  } catch (error) {
    console.error('Error in ensureImageLoaded:', uri, error);
    return { width: 300, height: 300 }; // Default dimensions
  }
};


// Log that the enhanced image service has been initialized
console.log('[ImageUtils] Enhanced Image Service has been globally integrated');

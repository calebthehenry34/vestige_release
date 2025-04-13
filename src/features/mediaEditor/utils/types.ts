import { ImagePickerAsset } from 'expo-image-picker';
import { SaveFormat } from 'expo-image-manipulator';

export interface MediaItem extends ImagePickerAsset {
  type: 'image' | 'video';
  duration?: number;
  thumbnail?: string;
}

export interface MediaResult {
  uri: string;
  width: number;
  height: number;
  type: 'image' | 'video';
  duration?: number;
  thumbnail?: string;
  adjustments?: MediaAdjustments;
  crop?: CropRegion;
  dimensions?: {
    width: number;
    height: number;
  };
  size?: number; // File size in bytes
}

export interface CropRegion {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // Required rotation in degrees
  rotate?: number; // Alias for rotation, maintained for compatibility
}

export interface MediaAdjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
  tint: number;
  highlights: number;
  shadows: number;
  sharpness: number;
  vignette: number;
}

export interface MediaTransform {
  scale: number;
  rotate: number;
  translateX: number;
  translateY: number;
  flipX: boolean;
  flipY: boolean;
}

export type ProcessingOptions = MediaProcessingOptions;

export interface MediaProcessingOptions {
  quality?: number;
  format?: SaveFormat;
  compression?: 'none' | 'low' | 'medium' | 'high';
  compressionLevel?: number; // 0-1 for images, 0-100 for videos
  resize?: {
    width: number;
    height: number;
    mode: 'contain' | 'cover' | 'stretch';
  };
  crop?: CropRegion;
}

export const COMPRESSION_LEVELS = {
  none: 1.0,
  low: 0.95,
  medium: 0.9,  // Updated to 0.9 for better image quality
  high: 0.8,
} as const;

export const VIDEO_COMPRESSION_LEVELS = {
  none: 100,
  low: 80,
  medium: 60,
  high: 40,
} as const;

export const DEFAULT_ADJUSTMENTS: MediaAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  tint: 0,
  highlights: 0,
  shadows: 0,
  sharpness: 0,
  vignette: 0,
};

export const DEFAULT_TRANSFORM: MediaTransform = {
  scale: 1,
  rotate: 0,
  translateX: 0,
  translateY: 0,
  flipX: false,
  flipY: false,
};

export const DEFAULT_PROCESSING_OPTIONS: MediaProcessingOptions = {
  quality: 0.9,
  format: SaveFormat.JPEG,
  compression: 'medium',
  compressionLevel: COMPRESSION_LEVELS.medium, // Now 0.9 from above
  resize: {
    width: 1920,
    height: 1080,
    mode: 'contain',
  },
};

export interface MediaEditorError extends Error {
  code: MediaErrorCode;
  details?: any;
}

export enum MediaErrorCode {
  INVALID_INPUT = 'INVALID_INPUT',
  PROCESSING_FAILED = 'PROCESSING_FAILED',
  FILE_SYSTEM_ERROR = 'FILE_SYSTEM_ERROR',
  GL_ERROR = 'GL_ERROR',
  MEMORY_ERROR = 'MEMORY_ERROR',
  UNKNOWN = 'UNKNOWN',
}

export function createMediaError(
  code: MediaErrorCode,
  message: string,
  details?: any
): MediaEditorError {
  const error = new Error(message) as MediaEditorError;
  error.code = code;
  error.details = details;
  return error;
}

export interface MediaEditorConfig {
  maxImageSize: number;
  maxVideoSize: number;
  supportedImageTypes: string[];
  supportedVideoTypes: string[];
  maxDuration: number;
  maxBatchSize: number;
  cacheSize: number;
  tempStorageSize: number;
}

export const DEFAULT_CONFIG: MediaEditorConfig = {
  maxImageSize: 50 * 1024 * 1024, // 50MB
  maxVideoSize: 200 * 1024 * 1024, // 200MB
  supportedImageTypes: ['image/jpeg', 'image/png', 'image/heic'],
  supportedVideoTypes: ['video/mp4', 'video/quicktime'],
  maxDuration: 300, // 5 minutes
  maxBatchSize: 10,
  cacheSize: 500 * 1024 * 1024, // 500MB
  tempStorageSize: 1024 * 1024 * 1024, // 1GB
};

export interface MediaValidationResult {
  isValid: boolean;
  errors: MediaEditorError[];
}

export function validateMediaItem(
  item: MediaItem,
  config: MediaEditorConfig = DEFAULT_CONFIG
): MediaValidationResult {
  const errors: MediaEditorError[] = [];

  // Check file size
  const maxSize = item.type === 'video' ? config.maxVideoSize : config.maxImageSize;
  if (item.fileSize && item.fileSize > maxSize) {
    errors.push(
      createMediaError(
        MediaErrorCode.INVALID_INPUT,
        `File size exceeds maximum allowed (${Math.round(maxSize / (1024 * 1024))}MB)`,
        { fileSize: item.fileSize, maxSize }
      )
    );
  }

  // Check media type
  const supportedTypes =
    item.type === 'video' ? config.supportedVideoTypes : config.supportedImageTypes;
  if (!supportedTypes.includes(item.mimeType || '')) {
    errors.push(
      createMediaError(
        MediaErrorCode.INVALID_INPUT,
        `Unsupported file type: ${item.mimeType}`,
        { mimeType: item.mimeType, supportedTypes }
      )
    );
  }

  // Check video duration
  if (item.type === 'video' && item.duration && item.duration > config.maxDuration) {
    errors.push(
      createMediaError(
        MediaErrorCode.INVALID_INPUT,
        `Video duration exceeds maximum allowed (${config.maxDuration} seconds)`,
        { duration: item.duration, maxDuration: config.maxDuration }
      )
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

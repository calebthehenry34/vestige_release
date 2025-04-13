import { Platform } from 'react-native';

// Image dimensions
export const MAX_IMAGE_DIMENSION = 2048; // Maximum dimension for processed images
export const THUMBNAIL_SIZE = 500; // Size for thumbnails

// Cache directories
export const CACHE_DIRS = {
  IMAGE_EDITOR: 'image-editor/',
  DRAFTS: 'drafts/',
  THUMBNAILS: 'thumbnails/',
} as const;

// Timeouts
export const TIMEOUTS = {
  IMAGE_LOAD: 30000, // 30 seconds
  UPLOAD: 60000, // 60 seconds
  NETWORK: 15000, // 15 seconds
} as const;

// Limits
export const LIMITS = {
  MAX_IMAGES_PER_POST: 10,
  MAX_IMAGE_SIZE: 50, // MB
  MIN_IMAGE_DIMENSION: 320,
  MAX_CAPTION_LENGTH: 2200,
  MAX_LOCATION_LENGTH: 100,
} as const;

// Aspect ratios
export const ASPECT_RATIOS = {
  PORTRAIT: 4 / 5,
  LANDSCAPE: 16 / 9,
  SQUARE: 1,
  VERTICAL: 7 / 12,
} as const;

// Animation configs
export const ANIMATION = {
  SPRING_CONFIG: {
    tension: 40,
    friction: 7,
  },
  TIMING_CONFIG: {
    duration: 300,
    easing: 'ease-in-out',
  },
} as const;

// UI Constants
export const UI = {
  HEADER_HEIGHT: Platform.OS === 'ios' ? 88 : 60,
  TOOLBAR_HEIGHT: 44,
  BOTTOM_TAB_HEIGHT: 49,
  STATUS_BAR_HEIGHT: Platform.OS === 'ios' ? 44 : 0,
} as const;

// Network
export const NETWORK = {
  RETRY_COUNT: 3,
  RETRY_DELAY: 1000,
  TIMEOUT: 30000,
} as const;

// File types
export const FILE_TYPES = {
  ALLOWED_IMAGE_TYPES: ['jpg', 'jpeg', 'png', 'heic'],
  ALLOWED_VIDEO_TYPES: ['mp4', 'mov'],
} as const;

// Error messages
export const ERROR_MESSAGES = {
  IMAGE_LOAD: 'Failed to load image',
  IMAGE_SAVE: 'Failed to save image',
  NETWORK: 'Network error occurred',
  UNKNOWN: 'An unknown error occurred',
} as const;

// Success messages
export const SUCCESS_MESSAGES = {
  IMAGE_SAVED: 'Image saved successfully',
  DRAFT_SAVED: 'Draft saved successfully',
  POST_CREATED: 'Post created successfully',
} as const;

import config from './config/config';

export const {
  API_URL,
  SOCKET_URL,
  APP_NAME,
  MAX_FILE_SIZE: IMAGE_UPLOAD_MAX_SIZE,
  SUPPORTED_IMAGE_TYPES,
  SUPPORTED_VIDEO_TYPES,
  API_TIMEOUT,
  UPLOAD_TIMEOUT,
  DEBUG_MODE,
  ENVIRONMENT
} = config;

export const MAX_BIO_LENGTH = 150;
export const APP_VERSION = '1.0.0';

// API endpoints (without /api prefix since it's included in the base URL)
export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    VERIFY: '/auth/verify',
    REFRESH: '/auth/refresh',
  },
  PROFILE: {
    COMPLETE_ONBOARDING: '/profile/complete-onboarding',
    UPDATE: '/profile/update',
    UPLOAD_PHOTO: '/profile/upload-photo',
  },
  SETTINGS: {
    GET: '/users/settings',
    UPDATE: '/users/settings',
  },
  POSTS: {
    CREATE: '/posts',
    GET_ALL: '/posts',
    GET_ONE: (id: string) => `/posts/${id}`,
    DELETE: (id: string) => `/posts/${id}`,
    UPDATE: (id: string) => `/posts/${id}`,
    CREATE_SIX: '/posts/six', // Added endpoint for creating Sixes
    GET_SIXES_FEED: '/posts/sixes/feed', // Added endpoint for Sixes feed
    GET_USER_SIXES: (userId: string) => `/posts/user/${userId}/sixes`, // Added endpoint for user Sixes
  },
  STORIES: {
    CREATE: '/stories',
    GET_FEED: '/stories/feed',
    GET_USER_STORIES: (userId: string) => `/stories/user/${userId}`,
     VIEW: (storyId: string) => `/stories/${storyId}/view`,
     LIKE: (storyId: string) => `/stories/${storyId}/like`,
     DELETE: (storyId: string) => `/stories/${storyId}`,
     ADD_COMMENT: (storyId: string) => `/stories/${storyId}/comments`, // Added comment endpoint
   },
 };

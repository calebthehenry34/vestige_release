import { Platform } from 'react-native';

interface Config {
  API_URL: string;
  SOCKET_URL: string;
  WEBSITE_URL: string; // Added for subscription management
  STRIPE_PUBLISHABLE_KEY: string;
  S3_BUCKET: string;
  CLOUDFRONT_URL: string;
  APP_NAME: string;
  ENVIRONMENT: string;
  DEBUG_MODE: boolean;
  API_TIMEOUT: number;
  AUTH_TIMEOUT: number; // Separate timeout for auth requests
  UPLOAD_TIMEOUT: number; // Separate timeout for file uploads
  CACHE_TTL: number;
  MAX_FILE_SIZE: number;
  SUPPORTED_IMAGE_TYPES: string[];
  SUPPORTED_VIDEO_TYPES: string[];
}

// Helper to get the development API URL
const getDevelopmentApiUrl = () => {
  // Log the platform being used
  console.log('Platform:', Platform.OS);
  
  // Use appropriate API for development based on platform
  let url;
  if (Platform.OS === 'web') {
    // For web, use the production API
    url = 'https://api.vestigeapp.com/api';
  } else if (Platform.OS === 'android') {
    // For Android, also use production API
    url = 'https://api.vestigeapp.com/api';
  } else {
    // For iOS, also use production API
    url = 'https://api.vestigeapp.com/api';
  }
  
  console.log('Using API URL:', url);
  return url;
};

// Helper function to get the socket URL
const getDevelopmentSocketUrl = () => {
  // All platforms should use the production socket URL
  return 'https://api.vestigeapp.com';
};

const development: Config = {
  API_URL: 'https://api.vestigeapp.com/api', // Corrected to use vestigeapp.com domain over HTTPS
  SOCKET_URL: 'https://api.vestigeapp.com', // Corrected to use vestigeapp.com domain over HTTPS
  WEBSITE_URL: 'https://www.getvestige.com', // Assuming preview uses the production website URL
  STRIPE_PUBLISHABLE_KEY: 'pk_live_51PsBM7Ixc2sWuN3M1OBv5x4UoPNZuHeFqANYUBlL5sjNR82nRUBgA9RBxtcs3OIAGiJ2p53psgKSzmlBL779Vgja00k6EVK2nN',
  S3_BUCKET: process.env.S3_BUCKET || 'vestige',
  CLOUDFRONT_URL: process.env.CLOUDFRONT_URL || 'https://d39l3zp79tl0pd.cloudfront.net',
  APP_NAME: 'Vestige (Dev)',
  ENVIRONMENT: 'development',
  DEBUG_MODE: true,
  API_TIMEOUT: 30000, // 30 seconds default timeout
  AUTH_TIMEOUT: 30000, // 30 seconds for auth requests (increased from 20s)
  UPLOAD_TIMEOUT: 300000, // 5 minutes for large uploads
  CACHE_TTL: 3600, // 1 hour cache for better performance
  MAX_FILE_SIZE: Number.MAX_SAFE_INTEGER, // No file size limit
  SUPPORTED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif'],
  SUPPORTED_VIDEO_TYPES: ['video/mp4', 'video/quicktime'],
};

const preview: Config = {
  API_URL: 'https://api.vestigeapp.com/api', // Corrected to use vestigeapp.com domain over HTTPS
  SOCKET_URL: 'https://api.vestigeapp.com', // Corrected to use vestigeapp.com domain over HTTPS
  WEBSITE_URL: 'https://www.getvestige.com', // Assuming preview uses the production website URL
  STRIPE_PUBLISHABLE_KEY: 'pk_test_51PsBM7Ixc2sWuN3M9czDefqnpNhTz9AFqTpPAreUrdTc5tKRamtUqqvcR5T34IesSGEGQlSsAs7OkOrs9udB6gzN00yezTrfwN',
  S3_BUCKET: process.env.S3_BUCKET || 'vestige',
  CLOUDFRONT_URL: process.env.CLOUDFRONT_URL || 'https://d39l3zp79tl0pd.cloudfront.net',
  APP_NAME: 'Vestige (Preview)',
  ENVIRONMENT: 'preview',
  DEBUG_MODE: true,
  API_TIMEOUT: 30000, // 30 seconds default timeout
  AUTH_TIMEOUT: 30000, // 30 seconds for auth requests (increased from 20s)
  UPLOAD_TIMEOUT: 300000, // 5 minutes for large uploads
  CACHE_TTL: 300,
  MAX_FILE_SIZE: Number.MAX_SAFE_INTEGER, // No file size limit
  SUPPORTED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif'],
  SUPPORTED_VIDEO_TYPES: ['video/mp4', 'video/quicktime'],
};

const production: Config = {
  API_URL: 'https://api.vestigeapp.com/api', // Updated to use HTTPS
  SOCKET_URL: 'https://api.vestigeapp.com', // Updated to use HTTPS
  WEBSITE_URL: 'https://www.getvestige.com', // Assuming website URL remains the same
  STRIPE_PUBLISHABLE_KEY: 'pk_live_51PsBM7Ixc2sWuN3M1OBv5x4UoPNZuHeFqANYUBlL5sjNR82nRUBgA9RBxtcs3OIAGiJ2p53psgKSzmlBL779Vgja00k6EVK2nN', // Using the live key from .env
  S3_BUCKET: process.env.S3_BUCKET || 'vestige',
  CLOUDFRONT_URL: process.env.CLOUDFRONT_URL || 'https://d39l3zp79tl0pd.cloudfront.net',
  APP_NAME: 'Vestige',
  ENVIRONMENT: 'production',
  DEBUG_MODE: false,
  API_TIMEOUT: 30000, // 30 seconds default timeout
  AUTH_TIMEOUT: 30000, // 30 seconds for auth requests (increased from 20s)
  UPLOAD_TIMEOUT: 300000, // 5 minutes for large uploads
  CACHE_TTL: 3600,
  MAX_FILE_SIZE: Number.MAX_SAFE_INTEGER, // No file size limit
  SUPPORTED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif'],
  SUPPORTED_VIDEO_TYPES: ['video/mp4', 'video/quicktime'],
};

const getEnvironment = (): Config => {
  // Check for environment variable set in eas.json
  const appEnv = process.env.APP_ENV;

  if (__DEV__ || appEnv === 'development') {
    return development;
  }

  if (appEnv === 'preview') {
    return preview;
  }

  return production;
};

export default getEnvironment();

// Helper functions for common operations
export const getImageUrl = (key: string | undefined | null, token?: string | null): string => {
  try {
    console.log('[config.getImageUrl] Input:', { key, token });
    
    if (!key || key === 'null') {
      console.log('[config.getImageUrl] Invalid key, using placeholder');
      return 'https://via.placeholder.com/150';
    }
    
    // Clean the key by removing any leading/trailing whitespace and slashes
    const cleanKey = key.trim().replace(/^\/+|\/+$/g, '');
    
    // If it's already a presigned URL or full URL, return it as is
    if (cleanKey.startsWith('http')) {
      console.log('[config.getImageUrl] Using existing URL:', cleanKey);
      return cleanKey;
    }
    
    const config = getEnvironment();
    console.log('[config.getImageUrl] Environment:', {
      env: config.ENVIRONMENT,
      cloudfront: config.CLOUDFRONT_URL
    });
    
    // Ensure CloudFront URL doesn't end with a slash
    const cloudfrontUrl = config.CLOUDFRONT_URL.replace(/\/+$/, '');

    // Construct the base URL without extra query parameters for now
    const finalUrl = `${cloudfrontUrl}/${cleanKey}`;
    // TODO: Re-evaluate adding specific, necessary query parameters if needed later,
    // ensuring CloudFront is configured to forward them correctly.

    console.log('[config.getImageUrl] Generated URL:', {
      key: cleanKey,
      finalUrl
    });
    
    return finalUrl;
  } catch (error) {
    console.error('[config.getImageUrl] Error generating URL:', error);
    return 'https://via.placeholder.com/150';
  }
};

export const getApiUrl = (endpoint?: string): string => {
  const config = getEnvironment();
  const baseUrl = config.API_URL.endsWith('/') ? config.API_URL.slice(0, -1) : config.API_URL;
  
  // If no endpoint is provided, just return the base URL
  if (!endpoint) {
    return baseUrl;
  }
  
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${cleanEndpoint}`;
};

export const getSocketUrl = (): string => {
  const config = getEnvironment();
  return config.SOCKET_URL;
};

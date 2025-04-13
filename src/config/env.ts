import Constants from 'expo-constants';

// Define the structure of our environment variables
interface EnvVariables {
  STRIPE_PUBLISHABLE_KEY?: string;
  S3_BUCKET?: string;
  CLOUDFRONT_URL?: string;
  APP_ENV?: string;
}

// Get environment variables from Expo's manifest
const getEnvVariables = (): EnvVariables => {
  try {
    return Constants.expoConfig?.extra || {};
  } catch (error) {
    console.warn('Error loading environment variables:', error);
    return {};
  }
};

// Validate required environment variables
const validateEnv = (env: EnvVariables): void => {
  const requiredVars = ['STRIPE_PUBLISHABLE_KEY', 'S3_BUCKET', 'CLOUDFRONT_URL'] as const;
  const missingVars = requiredVars.filter(key => !env[key]);

  if (missingVars.length > 0) {
    if (__DEV__) {
      console.warn(
        `Missing required environment variables: ${missingVars.join(', ')}\n` +
        'Using default development values.'
      );
    } else {
      throw new Error(
        `Missing required environment variables: ${missingVars.join(', ')}`
      );
    }
  }
};

// Export environment variables
const env = getEnvVariables();

// Only validate in non-development environments
if (!__DEV__) {
  validateEnv(env);
}

export default env;

// Helper function to safely access environment variables
export const getEnvVar = (key: keyof EnvVariables, fallback?: string): string => {
  const value = env[key];
  if (!value && !fallback) {
    throw new Error(`Environment variable ${key} is not defined`);
  }
  return value || fallback || '';
};

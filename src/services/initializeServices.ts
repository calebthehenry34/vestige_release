import authService from './authService';
import { updateAllServicesTokens } from './serviceManager';

let initialized = false;

export const initializeServices = async (): Promise<void> => {
  if (initialized) {
    return;
  }

  try {
    // Initialize auth service first
    const token = await authService.getAccessToken();

    // Update all registered services with the token if available
    if (token) {
      await updateAllServicesTokens(token);
    }

    initialized = true;

    if (__DEV__) {
      console.log('All services initialized successfully');
    }
  } catch (error) {
    console.error('Failed to initialize services:', error);
    throw error;
  }
};

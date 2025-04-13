import { registerService } from './serviceManager';
import axiosService from './AxiosService';
import authService from './authService';

const initWithTimeout = async (promise: Promise<any>, timeoutMs: number = 5000) => {
  let timeoutHandle: NodeJS.Timeout;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutHandle = setTimeout(() => {
      reject(new Error('Operation timed out'));
    }, timeoutMs);
  });

  try {
    await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timeoutHandle!);
  }
};

export const initializeApp = async () => {
  try {
    console.log('Starting app initialization...');

    // Initialize services with timeout
    await initWithTimeout(Promise.all([
      // Initialize auth and update token
      (async () => {
        const token = await authService.getAccessToken();
        if (token) {
          registerService(axiosService);
          await axiosService.updateToken(token);
          console.log('AxiosService registered and token updated');
        }
      })()
    ]));

    console.log('App initialization completed successfully');
  } catch (error) {
    console.error('Error during app initialization:', error);
    // Don't throw error, let the app continue with default state
  }
};

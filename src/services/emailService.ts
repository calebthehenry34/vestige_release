import axios, { AxiosInstance, AxiosError } from 'axios';
import { getApiUrl, default as getEnvironment } from '../config/config';
import NetInfo from '@react-native-community/netinfo';

class EmailService {
  private static instance: EmailService;
  private api!: AxiosInstance;

  private constructor() {
    this.initializeAxios().catch(error => {
      console.error('Failed to initialize axios:', error);
    });
  }

  private async initializeAxios(): Promise<void> {
    try {
      this.api = axios.create({
        baseURL: getApiUrl('/auth'),
        timeout: getEnvironment.API_TIMEOUT,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      // Add request interceptor
      this.api.interceptors.request.use(
        async (config) => {
          // Log request details in development
          if (__DEV__) {
            console.log('Email API Request:', {
              url: config.url,
              method: config.method,
              headers: config.headers,
              data: config.data,
              baseURL: config.baseURL
            });
          }
          return config;
        },
        (error) => {
          console.error('Email request error:', error);
          return Promise.reject(error);
        }
      );

      // Add response interceptor
      this.api.interceptors.response.use(
        (response) => {
          // Log response in development
          if (__DEV__) {
            console.log('Email API Response:', {
              status: response.status,
              data: response.data,
              headers: response.headers
            });
          }
          return response;
        },
        (error) => {
          // Log detailed error information
          console.error('Email response error:', {
            message: error.message,
            status: error.response?.status,
            data: error.response?.data,
            config: {
              url: error.config?.url,
              method: error.config?.method,
              baseURL: error.config?.baseURL
            }
          });
          return Promise.reject(error);
        }
      );
    } catch (error) {
      console.error('Failed to initialize axios interceptors:', error);
      throw error;
    }
  }

  private async retryWithBackoff<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let retries = 0;
    while (true) {
      try {
        return await operation();
      } catch (error) {
        if (error instanceof AxiosError && error.response?.status === 429 && retries < maxRetries) {
          const delay = baseDelay * Math.pow(2, retries);
          console.log(`Rate limited. Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          retries++;
          continue;
        }
        throw error;
      }
    }
  }

  private handleError(error: any): Error {
    if (error.message === 'Network request failed') {
      return new Error('Network error: Unable to connect to the server. Please check your connection and verify the server is running.');
    }
    
    if (error instanceof AxiosError) {
      if (error.response?.data?.message) {
        return new Error(error.response.data.message);
      }
    }
    
    if (error.message) {
      return new Error(error.message);
    }
    
    return new Error('An unexpected error occurred');
  }

  static getInstance(): EmailService {
    if (!EmailService.instance) {
      EmailService.instance = new EmailService();
    }
    return EmailService.instance;
  }

  async requestVerificationCode(email: string): Promise<void> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      await this.retryWithBackoff(async () => {
        await this.api.post('/request-verification', { email });
      });
    } catch (error) {
      console.error('Failed to request verification code:', error);
      throw this.handleError(error);
    }
  }

  async verifyEmail(email: string, code: string): Promise<void> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      await this.retryWithBackoff(async () => {
        await this.api.post('/verify-email', { email, code });
      });
    } catch (error) {
      console.error('Failed to verify email:', error);
      throw this.handleError(error);
    }
  }

  async requestPasswordReset(email: string): Promise<void> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      await this.retryWithBackoff(async () => {
        await this.api.post('/forgot-password', { email });
      });
    } catch (error) {
      console.error('Failed to request password reset:', error);
      throw this.handleError(error);
    }
  }

  async resetPassword(email: string, code: string, newPassword: string): Promise<void> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      await this.retryWithBackoff(async () => {
        await this.api.post('/reset-password', {
          email,
          code,
          newPassword
        });
      });
    } catch (error) {
      console.error('Failed to reset password:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Notifies the backend about an email update and triggers a transactional email
   * @param userId The user's ID
   * @param oldEmail The user's previous email address
   * @param newEmail The user's new email address
   */
  async notifyEmailUpdate(userId: string, oldEmail: string, newEmail: string): Promise<void> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      await this.retryWithBackoff(async () => {
        await this.api.post('/email-update-notification', {
          userId,
          oldEmail,
          newEmail
        });
      });
    } catch (error) {
      console.error('Failed to send email update notification:', error);
      throw this.handleError(error);
    }
  }
}

export default EmailService.getInstance();

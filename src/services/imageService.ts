import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import axios, { AxiosInstance, AxiosError } from 'axios';
import { getApiUrl, default as getEnvironment } from '../config/config';
import { Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import authService from './authService';

// Image size presets (matching backend)
const IMAGE_SIZES = {
  thumbnail: 150,
  small: 300,
  medium: 600,
  large: 1200
};

class ImageService {
  private static instance: ImageService;
  private api!: AxiosInstance;

  private constructor() {
    this.initializeAxios().catch(error => {
      console.error('Failed to initialize axios:', error);
    });
  }

  private async initializeAxios(): Promise<void> {
    try {
      // Get stored token
      const token = await authService.getAccessToken();
      
      this.api = axios.create({
        baseURL: getApiUrl('/upload'),
        // Use longer timeout for image uploads
        timeout: getEnvironment.API_TIMEOUT * 2,
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        }
      });

      // Add request interceptor
      this.api.interceptors.request.use(
        async (config) => {
          // Log request details in development
          if (__DEV__) {
            console.log('Image API Request:', {
              url: config.url,
              method: config.method,
              headers: config.headers,
              baseURL: config.baseURL
            });
          }
          return config;
        },
        (error) => {
          console.error('Image request error:', error);
          return Promise.reject(error);
        }
      );

      // Add response interceptor
      this.api.interceptors.response.use(
        (response) => {
          // Log response in development
          if (__DEV__) {
            console.log('Image API Response:', {
              status: response.status,
              data: response.data,
              headers: response.headers
            });
          }
          return response;
        },
        (error) => {
          // Log detailed error information
          console.error('Image response error:', {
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

  private async handleError(error: any): Promise<Error> {
    if (error.message === 'Network request failed') {
      return new Error('Network error: Unable to connect to the server. Please check your connection and verify the server is running.');
    }
    
    if (error instanceof AxiosError) {
      if (error.response?.status === 401) {
        // Handle unauthorized error
        await authService.removeTokens();
        return new Error('Session expired. Please log in again.');
      }
      
      if (error.response?.data?.message) {
        return new Error(error.response.data.message);
      }
    }
    
    if (error.message) {
      return new Error(error.message);
    }
    
    return new Error('An unexpected error occurred');
  }

  static getInstance(): ImageService {
    if (!ImageService.instance) {
      ImageService.instance = new ImageService();
    }
    return ImageService.instance;
  }

  async processImage(uri: string): Promise<{ uri: string; width: number; height: number }> {
    try {
      // Get image info
      const fileInfo = await FileSystem.getInfoAsync(uri);
      if (!fileInfo.exists) {
        throw new Error('Image file does not exist');
      }

      // Process image to optimize for upload
      const result = await ImageManipulator.manipulateAsync(
        uri,
        [
          // Resize to max dimension while maintaining aspect ratio
          { resize: { width: IMAGE_SIZES.large } }
        ],
        {
          compress: 0.8, // 80% quality
          format: ImageManipulator.SaveFormat.JPEG
        }
      );

      return result;
    } catch (error) {
      console.error('Image processing error:', error);
      throw new Error('Failed to process image: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  }

  async uploadImage(uri: string, type: string): Promise<string> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      return await this.retryWithBackoff(async () => {
        // Create form data
        const formData = new FormData();
        const filename = uri.split('/').pop() || 'image.jpg';
        
        formData.append('image', {
          uri,
          name: filename,
          type: 'image/jpeg'
        } as any);

        formData.append('type', type);

        // Upload to server
        const response = await this.api.post('/image', formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });

        return response.data.url;
      });
    } catch (error) {
      console.error('Image upload error:', error);
      throw this.handleError(error);
    }
  }

  async getImageDimensions(uri: string): Promise<{ width: number; height: number }> {
    try {
      const result = await ImageManipulator.manipulateAsync(
        uri,
        [], // No manipulations, just get info
        { format: ImageManipulator.SaveFormat.JPEG }
      );
      
      return {
        width: result.width,
        height: result.height
      };
    } catch (error) {
      console.error('Failed to get image dimensions:', error);
      throw new Error('Failed to get image dimensions: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  }

  calculateDimensions(originalWidth: number, originalHeight: number, maxWidth: number): { width: number; height: number } {
    const aspectRatio = originalWidth / originalHeight;
    const width = Math.min(maxWidth, originalWidth);
    const height = Math.round(width / aspectRatio);
    
    return { width, height };
  }

  async clearImageCache(): Promise<void> {
    try {
      if (Platform.OS === 'ios') {
        await ImageManipulator.manipulateAsync(
          'dummy',
          [],
          { format: ImageManipulator.SaveFormat.JPEG }
        ).catch(() => {}); // Ignore error from dummy manipulation
      }
      
      const cacheDir = FileSystem.cacheDirectory + 'ImageManipulator';
      await FileSystem.deleteAsync(cacheDir, { idempotent: true });
    } catch (error) {
      console.error('Failed to clear image cache:', error);
      throw new Error('Failed to clear image cache: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  }

  async updateToken(token: string | null) {
    if (token) {
      this.api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      if (__DEV__) {
        console.log('ImageService: Updated token', { headers: this.api.defaults.headers });
      }
    } else {
      delete this.api.defaults.headers.common['Authorization'];
      if (__DEV__) {
        console.log('ImageService: Cleared token');
      }
    }
  }
}

export default ImageService.getInstance();

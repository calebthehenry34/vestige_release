import * as FileSystem from 'expo-file-system';
import * as VideoThumbnails from 'expo-video-thumbnails';
import axios, { AxiosInstance, AxiosError } from 'axios';
import { getApiUrl, default as getEnvironment } from '../config/config';
import { Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import authService from './authService';

export interface VideoUploadProgress {
  progress: number;
  bytesUploaded: number;
  totalBytes: number;
}

class VideoService {
  private static instance: VideoService;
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
        // Use much longer timeout for video uploads
        timeout: getEnvironment.API_TIMEOUT * 4,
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
            console.log('Video API Request:', {
              url: config.url,
              method: config.method,
              headers: config.headers,
              baseURL: config.baseURL
            });
          }
          return config;
        },
        (error) => {
          console.error('Video request error:', error);
          return Promise.reject(error);
        }
      );

      // Add response interceptor
      this.api.interceptors.response.use(
        (response) => {
          // Log response in development
          if (__DEV__) {
            console.log('Video API Response:', {
              status: response.status,
              data: response.data,
              headers: response.headers
            });
          }
          return response;
        },
        (error) => {
          // Log detailed error information
          console.error('Video response error:', {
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
    baseDelay: number = 2000 // Longer base delay for video operations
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

  static getInstance(): VideoService {
    if (!VideoService.instance) {
      VideoService.instance = new VideoService();
    }
    return VideoService.instance;
  }

  async generateThumbnail(uri: string): Promise<string> {
    try {
      const { uri: thumbnailUri } = await VideoThumbnails.getThumbnailAsync(uri, {
        time: 0,
        quality: 0.8
      });
      return thumbnailUri;
    } catch (error) {
      console.error('Failed to generate video thumbnail:', error);
      throw new Error('Failed to generate video thumbnail: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  }

  async getVideoInfo(uri: string): Promise<FileSystem.FileInfo> {
    try {
      const fileInfo = await FileSystem.getInfoAsync(uri);
      if (!fileInfo.exists) {
        throw new Error('Video file does not exist');
      }
      return fileInfo;
    } catch (error) {
      console.error('Failed to get video info:', error);
      throw new Error('Failed to get video info: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  }

  async uploadVideo(
    uri: string,
    onProgress?: (progress: VideoUploadProgress) => void
  ): Promise<string> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const fileInfo = await this.getVideoInfo(uri);
      
      return await this.retryWithBackoff(async () => {
        const formData = new FormData();
        const filename = uri.split('/').pop() || 'video.mp4';

        formData.append('video', {
          uri,
          name: filename,
          type: 'video/mp4'
        } as any);

        const response = await this.api.post('/video', formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          },
          onUploadProgress: (progressEvent) => {
            if (onProgress && progressEvent.total) {
              onProgress({
                progress: progressEvent.loaded / progressEvent.total,
                bytesUploaded: progressEvent.loaded,
                totalBytes: progressEvent.total
              });
            }
          }
        });

        return response.data.url;
      });
    } catch (error) {
      console.error('Failed to upload video:', error);
      throw this.handleError(error);
    }
  }

  async getVideoDuration(uri: string): Promise<number> {
    try {
      // Note: This is a placeholder as React Native doesn't provide a direct way to get video duration
      // You might want to use a third-party library like react-native-video to get this information
      // For now, we'll return a default value
      return 0;
    } catch (error) {
      console.error('Failed to get video duration:', error);
      throw new Error('Failed to get video duration: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  }

  async validateVideo(uri: string): Promise<{ isValid: boolean; error?: string }> {
    try {
      const fileInfo = await this.getVideoInfo(uri);
      
      // Size limit (100MB)
      const MAX_SIZE = 100 * 1024 * 1024; // 100MB in bytes
      if ('size' in fileInfo && fileInfo.size > MAX_SIZE) {
        return {
          isValid: false,
          error: 'Video size exceeds 100MB limit'
        };
      }

      // Additional validations can be added here (format, duration, etc.)

      return { isValid: true };
    } catch (error) {
      console.error('Failed to validate video:', error);
      return {
        isValid: false,
        error: 'Failed to validate video: ' + (error instanceof Error ? error.message : 'Unknown error')
      };
    }
  }

  async clearVideoCache(): Promise<void> {
    try {
      const cacheDir = FileSystem.cacheDirectory + 'Video';
      await FileSystem.deleteAsync(cacheDir, { idempotent: true });
    } catch (error) {
      console.error('Failed to clear video cache:', error);
      throw new Error('Failed to clear video cache: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  }

  async updateToken(token: string | null) {
    if (token) {
      this.api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      if (__DEV__) {
        console.log('VideoService: Updated token', { headers: this.api.defaults.headers });
      }
    } else {
      delete this.api.defaults.headers.common['Authorization'];
      if (__DEV__) {
        console.log('VideoService: Cleared token');
      }
    }
  }
}

export default VideoService.getInstance();

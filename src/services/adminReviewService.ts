import axios, { AxiosInstance, AxiosError } from 'axios';
import { Platform } from 'react-native';
import config, { getApiUrl } from '../config/config';
import NetInfo from '@react-native-community/netinfo';

interface AdminReviewRequest {
  email: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  city: string;
  state: string;
  zipCode: string;
}

interface AgeVerificationRequest {
  email: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
}

interface AdminReviewResponse {
  requestId: string;
  message: string;
}

interface ReviewStatus {
  status: 'pending' | 'approved' | 'rejected';
  message?: string;
}

class AdminReviewService {
  private api!: AxiosInstance;

  constructor() {
    this.initializeAxios().catch(error => {
      console.error('Failed to initialize axios:', error);
    });
  }

  private async initializeAxios(): Promise<void> {
    try {
      // Ensure baseURL doesn't have trailing slash
      const baseURL = getApiUrl('').replace(/\/$/, '');
      if (__DEV__) {
        console.log('Initializing AdminReviewService with baseURL:', baseURL);
        // Log the platform and environment
        console.log('Platform:', Platform.OS);
        console.log('Environment:', __DEV__ ? 'development' : 'production');
      }

      this.api = axios.create({
        baseURL,
        timeout: config.API_TIMEOUT,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      // Add request interceptor
      this.api.interceptors.request.use(
        async (config) => {
          // Log request details in development
          if (__DEV__) {
            console.log('API Request:', {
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
          console.error('Request error:', error);
          return Promise.reject(error);
        }
      );

      // Add response interceptor
      this.api.interceptors.response.use(
        (response) => {
          // Log response in development
          if (__DEV__) {
            console.log('API Response:', {
              status: response.status,
              data: response.data,
              headers: response.headers
            });
          }
          return response;
        },
        (error) => {
          // Log detailed error information
          console.error('Response error:', {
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
      if (error.response?.status === 401) {
        return new Error('Session expired. Please log in again.');
      }
      
      if (error.response?.data?.error) {
        return new Error(error.response.data.error);
      }
    }
    
    if (error.message) {
      return new Error(error.message);
    }
    
    return new Error('An unexpected error occurred');
  }

  async submitReviewRequest(data: AdminReviewRequest): Promise<AdminReviewResponse> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      return await this.retryWithBackoff(async () => {
        const url = '/admin/review-requests';
        if (__DEV__) {
          console.log('Making review request to:', this.api.defaults.baseURL + url);
          console.log('Request data:', data);
        }
        const response = await this.api.post(url, data);
        return response.data;
      });
    } catch (error) {
      console.error('Failed to submit review request:', error);
      throw this.handleError(error);
    }
  }

  async submitAgeVerificationRequest(data: AgeVerificationRequest): Promise<AdminReviewResponse> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      return await this.retryWithBackoff(async () => {
        const response = await this.api.post('/admin/review-requests/age-verification', {
          ...data,
          type: 'age_verification',
          priority: 'high'
        });
        return response.data;
      });
    } catch (error) {
      console.error('Failed to submit review request:', error);
      throw this.handleError(error);
    }
  }

  async checkReviewStatus(requestId: string): Promise<ReviewStatus> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      return await this.retryWithBackoff(async () => {
        const response = await this.api.get(`/admin/review-requests/${requestId}`);
        return {
          status: response.data.status,
          message: response.data.notes
        };
      });
    } catch (error) {
      console.error('Failed to check review status:', error);
      throw this.handleError(error);
    }
  }

  async updateToken(token: string | null) {
    if (token) {
      this.api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      if (__DEV__) {
        console.log('AdminReviewService: Updated token', { headers: this.api.defaults.headers });
      }
    } else {
      delete this.api.defaults.headers.common['Authorization'];
      if (__DEV__) {
        console.log('AdminReviewService: Cleared token');
      }
    }
  }
}

export const adminReviewService = new AdminReviewService();

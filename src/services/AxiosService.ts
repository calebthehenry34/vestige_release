import axios, {
  AxiosInstance,
  InternalAxiosRequestConfig,
  AxiosError,
  AxiosRequestConfig,
  AxiosResponse,
} from 'axios';
import { Platform } from 'react-native';
import { TokenUpdatable, registerService } from './serviceManager';
// Removed direct import of authService to break potential circular dependency
// import authService from './authService';
import config from '../config/config';

// Extend the AxiosRequestConfig to include _retry property
interface RetryableRequest extends AxiosRequestConfig {
  _retry?: boolean;
  headers: any;
}

interface QueueItem {
  resolve: (value?: unknown) => void;
  reject: (error?: unknown) => void;
  config: RetryableRequest;
}

class AxiosService implements TokenUpdatable {
  private static instance: AxiosService | null = null;
  private currentToken: string | null = null;
  private axiosInstance: AxiosInstance;
  private isRefreshing: boolean = false;
  private failedQueue: QueueItem[] = [];
  private refreshTimeout: ReturnType<typeof setTimeout> | null = null;

  private constructor() {
    // Delay registration slightly using setTimeout
    setTimeout(() => {
      registerService(this);
      console.log('AxiosService registered with serviceManager (delayed)');
    }, 0);

    // Ensure baseURL has consistent format without double slashes
    const baseURL = config.API_URL.endsWith('/')
      ? config.API_URL
      : `${config.API_URL}/`;

    this.axiosInstance = axios.create({
      baseURL: baseURL,
      timeout: 120000, // 2 minutes for large uploads
      timeoutErrorMessage: 'Request timed out. Please check your connection.',
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Log initial configuration
    console.log('AxiosService initialized with:', {
      baseURL: this.axiosInstance.defaults.baseURL,
      timeout: this.axiosInstance.defaults.timeout,
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    // Request interceptor
    this.axiosInstance.interceptors.request.use(
      (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
        // Add authentication token
        const hasCurrentToken = !!this.currentToken; // Check before potentially setting
        if (hasCurrentToken) {
          config.headers.Authorization = `Bearer ${this.currentToken}`;
        } else {
          // Explicitly delete if no token, just in case
          delete config.headers.Authorization;
        }

        // Log token status and header state *before* returning config
        console.log(
          `[Axios Interceptor] Request to ${config.url}: Token present? ${hasCurrentToken}. Auth header set? ${!!config.headers.Authorization}`
        );

        // Fix URL path to prevent double slashes when combining baseURL with URL
        if (
          config.url &&
          config.url.startsWith('/') &&
          config.baseURL?.endsWith('/')
        ) {
          config.url = config.url.substring(1); // Remove leading slash from URL path
        }

        // Handle FormData for React Native (Native Only - Web handled differently now)
        if (Platform.OS !== 'web' && config.data instanceof FormData) {
          // Set proper headers for multipart form data
          config.headers['Accept'] = 'application/json';
          // Let Axios handle Content-Type for FormData on native
          // config.headers['Content-Type'] = 'multipart/form-data';

          // Remove size limits for form data
          config.maxContentLength = Infinity;
          config.maxBodyLength = Infinity;

          // Increase timeout for large uploads
          config.timeout = 120000; // 2 minutes for uploads

          // Log FormData contents for debugging (optional)
          // console.log('[AxiosService] Native FormData request:', { /* ... logging details ... */ });
        }
        // Log detailed request information
        console.log('[AxiosService] Making request:', {
          method: config.method,
          url: config.url,
          baseURL: config.baseURL,
          fullURL:
            config.baseURL && config.url
              ? `${config.baseURL}${config.url}`
              : config.url || config.baseURL,
          hasToken: !!this.currentToken,
          headers: config.headers,
          // Avoid logging large FormData/base64 data
          data:
            config.data instanceof FormData
              ? '[FormData]'
              : typeof config.data === 'string' && config.data.length > 1000
                ? '[Truncated Data]'
                : config.data,
        });
        return config;
      },
      (error: AxiosError): Promise<AxiosError> => {
        console.error('[AxiosService] Request interceptor error:', error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.axiosInstance.interceptors.response.use(
      (response: AxiosResponse): AxiosResponse => {
        // Log detailed successful response
        console.log('[AxiosService] Received response:', {
          status: response.status,
          statusText: response.statusText,
          url: response.config.url,
          method: response.config.method,
          // headers: response.headers, // Avoid logging all headers
          // data: response.data, // Avoid logging potentially large data
          config: {
            baseURL: response.config.baseURL,
            url: response.config.url,
            fullURL: `${response.config.baseURL || ''}${response.config.url || ''}`,
            method: response.config.method,
            // headers: response.config.headers // Avoid logging all headers
          },
        });
        return response;
      },
      async (error: any): Promise<any> => {
        console.log('errormessagebin',error)
        // Check if this is a cancellation error, which doesn't need detailed logging
        if (axios.isCancel(error)) {
          console.log(
            '[AxiosService] Request was canceled by a newer request (normal during rapid refreshes)'
          );
          return Promise.reject(error); // Propagate cancellation
        } else {
          // For other errors, log relevant details
          console.error('[AxiosService] Request failed:', {
            message: error.message,
            code: error.code,
            url: error.config?.url,
            method: error.config?.method,
            status: error.response?.status,
            responseData: error.response?.data,
          });
        }

        // Handle specific error cases
        if (error.response?.status === 404) {
          const config = error.config;
          const baseURL = config?.baseURL ?? 'N/A';
          const url = config?.url ?? 'N/A';
          const fullURL = `${baseURL.endsWith('/') ? baseURL : baseURL + '/'}${url.startsWith('/') ? url.substring(1) : url}`;
          console.error(
            `[AxiosService] Endpoint not found (404): Method=${config?.method?.toUpperCase()}, URL=${fullURL}`
          );
          return Promise.reject({
            response: {
              status: 404,
              data: {
                error: 'Not Found',
                message:
                  'The requested endpoint was not found. Please check the API configuration.',
              },
            },
          });
        }

        // Handle network errors and timeouts
        if (error.code === 'ECONNABORTED' || !error.response) {
          const isTimeout = error.code === 'ECONNABORTED';
          return Promise.reject({
            response: {
              status: 503, // Service Unavailable or Gateway Timeout might be appropriate
              data: {
                error: isTimeout ? 'Upload Timeout' : 'Network Error',
                message: isTimeout
                  ? 'Upload timed out. Please try again with a smaller file or better connection.'
                  : 'Network error occurred. Please check your connection.',
              },
            },
          });
        }

        // Handle specific upload errors
        if (error.response?.status === 413) {
          return Promise.reject({
            response: {
              status: 413,
              data: {
                error: 'File Too Large',
                message:
                  'The image file is too large. Please choose a smaller image or compress it.',
              },
            },
          });
        }

        if (error.response?.status === 415) {
          return Promise.reject({
            response: {
              status: 415,
              data: {
                error: 'Unsupported Media Type',
                message:
                  'The selected file type is not supported. Please use JPEG or PNG images.',
              },
            },
          });
        }

        const originalRequest = error.config as RetryableRequest;
        if (!originalRequest) {
          return Promise.reject(error);
        }

        // Handle 401 errors (Token Refresh Logic - Simplified for clarity, ensure your actual logic is robust)
        if (error.response?.status === 401 && !originalRequest._retry) {
          const isBackgroundRequest =
            originalRequest.url?.includes('/verify') ||
            originalRequest.url?.includes('/settings') ||
            (originalRequest.headers &&
              originalRequest.headers['X-Background-Request']);

          if (isBackgroundRequest) {
            console.log(
              'Background request authentication failure, returning graceful error'
            );
            return Promise.reject({
              response: {
                status: 401,
                data: {
                  error: 'auth_background_failure',
                  message: 'Authentication needed',
                },
              },
            });
          }

          if (this.isRefreshing) {
            try {
              return await new Promise((resolve, reject) => {
                this.failedQueue.push({
                  resolve,
                  reject,
                  config: originalRequest,
                });
              });
            } catch (queueError) {
              throw {
                response: {
                  status: 401,
                  data: {
                    error: 'Authentication timeout',
                    message: 'Authentication check timed out.',
                  },
                },
              };
            }
          }

          originalRequest._retry = true;
          this.isRefreshing = true;

          try {
            console.log('[AxiosService] Trying to import auth service');
            // Dynamically import authService to avoid circular dependency
            const authServiceModule = await require('./authService');
            const authService = authServiceModule.default;

            // Supabase and the AuthContext handle token refresh automatically
            console.log('[AxiosService] Checking current auth state');

            // Get the current token (which should be fresh thanks to Supabase auto-refresh)
            const currentToken = await authService.getAccessToken();

            // If no token is available, we can't proceed
            if (!currentToken) {
              console.error('[AxiosService] No token available');
              throw new Error('No token available');
            }

            console.log('[AxiosService] Token retrieved successfully');

            // Update token in our service
            await this.updateToken(currentToken);

            // Update the request authorization header
            originalRequest.headers.Authorization = `Bearer ${currentToken}`;

            // Process queued requests with the new token
            this.processQueue(true);

            // Retry the original request with the new token
            return this.axiosInstance(originalRequest);
          } catch (refreshError) {
            this.processQueue(false); // Reject queue on refresh failure
            throw {
              response: {
                status: 401,
                data: {
                  error: 'Session expired',
                  message: 'Your session has expired. Please log in again.',
                },
              },
            };
          } finally {
            this.isRefreshing = false;
          }
        }

        return Promise.reject(error); // Reject other errors
      }
    );
  }

  private processQueue(shouldProceed: boolean): void {
    try {
      const currentQueue = [...this.failedQueue]; // Create a copy
      this.failedQueue = []; // Clear queue

      for (const request of currentQueue) {
        if (shouldProceed) {
          request.resolve(this.axiosInstance(request.config));
        } else {
          request.reject(new Error('Token refresh failed'));
        }
      }
    } catch (error) {
      console.error('Error processing queue:', error);
      // Ensure any remaining requests are rejected
      while (this.failedQueue.length) {
        const request = this.failedQueue.shift();
        request?.reject(new Error('Queue processing error'));
      }
    }
  }

  public static getInstance(): AxiosService {
    if (!AxiosService.instance) {
      AxiosService.instance = new AxiosService();
    }
    return AxiosService.instance;
  }

  public getAxiosInstance(): AxiosInstance {
    return this.axiosInstance;
  }

  // Public method to get the current token
  public getCurrentToken(): string | null {
    return this.currentToken;
  }

  public async updateToken(token: string | null): Promise<void> {
    this.currentToken = token;
    if (token) {
      this.axiosInstance.defaults.headers.common['Authorization'] =
        `Bearer ${token}`;
    } else {
      delete this.axiosInstance.defaults.headers.common['Authorization'];
    }
  }
}

// Export the singleton instance
const axiosService = AxiosService.getInstance();

// Export the configured axios instance for use by other services
export const api = axiosService.getAxiosInstance();

export default axiosService;

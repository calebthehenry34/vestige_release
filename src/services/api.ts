import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_URL, API_TIMEOUT, UPLOAD_TIMEOUT } from '../config';

const api = axios.create({
  baseURL: API_URL,
  timeout: API_TIMEOUT || 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  // If the request has FormData, adjust headers and timeout
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
    config.timeout = UPLOAD_TIMEOUT;
    console.log('[API] FormData request:', {
      url: config.url,
      method: config.method,
      formData: [...(config.data as any)._parts].map(([key, value]: [string, any]) => ({
        key,
        type: typeof value,
        value: typeof value === 'object' ? '[File]' : value
      }))
    });
  } else {
    console.log('[API] Request:', {
      url: config.url,
      method: config.method,
      data: config.data
    });
  }
  
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => {
    // Check for refreshed token in headers
    const newToken = response.headers['x-refreshed-token'];
    if (newToken) {
      SecureStore.setItemAsync('access_token', newToken);
    }
    console.log('[API] Response:', {
      url: response.config.url,
      status: response.status,
      data: response.data
    });
    return response;
  },
  async (error) => {
    console.error('[API] Request failed:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      data: error.response?.data
    });
    const originalRequest = error.config;

    // If error is 401 and we haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Get refresh token
        const refreshToken = await SecureStore.getItemAsync('refresh_token');
        if (!refreshToken) {
          throw new Error('No refresh token');
        }

        // Try to refresh token
        const response = await axios.post(`${API_URL}/auth/refresh`, {
          refreshToken,
        });

        const { token } = response.data;
        await SecureStore.setItemAsync('access_token', token);

        // Retry original request with new token
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      } catch (refreshError) {
        // If refresh fails, clear tokens and reject
        await Promise.all([
          SecureStore.deleteItemAsync('access_token'),
          SecureStore.deleteItemAsync('refresh_token')
        ]);
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

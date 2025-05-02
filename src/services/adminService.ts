import axios from 'axios';

import { getApiUrl } from '../config/config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axiosService from './AxiosService';

class AdminService {
  private token: string | null = null;
  // Removed baseUrl property and constructor

  async updateToken(token: string | null) {
    this.token = token;
    console.log('AdminService: Updated token', { token });
  }

  private async getHeaders() {
    try {
      if (!this.token) {
        // Try to get token directly from AsyncStorage
        const storedToken = await AsyncStorage.getItem('authToken');
        if (storedToken) {
          this.token = storedToken;
          console.log('AdminService: Got token from AsyncStorage');
        }
      }

      // Use the axios instance directly to get the authorization header
      if (!this.token) {
        const authHeader =
          axiosService.getAxiosInstance().defaults.headers.common[
            'Authorization'
          ];
        if (authHeader && typeof authHeader === 'string') {
          // Extract token from 'Bearer TOKEN' format
          const tokenMatch = authHeader.match(/Bearer\s+(.+)/i);
          if (tokenMatch && tokenMatch[1]) {
            this.token = tokenMatch[1];
            console.log('AdminService: Got token from axios default headers');
          }
        }
      }

      if (!this.token) {
        console.warn('AdminService: No authentication token available');
      }

      return {
        'Content-Type': 'application/json',
        Authorization: this.token ? `Bearer ${this.token}` : '',
      };
    } catch (error) {
      console.error('AdminService: Error getting headers', error);
      return {
        'Content-Type': 'application/json',
      };
    }
  }

  private async makeRequest(method: string, url: string, data?: any) {
    const headers = await this.getHeaders();

    // Use the imported getApiUrl helper function
    // Ensure the endpoint starts with a slash if 'url' doesn't
    const endpoint = url.startsWith('/') ? `/admin${url}` : `/admin/${url}`;
    const fullUrl = getApiUrl(endpoint);

    console.log('Admin API Request:', {
      method,
      url, // Original relative URL
      endpoint, // Constructed endpoint for getApiUrl
      fullUrl, // Final URL from getApiUrl
      headers,
      data,
    });

    // Add extra logging right before the axios call
    console.log('Admin API Request - Final URL Check:', fullUrl);

    try {
      const response = await axios({
        method,
        url: fullUrl, // Use the logged fullUrl
        headers,
        data,
      });

      return response.data;
    } catch (error: any) {
      console.error('Admin API Response Error:', {
        status: error.response?.status,
        url,
        headers,
        data: error.response?.data,
      });
      throw error;
    }
  }

  async getAnalytics() {
    try {
      return await this.makeRequest('get', '/analytics');
    } catch (error) {
      console.error('Failed to get analytics:', error);
      throw new Error('Failed to fetch analytics: ' + error);
    }
  }

  async getUsers(page = 1, limit = 10) {
    try {
      return await this.makeRequest(
        'get',
        `/users?page=${page}&limit=${limit}`
      );
    } catch (error) {
      console.error('Failed to get users:', error);
      throw error;
    }
  }

  async getUserDetails(userId: string) {
    try {
      return await this.makeRequest('get', `/users/${userId}`);
    } catch (error) {
      console.error('Failed to get user details:', error);
      throw error;
    }
  }

  async toggleUserBlock(userId: string) {
    try {
      return await this.makeRequest('patch', `/users/${userId}/block`);
    } catch (error) {
      console.error('Failed to toggle user block:', error);
      throw error;
    }
  }

  async getPosts(page = 1, limit = 10) {
    try {
      return await this.makeRequest(
        'get',
        `/posts?page=${page}&limit=${limit}`
      );
    } catch (error) {
      console.error('Failed to get posts:', error);
      throw error;
    }
  }

  async deletePost(postId: string) {
    try {
      return await this.makeRequest('delete', `/posts/${postId}`);
    } catch (error) {
      console.error('Failed to delete post:', error);
      throw error;
    }
  }

  async getReports(filter = 'all', range = 'week') {
    try {
      return await this.makeRequest(
        'get',
        `/reports?filter=${filter}&range=${range}`
      );
    } catch (error) {
      console.error('Failed to get reports:', error);
      throw error;
    }
  }

  async resolveReport(reportId: string, action: 'resolve' | 'dismiss') {
    try {
      return await this.makeRequest('post', `/reports/${reportId}/${action}`);
    } catch (error) {
      console.error('Failed to resolve report:', error);
      throw error;
    }
  }

  async getSecuritySettings() {
    try {
      return await this.makeRequest('get', `/security-settings`);
    } catch (error) {
      console.error('Failed to get security settings:', error);
      throw error;
    }
  }

  async updateSecuritySetting(
    settingId: string,
    updates: { enabled?: boolean; value?: number }
  ) {
    try {
      return await this.makeRequest(
        'patch',
        `/security-settings/${settingId}`,
        updates
      );
    } catch (error) {
      console.error('Failed to update security setting:', error);
      throw error;
    }
  }

  async searchUsers(query: string, limit = 10) {
    try {
      return await this.makeRequest(
        'get',
        `/users/search?query=${encodeURIComponent(query)}&limit=${limit}`
      );
    } catch (error) {
      console.error('Failed to search users:', error);
      throw error;
    }
  }

  async createUser(userData: {
    email: string;
    username: string;
    firstName: string;
    lastName: string;
    password: string;
    isAdmin?: boolean;
  }) {
    try {
      return await this.makeRequest('post', '/users', userData);
    } catch (error) {
      console.error('Failed to create user:', error);
      throw error;
    }
  }

  async updateUser(
    userId: string,
    updates: {
      email?: string;
      username?: string;
      firstName?: string;
      lastName?: string;
      password?: string;
      isAdmin?: boolean;
      subscriptionTier?: string;
    }
  ) {
    try {
      // Use PATCH instead of PUT, and since there's no general update endpoint,
      // we'll pass the updates as query parameters to a custom update endpoint
      return await this.makeRequest(
        'patch',
        `/users/${userId}/update`,
        updates
      );
    } catch (error) {
      console.error('Failed to update user:', error);
      throw error;
    }
  }

  async deleteUser(userId: string, permanentDelete: boolean = false) {
    try {
      return await this.makeRequest(
        'delete',
        `/users/${userId}?permanent=${permanentDelete}`
      );
    } catch (error) {
      console.error('Failed to delete user:', error);
      throw error;
    }
  }

  async suspendUser(userId: string, duration: number) {
    try {
      return await this.makeRequest('post', `/users/${userId}/suspend`, {
        duration,
      });
    } catch (error) {
      console.error('Failed to suspend user:', error);
      throw error;
    }
  }

  async unsuspendUser(userId: string) {
    try {
      return await this.makeRequest('post', `/users/${userId}/unsuspend`);
    } catch (error) {
      console.error('Failed to unsuspend user:', error);
      throw error;
    }
  }

  // --- Health Check Methods ---
  async checkSystemHealth(encodedSystemName: string) {
    try {
      // The makeRequest method already adds the /api/admin prefix
      return await this.makeRequest(
        'get',
        `/health/check/${encodedSystemName}`
      );
    } catch (error) {
      console.error(
        `Failed to check health for system ${decodeURIComponent(encodedSystemName)}:`,
        error
      );
      // Re-throw the error so the calling component can handle it
      throw error;
    }
  }

  async updateEncryptionCheckFrequency(hours: number) {
    try {
      return await this.makeRequest('post', '/health/encryption-frequency', {
        hours,
      });
    } catch (error) {
      console.error('Failed to update encryption check frequency:', error);
      throw error;
    }
  }

  async runAllHealthChecks() {
    try {
      // The makeRequest method already adds the /api/admin prefix
      return await this.makeRequest('get', '/health/check-all');
    } catch (error) {
      console.error('Failed to run all health checks:', error);
      // Re-throw the error so the calling component can handle it
      throw error;
    }
  }

  async getLatestSystemStatuses() {
    try {
      // The makeRequest method already adds the /api/admin prefix
      return await this.makeRequest('get', '/health/latest');
    } catch (error) {
      console.error('Failed to get latest system statuses:', error);
      // Re-throw the error so the calling component can handle it
      throw error;
    }
  }
  // --- End Health Check Method ---
}

export default new AdminService();

import { api } from './AxiosService';
import axios, { AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

class SettingsService {
  // Privacy Settings
  async getPrivacySettings() {
    try {
      const response = await api.get('/settings');
      console.log('Raw settings response:', response.data);

      // Handle case where response might not have expected structure
      if (!response.data || typeof response.data !== 'object') {
        console.warn('Invalid response data, using default privacy settings');
        return {
          isPrivate: false,
          showFollowersFollowing: true
        };
      }

      // Handle case where privacy field might be missing
      if (!response.data.privacy || typeof response.data.privacy !== 'object') {
        console.warn('Missing privacy field in settings, using default privacy settings');
        return {
          isPrivate: false,
          showFollowersFollowing: true
        };
      }

      const { profileVisibility, showFollowersFollowing } = response.data.privacy;

      // Map the response to our frontend format with fallbacks
      const mappedSettings = {
        isPrivate: profileVisibility === 'private',
        showFollowersFollowing: showFollowersFollowing !== undefined ? showFollowersFollowing : true
      };

      console.log('Mapped settings:', mappedSettings);
      return mappedSettings;
    } catch (error) {
      if (error instanceof AxiosError) {
        console.error('Settings fetch error:', error.message);
        if (error.response) {
          console.error('Error response:', error.response.data);
        }
      } else {
        console.error('Settings fetch error:', error);
      }
      throw error;
    }
  }

  async updatePrivacySettings(settings: {
    isPrivate: boolean;
    showFollowersFollowing?: boolean;
  }) {
    try {
      console.log('Updating privacy settings:', settings);
      
      // Create request body with proper typing
      const requestBody: {
        privacy: {
          profileVisibility: string;
          showFollowersFollowing?: boolean;
        }
      } = {
        privacy: {
          profileVisibility: settings.isPrivate ? 'private' : 'public'
        }
      };
      
      // Add showFollowersFollowing if it's defined
      if (settings.showFollowersFollowing !== undefined) {
        requestBody.privacy.showFollowersFollowing = settings.showFollowersFollowing;
      }
      
      console.log('Request body:', requestBody);
      
      // Make the request
      const response = await api.put('/settings', requestBody);

      console.log('Raw backend response:', response.data);

      // Verify response structure
      if (!response.data?.privacy) {
        console.error('Invalid response:', response.data);
        throw new Error('Invalid response format from server');
      }

      const { privacy } = response.data;
      
      // Validate privacy settings
      if (!privacy.profileVisibility || !['public', 'private'].includes(privacy.profileVisibility)) {
        console.error('Invalid profileVisibility:', privacy.profileVisibility);
        throw new Error('Invalid privacy settings from server');
      }

      // Map response to frontend format
      const mappedSettings = {
        isPrivate: privacy.profileVisibility === 'private',
        showFollowersFollowing: privacy.showFollowersFollowing !== undefined ? 
          privacy.showFollowersFollowing : true
      };

      console.log('Mapped settings:', mappedSettings);
      
      // Verify the state matches what we expect
      if (mappedSettings.isPrivate !== settings.isPrivate || 
          (settings.showFollowersFollowing !== undefined && 
           mappedSettings.showFollowersFollowing !== settings.showFollowersFollowing)) {
        console.error('Privacy state mismatch:', {
          requested: {
            isPrivate: settings.isPrivate,
            showFollowersFollowing: settings.showFollowersFollowing
          },
          received: {
            isPrivate: mappedSettings.isPrivate,
            showFollowersFollowing: mappedSettings.showFollowersFollowing
          },
          rawResponse: response.data
        });
        throw new Error('Server returned unexpected privacy state');
      }

      // Double check by fetching current settings
      const verifyResponse = await api.get('/settings');
      
      console.log('Verify response:', verifyResponse.data);
      
      if (verifyResponse.data?.privacy?.profileVisibility === 'private' !== settings.isPrivate) {
        console.error('Verification failed:', {
          expected: settings.isPrivate,
          actual: verifyResponse.data?.privacy?.profileVisibility === 'private'
        });
        throw new Error('Failed to verify privacy settings update');
      }

      return mappedSettings;
    } catch (error) {
      if (error instanceof AxiosError) {
        console.error('Settings update error:', error.message);
        if (error.response) {
          console.error('Error response:', error.response.data);
        }
      } else {
        console.error('Settings update error:', error);
      }
      throw error;
    }
  }

  // Followers Management
  async getFollowers(userId: string) {
    try {
      const response = await api.get(`/users/${userId}/followers`);
      return response.data;
    } catch (error) {
      console.error('Error getting followers:', error);
      throw error;
    }
  }

  async removeFollower(followerId: string) {
    try {
      const response = await api.delete(`/followers/${followerId}`);
      return response.data;
    } catch (error) {
      console.error('Error removing follower:', error);
      throw error;
    }
  }

  // Blocked Users
  async getBlockedUsers() {
    try {
      // Use proper path with single leading slash
      const response = await api.get('/users/blocked');
      return response.data || []; // Return empty array as fallback
    } catch (error) {
      console.error('Error getting blocked users:', error);
      // Return empty array to avoid UI errors
      return [];
    }
  }

  async blockUser(userId: string) {
    try {
      const response = await api.post('/users/block', { blockedUserId: userId });
      return response.data;
    } catch (error) {
      console.error('Error blocking user:', error);
      throw error;
    }
  }

  async unblockUser(userId: string) {
    try {
      const response = await api.delete(`/users/block/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error unblocking user:', error);
      throw error;
    }
  }

  // Verification
  async requestVerification(data: {
    fullName: string;
    category: string;
    document: string; // base64 encoded document
  }) {
    try {
      const response = await api.post('/verification/request', data);
      return response.data;
    } catch (error) {
      console.error('Error requesting verification:', error);
      throw error;
    }
  }

  async getVerificationStatus() {
    try {
      const response = await api.get('/verification/status');
      return response.data;
    } catch (error) {
      console.error('Error getting verification status:', error);
      throw error;
    }
  }

  // Subscription
  async getSubscriptionPlans() {
    try {
      const response = await api.get('/subscription/plans');
      return response.data;
    } catch (error) {
      console.error('Error getting subscription plans:', error);
      throw error;
    }
  }

  async getCurrentSubscription() {
    try {
      const response = await api.get('/subscription/current');
      return response.data;
    } catch (error) {
      console.error('Error getting current subscription:', error);
      throw error;
    }
  }

  // Affiliate Program
  async getAffiliateStats() {
    try {
      const response = await api.get('/affiliate/stats');
      return response.data;
    } catch (error) {
      console.error('Error getting affiliate stats:', error);
      throw error;
    }
  }

  async generateAffiliateLink() {
    try {
      const response = await api.post('/affiliate/generate-link', {});
      return response.data;
    } catch (error) {
      console.error('Error generating affiliate link:', error);
      throw error;
    }
  }

  // Analytics
  async getAnalytics(timeframe: 'week' | 'month' | 'year') {
    try {
      const response = await api.get(`/analytics?timeframe=${timeframe}`);
      return response.data;
    } catch (error) {
      console.error('Error getting analytics:', error);
      throw error;
    }
  }

  // Sessions
  async getActiveSessions() {
    try {
      const response = await api.get('/sessions');
      return response.data;
    } catch (error) {
      console.error('Error getting active sessions:', error);
      throw error;
    }
  }

  async terminateSession(sessionId: string) {
    try {
      const response = await api.delete(`/sessions/${sessionId}`);
      return response.data;
    } catch (error) {
      console.error('Error terminating session:', error);
      throw error;
    }
  }
}

const settingsService = new SettingsService();
export default settingsService;

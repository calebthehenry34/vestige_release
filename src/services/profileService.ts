import axios from 'axios';
import { API_URL } from '../config';
import imageService from './imageService';

export interface Profile {
  _id: string;
  username: string;
  displayName?: string;
  bio?: string;
  avatar?: string;
  website?: string;
  location?: string;
  social?: {
    instagram?: string;
    twitter?: string;
    youtube?: string;
  };
  isVerified: boolean;
  isCreator: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  createdAt: Date;
}

export interface ProfileStats {
  followers: number;
  following: number;
  posts: number;
  likes: number;
  views: number;
}

class ProfileService {
  private static instance: ProfileService;

  private constructor() {}

  static getInstance(): ProfileService {
    if (!ProfileService.instance) {
      ProfileService.instance = new ProfileService();
    }
    return ProfileService.instance;
  }

  /**
   * Get user profile by username
   * @param username Username to fetch
   */
  async getProfile(username: string): Promise<Profile> {
    try {
      const response = await axios.get(`${API_URL}/users/${username}`);
      return response.data;
    } catch (error) {
      console.error('Failed to get profile:', error);
      throw error;
    }
  }

  /**
   * Update user profile
   * @param updates Profile updates
   */
  async updateProfile(updates: Partial<Profile>): Promise<Profile> {
    try {
      // Note: Backend route is /api/users/me/profile
      const response = await axios.put(`${API_URL}/users/me/profile`, updates);
      return response.data;
    } catch (error) {
      console.error('Failed to update profile:', error);
      throw error;
    }
  }

  /**
   * Update profile avatar
   * @param imageUri Local image URI
   */
  async updateAvatar(imageUri: string): Promise<string> {
    try {
      // Process image before upload
      const processedImage = await imageService.processImage(imageUri);
      
      // Upload to server
      const avatarUrl = await imageService.uploadImage(processedImage.uri, 'avatar');
      
      // Update profile with new avatar
      await this.updateProfile({ avatar: avatarUrl });
      
      return avatarUrl;
    } catch (error) {
      console.error('Failed to update avatar:', error);
      throw error;
    }
  }

  /**
   * Get profile statistics
   */
  async getStats(): Promise<ProfileStats> {
    try {
      const response = await axios.get(`${API_URL}/profile/stats`);
      return response.data;
    } catch (error) {
      console.error('Failed to get profile stats:', error);
      throw error;
    }
  }

  /**
   * Follow a user
   * @param userId User ID to follow
   */
  async followUser(userId: string): Promise<void> {
    try {
      await axios.post(`${API_URL}/users/${userId}/follow`);
    } catch (error) {
      console.error('Failed to follow user:', error);
      throw error;
    }
  }

  /**
   * Unfollow a user
   * @param userId User ID to unfollow
   */
  async unfollowUser(userId: string): Promise<void> {
    try {
      await axios.post(`${API_URL}/users/${userId}/unfollow`);
    } catch (error) {
      console.error('Failed to unfollow user:', error);
      throw error;
    }
  }

  /**
   * Get user's followers
   * @param username Username to get followers for
   * @param page Page number for pagination
   */
  async getFollowers(username: string, page: number = 1): Promise<Profile[]> {
    try {
      const response = await axios.get(`${API_URL}/users/${username}/followers`, {
        params: { page }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to get followers:', error);
      throw error;
    }
  }

  /**
   * Get user's following
   * @param username Username to get following for
   * @param page Page number for pagination
   */
  async getFollowing(username: string, page: number = 1): Promise<Profile[]> {
    try {
      const response = await axios.get(`${API_URL}/users/${username}/following`, {
        params: { page }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to get following:', error);
      throw error;
    }
  }

  /**
   * Check if current user follows another user
   * @param userId User ID to check
   */
  async checkFollowing(userId: string): Promise<boolean> {
    try {
      // Note: Backend route is /api/users/:userId/follow-status
      const response = await axios.get(`${API_URL}/users/${userId}/follow-status`);
      return response.data.isFollowing;
    } catch (error) {
      console.error('Failed to check following status:', error);
      throw error;
    }
  }

  /**
   * Block a user
   * @param userId User ID to block
   */
  async blockUser(userId: string): Promise<void> {
    try {
      // Note: Backend route is POST /api/users/block (expects userId in body)
      await axios.post(`${API_URL}/users/block`, { userId });
    } catch (error) {
      console.error('Failed to block user:', error);
      throw error;
    }
  }

  /**
   * Unblock a user
   * @param userId User ID to unblock
   */
  async unblockUser(userId: string): Promise<void> {
    try {
      // Note: Backend route is DELETE /api/users/block/:userId
      await axios.delete(`${API_URL}/users/block/${userId}`);
    } catch (error) {
      console.error('Failed to unblock user:', error);
      throw error;
    }
  }

  /**
   * Get blocked users
   */
  async getBlockedUsers(): Promise<Profile[]> {
    try {
      const response = await axios.get(`${API_URL}/users/blocked`);
      return response.data;
    } catch (error) {
      console.error('Failed to get blocked users:', error);
      throw error;
    }
  }
}

export default ProfileService.getInstance();

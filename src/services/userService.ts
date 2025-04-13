import { AxiosError } from 'axios';
import axios from 'axios'; // Import base axios
import { Platform } from 'react-native';
import config, { getApiUrl } from '../config/config';
import NetInfo from '@react-native-community/netinfo';
import { User as BaseUser, UserProfile } from '../types/user';
import { api } from './AxiosService'; // Axios instance for most requests
import axiosService from './AxiosService'; // Import the singleton instance for token access
import * as FileSystem from 'expo-file-system';
import FollowRequestService from './followRequestService';
import { Buffer } from 'buffer'; // Import Buffer for base64 handling

export type User = BaseUser;

export interface UserSettings {
  notifications: {
    push: boolean;
    email: boolean;
  };
  privacy: {
    profileVisibility: 'public' | 'private';
    showFollowersFollowing?: boolean;
    showLikesModal?: boolean;
  };
  theme: 'light' | 'dark' | 'system';
}

export interface UserDetails {
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  city?: string;
  state?: string;
  bio?: string;
  followingIds?: string[];
}

const mapMongoUser = (data: any): User => {
  // console.log('Mapping user data:', JSON.stringify(data, null, 2)); // Keep commented unless debugging needed
  const userId = data._id || data.id;
  const missingFields = ['username', 'email'].filter(field => !data[field]);
  if (!userId) missingFields.push('id/_id');
  if (missingFields.length > 0) {
    console.error('Missing required fields:', missingFields, 'in data:', data);
    throw new Error(`Invalid profile data: Missing required fields: ${missingFields.join(', ')}`);
  }
  const isAdmin = data.email === 'admin@vestige.com' ? true : Boolean(data.isAdmin);
  let firstName = data.firstName;
  let lastName = data.lastName;
  if (data.name && (!firstName || !lastName)) {
    const nameParts = data.name.split(' ');
    firstName = firstName || nameParts[0] || '';
    lastName = lastName || nameParts.slice(1).join(' ') || '';
  }
  return {
    _id: userId, id: userId, username: data.username, email: data.email,
    firstName: firstName || '', lastName: lastName || '',
    dateOfBirth: data.dateOfBirth || undefined, city: data.city || '', state: data.state || '',
    bio: data.bio || '', profilePicture: data.profilePicture || undefined,
    isAdmin: isAdmin, onboardingComplete: data.onboardingComplete || false,
    createdAt: data.createdAt || new Date().toISOString(), updatedAt: data.updatedAt || new Date().toISOString(),
    followersCount: data.followersCount || 0, followingCount: data.followingCount || 0,
    postsCount: data.postsCount || 0
  };
};

class UserService {
  private static instance: UserService;
  private constructor() {}
  static getInstance(): UserService {
    if (!UserService.instance) { UserService.instance = new UserService(); }
    return UserService.instance;
  }

  async getFollowers(username: string): Promise<User[]> {
    try {
      await this.checkNetworkConnection();
      return await this.retryWithBackoff(async () => {
        const response = await api.get(`users/${username}/followers`);
        // Ensure response.data is an array before mapping
        return Array.isArray(response.data) ? response.data.map(mapMongoUser) : [];
      });
    } catch (error) {
      console.error('Failed to get followers:', error);
      throw this.handleError(error);
    }
  }

  async getFollowing(username: string): Promise<User[]> {
    try {
      await this.checkNetworkConnection();
      return await this.retryWithBackoff(async () => {
        const response = await api.get(`users/${username}/following`);
         // Ensure response.data is an array before mapping
        return Array.isArray(response.data) ? response.data.map(mapMongoUser) : [];
      });
    } catch (error) {
      console.error('Failed to get following:', error);
      throw this.handleError(error);
    }
  }

  async removeFollower(userId: string): Promise<{followersCount: number}> {
     try {
      await this.checkNetworkConnection();
      return await this.retryWithBackoff(async () => {
        const response = await api.post(`/users/${userId}/remove-follower`);
        // Ensure response.data exists and has the expected property
        return { followersCount: response.data?.followersCount ?? 0 };
      });
    } catch (error) {
      console.error('Failed to remove follower:', error);
      throw this.handleError(error);
    }
  }

  private async retryWithBackoff<T>(operation: () => Promise<T>, maxRetries: number = 3, baseDelay: number = 2000): Promise<T> {
    let retries = 0;
    let lastError: any;
    while (retries < maxRetries) {
      try {
        await this.checkNetworkConnection();
        return await operation();
      } catch (error) {
        lastError = error;
        if (error instanceof AxiosError) {
          if (error.response?.status === 401) { throw error; }
          if (error.response?.status === 429) {
            const retryAfter = error.response.headers['retry-after'];
            if (retryAfter) {
              const delayMs = parseInt(retryAfter) * 1000;
              console.log(`Rate limited. Waiting ${retryAfter} seconds before retry...`);
              await new Promise(resolve => setTimeout(resolve, delayMs));
              continue;
            }
          }
          if (error.response?.status && error.response.status >= 400 && error.response.status < 500) { throw error; }
        }
        retries++;
        if (retries < maxRetries) {
          const delay = baseDelay * Math.pow(2, retries - 1) * (0.5 + Math.random() * 0.5);
          console.log(`Retrying in ${Math.round(delay)}ms... (Attempt ${retries + 1}/${maxRetries})`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    throw lastError;
  }

  private async handleError(error: any): Promise<Error> {
    console.error("Handling error in UserService:", error); // Add more detailed logging
    if (error.message === 'Network request failed' || error.code === 'ERR_NETWORK') {
      return new Error('Network error: Unable to connect. Please check your connection.');
    }
    if (error instanceof AxiosError) {
      console.error("Axios error details:", {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
        code: error.code
      });
      if (error.response?.status === 401) { return new Error('Session expired. Please log in again.'); }
      // Use optional chaining and provide a default message
      const backendError = error.response?.data?.error || error.response?.data?.message;
      if (backendError) { return new Error(backendError); }
    }
    // Fallback for non-Axios errors or Axios errors without specific data
    if (error.message) { return new Error(error.message); }
    return new Error('An unexpected error occurred');
  }


  async checkNetworkConnection(): Promise<void> {
    const netInfo = await NetInfo.fetch();
    if (!netInfo.isConnected) {
      throw new Error('Network error: Please check your internet connection');
    }
  }

  // Update signature to accept optional filename
  private async validateImageUpload(imageUri: string, originalFileName?: string | null): Promise<void> {
    try {
      if (!imageUri) { throw new Error('No image selected'); }
      let isValidType = false; let blobType = ''; let finalExt = '';
      if (Platform.OS === 'web') {
        try {
          const response = await fetch(imageUri);
          if (!response.ok) throw new Error('Failed to fetch blob URI');
          const blob = await response.blob();
          if (!blob) throw new Error('Invalid image blob');
          blobType = blob.type; console.log('Web blob type:', blob.type);
          if (['image/jpeg', 'image/png'].includes(blob.type)) {
            isValidType = true; finalExt = blob.type.split('/')[1];
          } else if (!blob.type && originalFileName) {
            const ext = originalFileName.split('.').pop()?.toLowerCase();
            console.log('Web blob type empty, checking filename extension:', ext);
            if (ext && ['jpg', 'jpeg', 'png'].includes(ext)) { isValidType = true; finalExt = ext; }
          }
        } catch (fetchError) { console.error("Error fetching/validating blob on web:", fetchError); throw new Error("Could not validate image type on web."); }
      } else {
        const ext = imageUri.split('.').pop()?.toLowerCase();
        if (ext && ['jpg', 'jpeg', 'png'].includes(ext)) { isValidType = true; finalExt = ext; }
      }
      if (!isValidType) { throw new Error('Unsupported image type. Please use JPG or PNG files.'); }
      try {
        const response = await fetch(imageUri);
        if (!response.ok) { throw new Error('Failed to read image file for size check'); }
        const blob = await response.blob();
        if (!blob) { throw new Error('Invalid image file for size check'); }
        if (blob.size > config.MAX_FILE_SIZE) {
          const sizeMB = Math.round(config.MAX_FILE_SIZE / (1024 * 1024));
          throw new Error(`Image size exceeds ${sizeMB}MB limit. Please choose a smaller image.`);
        }
        console.log('Image validation successful:', { size: blob.size, maxSize: config.MAX_FILE_SIZE, extension: finalExt, type: Platform.OS === 'web' ? blobType : blob.type, uri: imageUri.substring(0, 100) + '...' });
      } catch (error) { console.error('Failed to read image for size check:', error); throw new Error('Unable to read image file for size check. Please try again.'); }
    } catch (error) { console.error('Failed to validate image:', error); throw error instanceof Error ? error : new Error('Failed to validate image upload. Please try again.'); }
  }

  async getProfile(username?: string): Promise<User> {
     try {
      await this.checkNetworkConnection();
      return await this.retryWithBackoff(async () => {
        const endpoint = username === undefined ? '/users/me' : `/users/${username}`;
        console.log('Getting profile from endpoint:', endpoint);
        const response = await api.get(endpoint);
        console.log('Profile response:', { endpoint, status: response.status, data: response.data });
        if (!response.data) { throw new Error(username === undefined ? 'No profile data found' : 'User not found'); }
        try { return mapMongoUser(response.data); } catch (error) { console.error('Failed to map user profile:', error); throw error; }
      }, 3, 1000);
    } catch (error) {
      console.error('Failed to get user profile:', error);
      if (error instanceof AxiosError && error.response?.status === 404) { throw new Error('User not found'); }
      throw this.handleError(error);
    }
  }

  async getSettings(): Promise<UserSettings> {
     try {
      await this.checkNetworkConnection();
      console.log('[UserService] Getting user settings');
      return await this.retryWithBackoff(async () => {
        // Fix: Add leading slash to ensure proper path resolution with base URL
        const response = await api.get('/users/settings');
        const defaultSettings: UserSettings = {
          notifications: { push: false, email: false },
          privacy: { profileVisibility: 'public' },
          theme: 'system'
        };
        console.log('[UserService] Got settings response:', response.status);
        // Ensure response.data is an object before spreading
        const responseData = typeof response.data === 'object' && response.data !== null ? response.data : {};
        return { ...defaultSettings, ...responseData };
      });
    } catch (error) {
      console.error('Failed to get user settings:', error);
      throw this.handleError(error);
    }
  }

  async updateSettings(settings: Partial<UserSettings>): Promise<UserSettings> {
     try {
      await this.checkNetworkConnection();
      console.log('[UserService] Updating user settings:', settings);
      return await this.retryWithBackoff(async () => {
        // Fix: Add leading slash to ensure proper path resolution with base URL
        const response = await api.put('/users/settings', settings);
        console.log('[UserService] Settings update response:', response.status);
        // Ensure response.data is an object before returning
        return typeof response.data === 'object' && response.data !== null ? response.data : {};
      });
    } catch (error) {
      console.error('Failed to update user settings:', error);
      throw this.handleError(error);
    }
  }

  async updateUserProfile(profile: { username?: string; bio?: string }): Promise<User> {
     try {
      await this.checkNetworkConnection();
      
      // Looking at the controller code, it expects specific field names
      // Including both displayName and username to cover different controller possibilities
      const payload = {
        ...(profile.username && { username: profile.username, displayName: profile.username }),
        ...(profile.bio && { bio: profile.bio })
      };
      
      console.log('Sending profile update with payload:', payload);
      
      return await this.retryWithBackoff(async () => {
        // Use the correct endpoint from routes
        const response = await api.patch('/users/profile', payload);
        
        // The backend should return the updated user directly or in a user property
        const userData = response.data.user || response.data;
        if (!userData) {
          throw new Error('No user data returned from profile update');
        }
        
        return mapMongoUser(userData);
      });
    } catch (error) {
      console.error('Failed to update user profile:', error);
      throw this.handleError(error);
    }
  }

  async checkFollowStatus(userId: string): Promise<boolean> {
     try {
      await this.checkNetworkConnection();
      return await this.retryWithBackoff(async () => {
        const isObjectId = /^[0-9a-fA-F]{24}$/.test(userId);
        let targetId = userId;
        if (!isObjectId) {
          console.log(`Looking up user ID for username to check follow status: ${userId}`);
          try {
            const userResponse = await api.get(`users/${userId}`);
            if (userResponse.data && userResponse.data._id) { targetId = userResponse.data._id; console.log(`Found user ID: ${targetId} for username: ${userId}`); }
            else { throw new Error('Could not find user ID for the provided username'); }
          } catch (error) { console.error('Error fetching user ID by username:', error); throw error; }
        }
        const response = await api.get(`users/${targetId}/follow-status`);
        console.log('Follow status check result:', response.data);
        return response.data?.isFollowing || false; // Add safe access
      });
    } catch (error) {
      console.error('Failed to check follow status:', error);
      return false; // Default to not following on error
    }
  }

  async followUser(userIdentifier: string, follow: boolean): Promise<{followersCount?: number, followingCount?: number, requestSent?: boolean}> {
     try {
      await this.checkNetworkConnection();
      return await this.retryWithBackoff(async () => {
        const isObjectId = /^[0-9a-fA-F]{24}$/.test(userIdentifier);
        let userId = userIdentifier;
        if (!isObjectId) {
          console.log(`Looking up user ID for username: ${userIdentifier}`);
          try {
            const userResponse = await api.get(`users/${userIdentifier}`);
            if (userResponse.data && userResponse.data._id) { userId = userResponse.data._id; console.log(`Found user ID: ${userId} for username: ${userIdentifier}`); }
            else { throw new Error('Could not find user ID for the provided username'); }
          } catch (error) { console.error('Error fetching user ID by username:', error); throw error; }
        }
        if (follow) {
          try {
            const response = await api.post(`users/${userId}/follow`);
            return { followersCount: response.data?.followersCount, followingCount: response.data?.followingCount };
          } catch (error: any) {
            if (error.response?.status === 403 && error.response?.data?.error?.includes('private account')) {
              const requestResponse = await FollowRequestService.sendRequest(userId);
              return { requestSent: true };
            }
            throw error;
          }
        } else {
          const response = await api.post(`users/${userId}/unfollow`);
          return { followersCount: response.data?.followersCount, followingCount: response.data?.followingCount };
        }
      });
    } catch (error) {
      console.error('Failed to update follow status:', error);
      throw this.handleError(error);
    }
  }

  // Update signature to accept optional filename
  async uploadProfilePicture(imageUri: string, originalFileName?: string | null): Promise<UserProfile & { message: string }> {
    try {
      await this.checkNetworkConnection();
      // Pass filename to validation function
      await this.validateImageUpload(imageUri, originalFileName);

      // Determine file extension and mime type (use filename as fallback if needed)
      let ext = imageUri.split('.').pop()?.toLowerCase();
      if (!ext && originalFileName) {
        ext = originalFileName.split('.').pop()?.toLowerCase();
      }
      const mimeType = ext === 'png' ? 'image/png' : (ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/jpeg');
      const fileName = `profile-${Date.now()}.${ext || 'jpg'}`;

      let uploadResponseData; // Use a different variable name for the response data

      if (Platform.OS === 'web') {
        console.log('[uploadProfilePicture] Executing WEB path using base64...');
        // --- WEB UPLOAD using base64 ---
        const token = axiosService.getCurrentToken(); // Use the public getter
        if (!token) {
          throw new Error("Authentication token not found for web upload.");
        }
        const apiUrl = `users/profile/picture-base64`; // Use the base64 endpoint

        // Fetch the blob and convert to base64
        const response = await fetch(imageUri); // Use imageUri directly
        const blob = await response.blob();
        const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });

        // Remove the data URI prefix (e.g., "data:image/png;base64,")
        const base64Data = base64.split(',')[1];
        const payload = { imageData: base64Data, contentType: mimeType };

        console.log('Uploading profile picture (WEB - base64):', { fileName, mimeType, dataLength: base64Data.length });

        const headers = {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json', // Send as JSON
        };

        console.log('Uploading profile picture (WEB - base64) - Request Details:', { apiUrl, payloadSize: base64Data.length, headers }); // Log details before sending

        // Use the main 'api' instance to send JSON payload
        const webUploadResponse = await api.post(apiUrl, payload, {
          headers: headers,
           // Use increased limit defined for /api/users in server.js
           // maxBodyLength: Infinity, // Axios might handle this based on server config now
           // maxContentLength: Infinity,
           timeout: 120000, // 2 min timeout for upload
        });

        uploadResponseData = webUploadResponse.data; // Assign response data
        console.log('[uploadProfilePicture] WEB base64 upload successful.'); // Log success

      } else {
        console.log('[uploadProfilePicture] Executing NATIVE path using FormData...');
        // --- NATIVE UPLOAD using FormData ---
        const formData = new FormData();
        const normalizedUri = Platform.OS === 'ios' && !imageUri.startsWith('file://')
          ? `file://${imageUri}`
          : imageUri;
        const file = { uri: normalizedUri, type: mimeType, name: fileName };
        formData.append('profilePicture', file as any);

        console.log('Uploading profile picture (NATIVE - FormData):', { uri: normalizedUri, fileName, mimeType });

        // Use the existing Axios instance (api) for native multipart upload
        const axiosUploadResponse = await api.post('users/profile/picture', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        uploadResponseData = axiosUploadResponse.data; // Axios puts data directly in .data
      }

      // Process response (assuming backend returns user object in 'user' field)
      if (!uploadResponseData || !uploadResponseData.user) {
         throw new Error("Invalid response received from server after upload.");
      }

      return {
        ...mapMongoUser(uploadResponseData.user),
        message: 'Profile picture successfully updated!'
      };
    } catch (error: any) {
      console.error('Failed to upload profile picture:', {
        error, message: error.message, response: error.response?.data,
        stack: error.stack, originalError: error.originalError || error,
        axiosError: error instanceof AxiosError ? { code: error.code, status: error.response?.status, data: error.response?.data, headers: error.response?.headers } : null
      });
      // Re-throw the original error or a handled error
      throw this.handleError(error);
    }
  }
}

export default UserService.getInstance();

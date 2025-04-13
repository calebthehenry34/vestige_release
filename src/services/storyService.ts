import { AxiosError } from 'axios';
import { Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import * as FileSystem from 'expo-file-system';
import { api } from './AxiosService'; // Import the configured 'api' instance directly
import { Story, StoryGroup, UserStories } from '../types/story';
import { ENDPOINTS, UPLOAD_TIMEOUT } from '../config';
import { preprocessImage } from '../utils/imageUtils';

class StoryService {
  private async retryWithBackoff<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let retries = 0;
    let lastError: any;

    while (retries <= maxRetries) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;

        if (error instanceof AxiosError) {
          if (error.response?.status === 401 || error.response?.status === 403) {
            throw error;
          }
          
          // Don't retry on 503 (Service Unavailable) as it indicates ffmpeg is missing
          if (error.response?.status === 503) {
            throw error;
          }
          
          if (!error.response || error.response.status >= 500 || error.code === 'ECONNABORTED') {
            console.log(`Network error, retrying (${retries + 1}/${maxRetries + 1})...`);
          }
          else if (error.response.status === 429) {
            console.log(`Rate limited, retrying (${retries + 1}/${maxRetries + 1})...`);
          }
          else if (error.response.status >= 400 && error.response.status < 500) {
            throw error;
          }
        }

        if (retries === maxRetries) {
          console.error('Max retries reached:', {
            error: lastError,
            retries,
            maxRetries
          });
          throw lastError;
        }

        const delay = baseDelay * Math.pow(2, retries);
        await new Promise(resolve => setTimeout(resolve, delay));
        retries++;
      }
    }

    throw lastError;
  }

  private handleError(error: any): Error {
    if (error.message === 'Network request failed') {
      return new Error('Network error: Unable to connect to the server. Please check your connection.');
    }
    
    if (error instanceof AxiosError) {
      if (error.response?.status === 401) {
        return new Error('Session expired. Please log in again.');
      }

      if (error.response?.status === 503) {
        return new Error('Story uploads are temporarily unavailable. The server is missing required video processing capabilities. Please try again later.');
      }

      if (error.response?.status === 400) {
        // Enhanced 400 error handling
        const errorMessage = error.response.data?.message;
        if (errorMessage?.includes('file size')) {
          return new Error('File size too large. Please use a smaller file or lower quality setting.');
        }
        if (errorMessage?.includes('file type') || errorMessage?.includes('mime type')) {
          return new Error('Invalid file type. Please use JPEG, PNG, or MP4 files only.');
        }
        if (errorMessage?.includes('dimensions')) {
          return new Error('Image dimensions too large. Please use a smaller image.');
        }
        // Return the server's error message if available
        if (errorMessage) {
          return new Error(`Upload failed: ${errorMessage}`);
        }
        return new Error('Invalid request. Please check your file and try again.');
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

  async createStory(
    mediaUri: string, 
    options?: {
      trimStart?: number;
      trimEnd?: number;
      text?: Array<{
        content: string;
        position: { x: number; y: number };
        style?: {
          fontSize?: number;
          color?: string;
          fontFamily?: string;
        };
      }>;
      stickers?: Array<{
        type: 'gif' | 'emoji';
        uri?: string;
        code?: string;
        position: { x: number; y: number };
        scale?: number;
      }>;
      userId?: string;
    },
    onProgress?: (progress: number) => void
  ): Promise<Story> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      return await this.retryWithBackoff(async () => {
        // Log detailed file information
        console.log('[storyService] Creating story with media:', {
          uri: mediaUri,
          isVideo: mediaUri.toLowerCase().endsWith('.mp4') || mediaUri.toLowerCase().endsWith('.mov'),
          isMovFile: mediaUri.toLowerCase().endsWith('.mov'),
          options
        });

        // Log FormData creation
        console.log('[storyService] Creating FormData');

        const formData = new FormData();
        const isVideo = mediaUri.toLowerCase().endsWith('.mp4') || mediaUri.toLowerCase().endsWith('.mov');
        const isMovFile = mediaUri.toLowerCase().endsWith('.mov');

        // Process media before upload
        let processedUri = mediaUri;
        if (!isVideo) {
          console.log('[storyService] Preprocessing image...'); // Log: Before preprocess
          try {
            processedUri = await preprocessImage(mediaUri);
            console.log('[storyService] Image preprocessing complete. Processed URI:', processedUri); // Log: After preprocess success
          } catch (preprocessError) {
            console.error('[storyService] Image preprocessing failed:', preprocessError); // Log: After preprocess error
            throw preprocessError; // Re-throw
          }
        } else {
           console.log('[storyService] Skipping image preprocessing for video.'); // Log: Skip preprocess
        }
        
        // Create file object for upload with proper MIME type and unique name
        const timestamp = Date.now();
        const randomId = Math.random().toString(36).substring(7);
        const fileObject = {
          uri: Platform.OS === 'ios' ? processedUri.replace('file://', '') : processedUri,
          type: isVideo ? (isMovFile ? 'video/quicktime' : 'video/mp4') : 'image/jpeg',
          name: `story_${timestamp}_${randomId}.${isMovFile ? 'mov' : (isVideo ? 'mp4' : 'jpg')}`
        };

        console.log('[storyService] Creating file object:', {
          ...fileObject,
          originalUri: mediaUri,
          platform: Platform.OS
        });

        // Create FormData and append media file
        formData.append('media', {
          ...fileObject,
          name: fileObject.name // Ensure name is set for proper boundary
        } as any);

        console.log('[storyService] FormData after media append:', {
          parts: [...(formData as any)._parts].map(([key, value]: [string, any]) => ({
            key,
            type: typeof value,
            isFile: value instanceof Blob,
            value: typeof value === 'object' ? '[File]' : value
          }))
        });
        console.log('[storyService] Appended media to FormData'); // Log: After media append

        // Append metadata if provided
        if (options) {
          const metadata = {
            trimStart: options.trimStart,
            trimEnd: options.trimEnd,
            text: options.text,
            stickers: options.stickers,
            userId: options.userId
          };
          console.log('[storyService] Appending metadata:', metadata);
          formData.append('metadata', JSON.stringify(metadata));
          console.log('[storyService] Appended metadata to FormData'); // Log: After metadata append
        }

        // Log final FormData structure
        console.log('[storyService] Final FormData structure:', {
          parts: [...(formData as any)._parts].map(([key, value]: [string, any]) => ({
            key,
            type: typeof value,
            isFile: value instanceof Blob,
            value: typeof value === 'object' ? '[File]' : value
          }))
        });

        // Don't try to iterate FormData - it's not iterable in React Native
        console.log('[storyService] FormData structure created with keys:', 
          [...(formData as any)._parts].map(([key]: [string, any]) => key)
        );

        try {
          console.log('[storyService] Making API request to create story...'); // Log: Before API call
          const { data } = await api.post(ENDPOINTS.STORIES.CREATE, formData, {
            timeout: UPLOAD_TIMEOUT, // Use configured upload timeout
            validateStatus: null, // Allow all status codes to get detailed error info
            onUploadProgress: (progressEvent) => {
              if (progressEvent.total) {
                const progress = progressEvent.loaded / progressEvent.total;
                onProgress?.(progress);
                console.log(`Upload Progress: ${Math.round(progress * 100)}%`);
              }
            }
          });
          console.log('[storyService] API request finished.'); // Log: After API call attempt

          // Check response status explicitly
          if (!data || (data.status && data.status >= 400)) { // Assuming backend might return { status: code, ... } on error
             console.error('[storyService] API returned error status:', { status: data?.status, responseData: data });
             throw new AxiosError('API returned error status', data?.status?.toString(), undefined, undefined, { status: data?.status, data } as any);
          }

          console.log('[storyService] Story created successfully:', data.data); // Log: Success
          return data.data;
        } catch (error) {
          // Enhanced error logging
          if (error instanceof AxiosError) {
            console.error('[storyService] Failed to create story:', {
              error: error.message,
              response: error.response?.data,
              status: error.response?.status,
              headers: error.response?.headers,
              requestData: {
                fileType: fileObject.type,
                fileName: fileObject.name,
                fileSize: await FileSystem.getInfoAsync(fileObject.uri).then((info: FileSystem.FileInfo) => 
                  info.exists ? (info as { size: number }).size : 0
                ),
                hasMetadata: !!options
              }
            });
          }
          throw error;
        }
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getFeedStories(): Promise<StoryGroup[]> {
    try {
      return await this.retryWithBackoff(async () => {
        const response = await api.get(ENDPOINTS.STORIES.GET_FEED);
        // Ensure consistent response structure and filter out empty responses
        return (response.data?.data || []).filter((group: StoryGroup) => group._id !== null && group.user !== null);
      });
    } catch (error) {
      console.error('Failed to fetch feed stories:', error);
      throw this.handleError(error);
    }
  }

  async getUserStories(userId: string): Promise<UserStories> {
    try {
      return await this.retryWithBackoff(async () => {
        const { data } = await api.get(ENDPOINTS.STORIES.GET_USER_STORIES(userId));
        // Ensure consistent response structure
        return {
          stories: data.data.stories || [],
          hasUnviewed: data.data.hasUnviewed || false,
          user: data.data.user || null
        };
      });
    } catch (error) {
      console.error('Failed to fetch user stories:', error);
      throw this.handleError(error);
    }
  }

  async viewStory(storyId: string): Promise<Story> {
    try {
      return await this.retryWithBackoff(async () => {
        const { data } = await api.post(ENDPOINTS.STORIES.VIEW(storyId));
        return data.data;
      });
    } catch (error) {
      console.error('Failed to mark story as viewed:', error);
      throw this.handleError(error);
    }
  }

  async likeStory(storyId: string): Promise<Story> {
    console.log(`[storyService] likeStory called for storyId: ${storyId}`); // Log entry
    try {
      return await this.retryWithBackoff(async () => {
        console.log(`[storyService] Making API POST request to: ${ENDPOINTS.STORIES.LIKE(storyId)}`); // Log API call
        const response = await api.post(ENDPOINTS.STORIES.LIKE(storyId));
        console.log('[storyService] Raw API response for like/unlike:', JSON.stringify(response.data)); // Log raw response
        // Ensure the response has the expected structure before returning
        if (response.data && response.data.success && response.data.data) {
          console.log('[storyService] API call successful, returning story data.');
          return response.data.data;
        } else {
          console.error('[storyService] Unexpected API response structure:', response.data);
          throw new Error('Unexpected response structure from likeStory API');
        }
      });
    } catch (error) {
      // Log the specific error *before* handling it
      console.error('[storyService] Caught error during like/unlike API call or processing:', error);
      // Ensure the error is re-thrown after handling/logging
      throw this.handleError(error);
    }
  }

  async deleteStory(storyId: string): Promise<void> {
    try {
      await this.retryWithBackoff(async () => {
        await api.delete(ENDPOINTS.STORIES.DELETE(storyId));
      });
    } catch (error) {
      console.error('Failed to delete story:', error);
       throw this.handleError(error);
     }
   }
 
   async addComment(storyId: string, content: string): Promise<Story> {
     try {
       return await this.retryWithBackoff(async () => {
         const { data } = await api.post(ENDPOINTS.STORIES.ADD_COMMENT(storyId), { content });
         // Assuming the API returns the updated story object with comments
         // If it doesn't return the full story, adjust the return type and logic
         return data.data; 
       });
     } catch (error) {
       console.error('Failed to add comment to story:', error);
       throw this.handleError(error);
     }
   }
 }
 
 // Create a single instance and export as default
const storyService = new StoryService();
export default storyService;

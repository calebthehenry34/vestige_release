import axios, { AxiosError } from 'axios';
import { Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import * as FileSystem from 'expo-file-system';
import { Post, MediaItem } from '../types/post';
import { api } from './AxiosService';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PostsResponse {
  posts: Post[];
  currentPage: number;
  totalPages: number;
  totalPosts: number;
  hashtag?: string; // Optional field for hashtag-specific responses
}

export interface ScheduledPost extends Post {
  scheduledFor: string;
}

export interface ImageMetadata {
  adjustments?: {
    brightness: number;
    contrast: number;
    saturation: number;
  };
  filterName?: string;
}

class PostService {
  private static instance: PostService;

  private constructor() {}

  static getInstance(): PostService {
    if (!PostService.instance) {
      PostService.instance = new PostService();
    }
    return PostService.instance;
  }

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
          if (
            error.response?.status === 401 ||
            error.response?.status === 403
          ) {
            throw error;
          }

          if (
            !error.response ||
            error.response.status >= 500 ||
            error.code === 'ECONNABORTED'
          ) {
            console.log(
              `Network error, retrying (${retries + 1}/${maxRetries + 1})...`
            );
          } else if (error.response.status === 429) {
            console.log(
              `Rate limited, retrying (${retries + 1}/${maxRetries + 1})...`
            );
          } else if (
            error.response.status >= 400 &&
            error.response.status < 500
          ) {
            throw error;
          }
        }

        if (retries === maxRetries) {
          console.error('Max retries reached:', {
            error: lastError,
            retries,
            maxRetries,
          });
          throw lastError;
        }

        const delay = baseDelay * Math.pow(2, retries);
        await new Promise((resolve) => setTimeout(resolve, delay));
        retries++;
      }
    }

    throw lastError;
  }

  private currentFeedRequest?: AbortController;
  private currentExploreRequest?: AbortController;
  private autoRefreshTimeout?: NodeJS.Timeout;

  // Track the last feed response to prevent unnecessary refreshing
  private lastFeedResponse: {
    timestamp: number;
    isEmpty: boolean;
  } | null = null;

  // Minimum time (in ms) between feed refreshes for empty feeds
  private readonly EMPTY_FEED_THROTTLE_MS = 60000; // Increased to 60 seconds

  // Update params type to include optional mediaType filter
  async getFeed(
    params: { page?: number; limit?: number; mediaType?: string } = {}
  ): Promise<PostsResponse> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      // Clear any existing auto-refresh timer
      if (this.autoRefreshTimeout) {
        clearTimeout(this.autoRefreshTimeout);
        this.autoRefreshTimeout = undefined;
        console.log('[PostService] Cleared existing auto-refresh timer');
      }

      // If this is a page 1 request and we recently got an empty feed, return the cached empty response
      const now = Date.now();
      if (
        (params.page === 1 || !params.page) &&
        this.lastFeedResponse?.isEmpty &&
        now - this.lastFeedResponse.timestamp < this.EMPTY_FEED_THROTTLE_MS
      ) {
        console.log(
          '[PostService] Returning cached empty feed response (throttling refresh)'
        );
        return {
          posts: [],
          currentPage: 1,
          totalPages: 1,
          totalPosts: 0,
        };
      }

      // Only cancel previous requests for page 1 refreshes
      if (params.page === 1 || !params.page) {
        // Cancel any ongoing feed request
        if (this.currentFeedRequest) {
          console.log('[PostService] Aborting previous feed request');
          this.currentFeedRequest.abort();
          this.currentFeedRequest = undefined;
        }

        // Create new abort controller for this request
        this.currentFeedRequest = new AbortController();
      }

      try {
        return await this.retryWithBackoff(async () => {
          console.log('[PostService] Fetching feed with params:', params);

          // Include mediaType in the request params if provided
          const requestParams: Record<string, any> = {
            page: params.page || 1,
            limit: params.limit || 100,
          };
          if (params.mediaType) {
            requestParams.mediaType = params.mediaType;
          }

          const response = await api.get('/posts', {
            params: requestParams,
            signal:
              params.page === 1 || !params.page
                ? this.currentFeedRequest?.signal
                : undefined,
            // Add timeout to prevent hanging requests
            timeout: 10000,
          });

          // Clear the request reference after completion
          if (params.page === 1 || !params.page) {
            this.currentFeedRequest = undefined;

            // Update our last feed response tracker
            const isEmpty =
              !response.data.posts || response.data.posts.length === 0;
            this.lastFeedResponse = {
              timestamp: Date.now(),
              isEmpty,
            };

            // For completely empty feeds, mark a longer throttle period to prevent continuous refreshing
            if (isEmpty && response.data.totalPosts === 0) {
              console.log(
                '[PostService] Feed completely empty, disabling auto-refresh for longer period'
              );
              // Cancel any existing refresh timer
              if (this.autoRefreshTimeout) {
                clearTimeout(this.autoRefreshTimeout);
              }
            }
          }

          console.log('[PostService] Feed response:', {
            totalPosts: response.data.totalPosts,
            currentPage: response.data.currentPage,
            postsCount: response.data.posts?.length,
            isEmpty: !response.data.posts || response.data.posts.length === 0,
            firstPost: response.data.posts?.[0]
              ? {
                  id: response.data.posts[0]._id,
                  mediaType: response.data.posts[0].mediaType,
                  hasMediaItems: !!response.data.posts[0].mediaItems,
                  mediaItemsCount: response.data.posts[0].mediaItems?.length,
                }
              : null,
          });

          return response.data;
        });
      } catch (error) {
        // Check if this is a cancellation error (which is expected during rapid refreshes)
        if (axios.isCancel(error)) {
          console.log(
            '[PostService] Feed request was canceled by a newer request (normal during app startup)'
          );
          // Return a sensible default instead of throwing an error
          return {
            posts: [],
            currentPage: params.page || 1,
            totalPages: 1,
            totalPosts: 0,
          };
        }

        // For other errors, continue with the normal error flow
        throw error;
      }
    } catch (error) {
      // If it's a cancellation error that escaped our inner try/catch
      if (axios.isCancel(error)) {
        console.log('[PostService] Feed request cancellation handled');
        return {
          posts: [],
          currentPage: params.page || 1,
          totalPages: 1,
          totalPosts: 0,
        };
      }

      console.error('Failed to fetch feed:', error);
      throw this.handleError(error);
    }
  }

  async getPost(postId: string): Promise<Post> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      return await this.retryWithBackoff(async () => {
        console.log('[PostService] Fetching post:', postId);

        // Explicitly request comments and ensure user data is populated
        const response = await api.get(`/posts/${postId}?includeComments=true`);

        // Log detailed info about the fetched comments
        const commentsCount = response.data.comments?.length || 0;
        const hasSampleComment = commentsCount > 0;
        const sampleComment = hasSampleComment
          ? response.data.comments[0]
          : null;

        console.log('[PostService] Post fetched with comments:', {
          postId: response.data._id,
          commentsCount,
          hasSampleComment,
          sampleCommentHasUser: hasSampleComment && !!sampleComment.user,
          sampleCommentHasUsername:
            hasSampleComment && !!sampleComment.user?.username,
          repliesCount: hasSampleComment
            ? sampleComment.replies?.length || 0
            : 0,
        });

        // Ensure comments array is initialized
        if (!response.data.comments) {
          response.data.comments = [];
        } else {
          // Make sure each comment has a properly initialized replies array and valid user object
          response.data.comments = response.data.comments.map(
            (comment: any) => {
              // Ensure replies is an array
              if (!comment.replies) {
                comment.replies = [];
              }

              // Ensure each reply has a valid user object
              comment.replies = comment.replies.map((reply: any) => {
                if (!reply.user) {
                  console.warn(
                    '[PostService] Reply missing user object:',
                    reply._id
                  );
                  reply.user = { username: 'Unknown', profilePicture: null };
                }
                return reply;
              });

              // Ensure comment has a valid user object
              if (!comment.user) {
                console.warn(
                  '[PostService] Comment missing user object:',
                  comment._id
                );
                comment.user = { username: 'Unknown', profilePicture: null };
              }

              return comment;
            }
          );
        }

        return response.data;
      });
    } catch (error) {
      console.error('Failed to fetch post:', error);
      throw this.handleError(error);
    }
  }

  async getExplorePosts(
    page: number = 1,
    useTrending: boolean = false,
    forceRefresh: boolean = false
  ): Promise<PostsResponse> {
    try {
      // Only cancel previous requests for page 1 refreshes or when force refreshing
      if (page === 1 || forceRefresh) {
        // Cancel any ongoing explore request
        if (this.currentExploreRequest) {
          console.log('[PostService] Aborting previous explore request');
          this.currentExploreRequest.abort();
          this.currentExploreRequest = undefined;
        }

        // Create new abort controller for this request
        this.currentExploreRequest = new AbortController();
      }

      return await this.retryWithBackoff(async () => {
        // Use trending endpoint if specified, otherwise use regular explore
        // Remove leading slash to avoid double slashes since baseURL already ends with slash
        const endpoint = useTrending ? 'engagement/trending' : 'posts/explore';
        console.log(`[PostService] Fetching explore posts from ${endpoint}`, {
          page,
          forceRefresh,
        });

        // Create request params
        const params: Record<string, any> = {
          page,
          limit: 30, // Match getFeed's page size for better performance
        };

        // Add cache-busting parameter if forceRefresh is true
        if (forceRefresh) {
          params._nocache = Date.now(); // Add timestamp to bypass any server/CDN caching
        }

        const response = await api.get(endpoint, {
          params,
          signal:
            page === 1 || forceRefresh
              ? this.currentExploreRequest?.signal
              : undefined,
          // Add timeout to prevent hanging requests
          timeout: 10000,
        });

        // Clear the request reference after completion
        if (page === 1 || forceRefresh) {
          this.currentExploreRequest = undefined;
        }

        return response.data;
      });
    } catch (error) {
      // Check if this is a request cancellation error
      if (axios.isCancel(error)) {
        console.log('[PostService] Explore request was canceled');
        // Return empty response rather than throwing an error
        return {
          posts: [],
          currentPage: page,
          totalPages: 1,
          totalPosts: 0,
        };
      }

      console.error('Failed to fetch explore posts:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get trending posts for a specific hashtag
   */
  async getTrendingPostsByHashtag(
    hashtag: string,
    page: number = 1
  ): Promise<PostsResponse> {
    try {
      return await this.retryWithBackoff(async () => {
        // Remove # symbol if present
        const normalizedHashtag = hashtag.startsWith('#')
          ? hashtag.substring(1)
          : hashtag;

        // Remove leading slash to avoid double slashes
        const response = await api.get(
          `engagement/trending/hashtag/${normalizedHashtag}`,
          {
            params: { page },
          }
        );
        return response.data;
      });
    } catch (error) {
      console.error(
        `Failed to fetch trending posts for hashtag #${hashtag}:`,
        error
      );
      throw this.handleError(error);
    }
  }

  /**
   * Get recent posts for a specific hashtag
   */
  async getRecentPostsByHashtag(
    hashtag: string,
    page: number = 1
  ): Promise<PostsResponse> {
    try {
      return await this.retryWithBackoff(async () => {
        // Remove # symbol if present
        const normalizedHashtag = hashtag.startsWith('#')
          ? hashtag.substring(1)
          : hashtag;

        // First try the dedicated hashtag route
        try {
          const response = await api.get(
            `hashtags/search/${normalizedHashtag}`,
            {
              params: { page },
            }
          );
          return response.data;
        } catch (err) {
          // Fall back to filtering posts by hashtag
          console.log('Fallback to filtering posts by hashtag');
          const allPosts = await api.get('posts', {
            params: {
              page,
              limit: 100,
            },
          });

          // Filter manually for posts with matching hashtag
          const filteredPosts = allPosts.data.posts.filter((post: any) => {
            return (
              post.hashtags &&
              post.hashtags.some(
                (tag: string) =>
                  tag.toLowerCase() === normalizedHashtag.toLowerCase()
              )
            );
          });

          return {
            posts: filteredPosts,
            currentPage: page,
            totalPages: 1,
            totalPosts: filteredPosts.length,
            hashtag: normalizedHashtag,
          };
        }
      });
    } catch (error) {
      console.error(
        `Failed to fetch recent posts for hashtag #${hashtag}:`,
        error
      );
      throw this.handleError(error);
    }
  }

  /**
   * Track when a post is viewed to update engagement metrics
   */
  async trackPostView(postId: string): Promise<void> {
    try {
      await this.retryWithBackoff(async () => {
        await api.post(`/engagement/posts/${postId}/view`);
      });
    } catch (error) {
      // Silently handle errors to prevent disrupting the user experience
      console.error('Failed to track post view:', error);
    }
  }

  /**
   * Track when a post is shared to update engagement metrics
   */
  async trackPostShare(postId: string): Promise<void> {
    try {
      await this.retryWithBackoff(async () => {
        await api.post(`/engagement/posts/${postId}/share`);
      });
    } catch (error) {
      // Silently handle errors to prevent disrupting the user experience
      console.error('Failed to track post share:', error);
    }
  }

  async getUserPosts(
    username?: string,
    page: number = 1
  ): Promise<PostsResponse> {
    try {
      console.log(
        '[PostService] Fetching posts for user:',
        username || 'current user'
      );

      return await this.retryWithBackoff(async () => {
        const endpoint = username ? `/posts/user/${username}` : '/posts/me';
        console.log('[PostService] Using endpoint:', endpoint);

        const response = await api.get(endpoint, {
          params: { page },
        });

        // Log the raw response first
        console.log('[PostService] Raw response:', response.data);

        // Validate response structure
        if (!response.data || !Array.isArray(response.data.posts)) {
          console.error(
            '[PostService] Invalid response structure:',
            response.data
          );
          throw new Error('Invalid response format from server');
        }

        // Transform response to ensure consistent format
        const transformedResponse: PostsResponse = {
          posts: response.data.posts.map((post: any) => ({
            _id: post._id,
            user: post.user,
            content: post.content,
            caption: post.caption,
            mediaType: post.mediaType,
            mediaItems: post.mediaItems,
            title: post.title,
            body: post.body,
            likes: post.likes || [],
            likesCount: post.likesCount || 0,
            comments: post.comments || [],
            commentsCount: post.commentsCount || 0,
            createdAt: post.createdAt,
            updatedAt: post.updatedAt,
          })),
          currentPage: response.data.currentPage || 1,
          totalPages: response.data.totalPages || 1,
          totalPosts: response.data.totalPosts || 0,
        };

        console.log('[PostService] Transformed response:', {
          postsCount: transformedResponse.posts.length,
          firstPost: transformedResponse.posts[0],
        });

        return transformedResponse;
      });
    } catch (error) {
      console.error('[PostService] Failed to fetch user posts:', error);
      throw this.handleError(error);
    }
  }

  async likePost(postId: string): Promise<Post> {
    try {
      console.log('Making API call to like post:', postId);
      return await this.retryWithBackoff(async () => {
        const response = await api.post(`/posts/${postId}/like`);
        console.log('Like post API response:', response.data);
        return response.data;
      });
    } catch (error) {
      console.error('Failed to like post:', error);
      throw this.handleError(error);
    }
  }

  async bookmarkPost(postId: string): Promise<Post> {
    try {
      return await this.retryWithBackoff(async () => {
        const response = await api.post(`/saved-posts/${postId}`);
        return response.data;
      });
    } catch (error) {
      console.error('Failed to bookmark post:', error);
      throw this.handleError(error);
    }
  }

  async getSavedPosts(page: number = 1): Promise<PostsResponse> {
    try {
      return await this.retryWithBackoff(async () => {
        const response = await api.get('/saved-posts', {
          params: { page },
        });
        return response.data;
      });
    } catch (error) {
      console.error('Failed to fetch saved posts:', error);
      throw this.handleError(error);
    }
  }

  async checkSavedStatus(
    postId: string
  ): Promise<{ saved: boolean; bookmarked: boolean }> {
    try {
      return await this.retryWithBackoff(async () => {
        const response = await api.get(`/saved-posts/${postId}/check`);
        // Ensure we return both saved and bookmarked properties with the same value
        // to handle different property naming conventions
        return {
          saved: response.data.saved || false,
          bookmarked: response.data.saved || response.data.bookmarked || false,
        };
      });
    } catch (error) {
      console.error('Failed to check saved status:', error);
      throw this.handleError(error);
    }
  }

  async deletePost(postId: string): Promise<void> {
    try {
      await this.retryWithBackoff(async () => {
        await api.delete(`/posts/${postId}`);
      });
    } catch (error) {
      console.error('Failed to delete post:', error);
      throw this.handleError(error);
    }
  }

  async reportPost(postId: string, reason: string): Promise<void> {
    try {
      await this.retryWithBackoff(async () => {
        await api.post(`/posts/${postId}/report`, { reason });
      });
    } catch (error) {
      console.error('Failed to report post:', error);
      throw this.handleError(error);
    }
  }

  async reportComment(postId: string, commentId: string): Promise<void> {
    try {
      await this.retryWithBackoff(async () => {
        await api.post(`/posts/${postId}/comments/${commentId}/report`);
      });
    } catch (error) {
      console.error('Failed to report comment:', error);
      throw this.handleError(error);
    }
  }

  async schedulePost(
    data: FormData,
    scheduledDate: string,
    onProgress?: (progress: number) => void,
    onSuccess?: () => void
  ): Promise<Post> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      // Debug logging for FormData contents
      console.log(
        '[PostService] Scheduling post FormData parts before adding date:'
      );
      try {
        const parts = [...(data as any)._parts];
        for (const [key, value] of parts) {
          if (typeof value === 'object' && value !== null) {
            console.log(`  ${key}: [Object]`, {
              type: value.type,
              uri: value.uri ? value.uri.substring(0, 30) + '...' : undefined,
            });
          } else {
            console.log(`  ${key}: ${value}`);
          }
        }
      } catch (e) {
        console.error('[PostService] Error logging FormData:', e);
      }

      // Add scheduledFor field to the formData
      data.append('scheduledFor', scheduledDate);

      const endpoint = '/posts/schedule'; // Add leading slash for consistency with other endpoints

      const headers = {
        Accept: 'application/json',
        // Let Axios set the Content-Type header automatically for FormData
        // 'Content-Type': 'multipart/form-data'
      };

      console.log('[PostService] Scheduling post for:', scheduledDate);

      // Create a clean FormData object with just the essential fields
      // This helps avoid sending duplicate fields that might cause "Too many files" error
      let cleanedData: FormData;

      try {
        cleanedData = new FormData();
        const parts = [...(data as any)._parts];

        // Find the media file entry
        const mediaEntry = parts.find(([key]) => key === 'media');
        if (mediaEntry) {
          cleanedData.append('media', mediaEntry[1]);
        }

        // Add required text fields
        const requiredFields = [
          'content',
          'mediaType',
          'caption',
          'scheduledFor',
        ];
        for (const field of requiredFields) {
          const entry = parts.find(([key]) => key === field);
          if (entry) {
            cleanedData.append(field, entry[1]);
          }
        }

        // Add any remaining important fields except duplicates
        const optionalFields = ['hashtags', 'mentions', 'location'];
        for (const field of optionalFields) {
          const entry = parts.find(([key]) => key === field);
          if (entry) {
            cleanedData.append(field, entry[1]);
          }
        }
      } catch (e) {
        console.error('[PostService] Error cleaning FormData:', e);
        // Fallback to original data if cleaning fails
        cleanedData = data;
      }

      // Log the cleaned data
      console.log('[PostService] Cleaned FormData parts:');
      try {
        const parts = [...(cleanedData as any)._parts];
        console.log(`Total parts: ${parts.length}`);
        for (const [key] of parts) {
          console.log(`  ${key}`);
        }
      } catch (e) {
        console.error('[PostService] Error logging cleaned FormData:', e);
      }

      const response = await api.post(endpoint, cleanedData, {
        headers,
        timeout: 30000, // 30 seconds timeout
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = progressEvent.loaded / progressEvent.total;
            onProgress?.(progress);
            console.log(`Upload Progress: ${Math.round(progress * 100)}%`);
          }
        },
      });

      const result = response.data;
      onSuccess?.();
      return result;
    } catch (error) {
      console.error('Failed to schedule post:', error);
      throw this.handleError(error);
    }
  }

  async getScheduledPosts(): Promise<PostsResponse> {
    try {
      const response = await api.get('/posts/scheduled'); // Added leading slash
      return response.data;
    } catch (error) {
      console.error('Failed to fetch scheduled posts:', error);
      throw this.handleError(error);
    }
  }

  async updateScheduledPost(
    postId: string,
    scheduledDate: string
  ): Promise<Post> {
    try {
      const response = await api.put(`/posts/${postId}/schedule`, {
        // Added leading slash
        scheduledFor: scheduledDate,
      });
      return response.data;
    } catch (error) {
      console.error('Failed to update scheduled post:', error);
      throw this.handleError(error);
    }
  }

  async cancelScheduledPost(postId: string): Promise<void> {
    try {
      await api.delete(`/posts/${postId}/schedule`);
    } catch (error) {
      console.error('Failed to cancel scheduled post:', error);
      throw this.handleError(error);
    }
  }

  async addComment(
    postId: string,
    content: string,
    replyToId?: string
  ): Promise<Post> {
    try {
      console.log(
        `[PostService] Adding ${replyToId ? 'reply' : 'comment'} to post ${postId}`,
        {
          replyToId: replyToId || 'none',
          contentLength: content.length,
        }
      );

      return await this.retryWithBackoff(
        async () => {
          try {
            // Send the comment to the server
            const response = await api.post(`/posts/${postId}/comments`, {
              content,
              replyToId,
            });

            console.log(
              `[PostService] Successfully added ${replyToId ? 'reply' : 'comment'}`
            );

            // Process the response to ensure correct parent-child relationships for replies
            if (replyToId && response.data.comments) {
              // Find the newly added reply
              const newReply = response.data.comments.find(
                (c: any) => c.content === content && !c.parentCommentId // It will be at the top level initially
              );

              if (newReply) {
                console.log(
                  `[PostService] Found new reply: ${newReply._id}, applying parentCommentId`
                );

                // Add the parentCommentId to the reply for proper nesting
                const processedComments = response.data.comments.map(
                  (c: any) => {
                    if (c._id === newReply._id) {
                      return { ...c, parentCommentId: replyToId };
                    }
                    return c;
                  }
                );

                // Return the updated post with properly structured comments
                return { ...response.data, comments: processedComments };
              }
            }

            // Return the original response if no processing was needed
            return response.data;
          } catch (innerError: any) {
            console.error(
              `[PostService] Error adding ${replyToId ? 'reply' : 'comment'}:`,
              {
                error: innerError,
                message: innerError.message,
                response: innerError.response?.data,
                status: innerError.response?.status,
              }
            );
            throw innerError;
          }
        },
        3, // max retries
        2000 // longer base delay for comment submissions
      );
    } catch (error: any) {
      console.error('[PostService] Error details:', {
        code: error.code,
        error: error.error,
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      throw this.handleError(error);
    }
  }

  async deleteComment(postId: string, commentId: string): Promise<Post> {
    try {
      return await this.retryWithBackoff(
        async () => {
          // Use a consistent URL format with leading slash
          console.log(
            `Deleting comment: postId=${postId}, commentId=${commentId}`
          );

          // Fix URL format to use leading slash (baseURL should not end with slash)
          const response = await api.delete(
            `/posts/${postId}/comments/${commentId}`
          );

          // Log response for debugging
          console.log(
            `[PostService] Comment deletion successful, post has ${response.data.comments?.length || 0} comments remaining`
          );

          return response.data;
        },
        4,
        2000
      ); // Increase to 4 retries with 2 second base delay
    } catch (error: any) {
      console.error('Error submitting comment:', error);

      // Detailed error logging
      if (error.response) {
        console.error('Error response data:', error.response.data);
        console.error('Error response status:', error.response.status);
      }

      throw this.handleError(error);
    }
  }

  async sendNotification(notificationData: {
    type: string;
    commentId: string;
    userId: string;
  }): Promise<void> {
    try {
      // Map frontend notification types to backend types
      let notificationType: string;
      switch (notificationData.type) {
        case 'new_comment':
          notificationType = 'comment';
          break;
        case 'comment_reply':
          notificationType = 'reply';
          break;
        case 'comment_reaction':
          notificationType = 'commentLike';
          break;
        case 'post_like':
          notificationType = 'like';
          break;
        default:
          notificationType = notificationData.type;
      }

      await this.retryWithBackoff(async () => {
        await api.post('/notifications', {
          type: notificationType,
          comment: notificationData.commentId,
          recipientId: notificationData.userId,
        });
      });
    } catch (error) {
      console.error('Failed to send notification:', error);
      throw this.handleError(error);
    }
  }

  async createPost(
    data:
      | FormData
      | {
          timeout?: number;
          adjustments?: {
            brightness: number;
            contrast: number;
            saturation: number;
            sharpness: number;
            temperature: number;
          };
          caption: string;
          filterType?: string;
          hashtags: string[];
          image: {
            name: string;
            type: string;
            uri: string;
          };
          location?: string;
          mentions: string[];
        },
    onProgress?: (progress: number) => void,
    onSuccess?: () => void
  ): Promise<Post> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      return await this.retryWithBackoff(async () => {
        // Use the dedicated image upload endpoint
        const endpoint = '/posts/image';

        const headers = { Accept: 'application/json' }; // Remove explicit Content-Type

        // Ensure we're using FormData for image uploads
        if (!(data instanceof FormData)) {
          throw new Error('Image uploads require FormData');
        }

        // Log request details for debugging
        console.log('[PostService] Creating image post:', {
          endpoint,
          headers,
          formData: [...(data as any)._parts].map(([key, value]) => ({
            key,
            type: typeof value,
            value: typeof value === 'string' ? value : '[File or Object]',
          })),
        });

        const response = await api.post(endpoint, data, {
          headers,
          timeout: 30000, // 30 seconds timeout
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const progress = progressEvent.loaded / progressEvent.total;
              onProgress?.(progress);
              console.log(`Upload Progress: ${Math.round(progress * 100)}%`);
            }
          },
        });

        const result = response.data;
        onSuccess?.();
        return result;
      });
    } catch (error) {
      if (error instanceof AxiosError) {
        console.error('Failed to create post:', {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          errors: error.response?.data?.errors,
          message: error.response?.data?.message,
          headers: error.response?.headers,
          config: {
            url: error.config?.url,
            method: error.config?.method,
            headers: error.config?.headers,
            data: error.config?.data,
          },
        });

        // Log FormData contents if available
        if (data instanceof FormData) {
          console.log('FormData contents:');
          // @ts-ignore: React Native FormData has _parts
          const parts = [...(data as any)._parts];
          parts.forEach(([key, value]) => {
            console.log(`${key}:`, value);
          });
        }
      } else {
        console.error('Failed to create post:', error);
      }
      throw this.handleError(error);
    }
  }

  async createMicroblogPreviewPost(
    formData: FormData & { content?: string }
  ): Promise<Post> {
    try {
      // Log the FormData parts for debugging
      console.log('Creating microblog post with FormData:');
      // @ts-ignore: React Native FormData has _parts
      const parts = [...(formData as any)._parts];
      parts.forEach(([key, value]) => {
        console.log(key, value);
        if (key === 'content') {
          console.log('Content JSON:', value);
          try {
            const parsed = JSON.parse(value);
            console.log('Parsed content:', parsed);
          } catch (e) {
            console.error('Failed to parse content JSON:', e);
          }
        }
      });

      // Get the current theme to pass to the microblog post
      // This will ensure the post renders correctly in both light and dark mode
      let theme = 'light';
      try {
        // Try to get the theme from AsyncStorage (React Native)
        const savedTheme = await AsyncStorage.getItem(
          '@vestige_theme_preference'
        );
        if (savedthemeMode === 'dark' || savedTheme === 'light') {
          theme = savedTheme;
        } else {
          // Fallback to checking platform color scheme
          const { Appearance } = require('react-native');
          if (Appearance && Appearance.getColorScheme) {
            const colorScheme = Appearance.getColorScheme();
            if (colorScheme === 'dark') {
              theme = 'dark';
            }
          }
        }
      } catch (e) {
        console.log('Error determining theme, defaulting to light:', e);
      }

      // Add theme to the FormData
      // --- Robust FormData Rebuild to ensure correct mediaType ---
      console.log('[PostService] Rebuilding FormData for microblog post...');
      const originalParts = [...(formData as any)._parts];
      const newFormData = new FormData();

      // Copy all parts EXCEPT 'mediaType' from original FormData
      originalParts.forEach(([key, value]) => {
        if (key !== 'mediaType') {
          newFormData.append(key, value);
        } else {
          console.log(`[PostService] Skipping original formData part: ${key}`);
        }
      });

      // Append the correct theme and mediaType
      newFormData.append('theme', theme);
      newFormData.append('mediaType', 'microblog');
      // --- End FormData Rebuild ---

      console.log(
        `Creating microblog post with theme: ${theme} and forced mediaType: microblog`
      );
      // Log the final parts being sent
      console.log('[PostService] Final FormData parts for microblog:');
      try {
        const finalParts = [...(newFormData as any)._parts];
        finalParts.forEach(([key, value]) => {
          // Basic logging to avoid large objects in console
          console.log(
            `  ${key}: ${typeof value === 'object' ? '[Object/File]' : value}`
          );
        });
      } catch (e) {
        console.error('Error logging final FormData parts:', e);
      }

      // --- START: Final check before sending ---
      console.log(
        '[PostService] Sending microblog request to /posts with final FormData.'
      );
      // --- END: Final check ---

      return await this.retryWithBackoff(async () => {
        // Use the standard post creation endpoint instead of the preview endpoint
        // This ensures the post is actually saved to the database
        const response = await api.post('posts', newFormData, {
          // Use the rebuilt FormData
          headers: {
            // Let Axios handle Content-Type for FormData
            // 'Content-Type': 'multipart/form-data',
            Accept: 'application/json',
          },
        });
        return response.data;
      });
    } catch (error) {
      console.error('Failed to create microblog preview post:', error);
      throw this.handleError(error);
    }
  }

  // Allow mediaType to be 'video' or 'six'
  async createVideoPost(postData: {
    mediaType: 'video' | 'six';
    content: {
      type: 'video';
      videoUrl: string;
      title: string;
      thumbnailUri: string;
    };
    attachments?: Array<{ type: 'photo' | 'link'; uri: string }>;
    hashtags?: string[];
    mentions?: string[];
  }): Promise<Post> {
    try {
      if (!postData.content.videoUrl?.trim()) {
        throw new Error('Video URL is required');
      }

      // Restore frontend title validation for regular video posts
      if (!postData.content.title?.trim()) {
        throw new Error('Title is required for video posts');
      }

      if (!postData.content.thumbnailUri) {
        throw new Error('Thumbnail is required');
      }

      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      console.log('Creating video post with data:', postData);

      return await this.retryWithBackoff(async () => {
        // Send the mediaType received in postData to the backend
        const response = await api.post('/posts/video', {
          type: 'video', // Content type is still 'video'
          mediaType: postData.mediaType, // Use the passed mediaType ('video' or 'six')
          content: postData.content,
          hashtags: postData.hashtags || [],
          mentions: postData.mentions || [],
        });
        console.log('Video post creation response:', response.data);
        return response.data;
      });
    } catch (error) {
      console.error('Failed to create video post:', error);
      throw this.handleError(error);
    }
  }

  // --- New methods for Shared Video ---

  async getVideoThumbnail(
    url: string
  ): Promise<{ thumbnailUrl: string; title: string }> {
    try {
      console.log('[PostService] Fetching thumbnail for URL:', url);
      // Use GET request with query parameter for URL
      const response = await api.get('/posts/video-thumbnail', {
        params: { url },
      });
      console.log('[PostService] Thumbnail response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch video thumbnail:', error);
      // Return null or throw a specific error if thumbnail not found (404)
      if (error instanceof AxiosError && error.response?.status === 404) {
        throw new Error(
          'Could not automatically fetch thumbnail for this URL.'
        );
      }
      throw this.handleError(error);
    }
  }

  async createSharedVideoPost(data: {
    videoUrl: string;
    thumbnailUrl: string;
    caption?: string;
    hashtags?: string[];
    mentions?: string[];
  }): Promise<Post> {
    try {
      console.log('[PostService] Creating shared video post:', data);
      const response = await api.post('/posts/share-video', data);
      console.log(
        '[PostService] Shared video post creation response:',
        response.data
      );
      return response.data;
    } catch (error) {
      console.error('Failed to create shared video post:', error);
      throw this.handleError(error);
    }
  }

  // --- End new methods ---

  async createTextPost(postData: {
    mediaType: 'text';
    content: {
      type: 'text';
      title?: string;
      body: string;
      caption?: string;
      format?: 'plain' | 'longform';
      formatting?: Array<{ type: string; start: number; end: number }>;
      location?: string;
    };
    attachments?: Array<{ type: 'photo' | 'link'; uri: string }>;
    hashtags?: string[];
    mentions?: string[];
  }): Promise<Post> {
    try {
      if (!postData.content.body?.trim()) {
        throw new Error('Post body is required');
      }

      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      console.log('Creating text post with data:', postData);

      // If it's a longform post with a cover image attachment
      if (
        postData.content.format === 'longform' &&
        postData.attachments?.[0]?.type === 'photo'
      ) {
        const formData = new FormData();

        // Add the cover image
        const coverImage = postData.attachments[0];

        // @ts-ignore: React Native specific
        formData.append('media', {
          uri: coverImage.uri,
          type: 'image/jpeg',
          name: 'cover-image.jpg',
        });

        // Add the post data
        formData.append('content', JSON.stringify(postData.content));
        formData.append('mediaType', postData.mediaType);
        formData.append('hashtags', JSON.stringify(postData.hashtags || []));
        formData.append('mentions', JSON.stringify(postData.mentions || []));

        return await this.retryWithBackoff(async () => {
          const response = await api.post('/posts', formData);
          console.log('Text post creation response:', response.data);
          return response.data;
        });
      } else {
        // Use dedicated text post endpoint
        return await this.retryWithBackoff(async () => {
          const response = await api.post('/posts/text', {
            type: 'text',
            mediaType: 'text',
            content: postData.content,
            caption: postData.content.body.trim(),
            hashtags: postData.hashtags || [],
            mentions: postData.mentions || [],
          });
          console.log('Text post creation response:', response.data);
          return response.data;
        });
      }
    } catch (error) {
      console.error('Failed to create text post:', error);
      throw this.handleError(error);
    }
  }

  private handleError(error: any): Error {
    console.error('[PostService] Error details:', {
      error,
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      code: error.code,
    });

    // Handle special feature unavailable errors
    if (error.message?.startsWith('POST_SCHEDULING_NOT_AVAILABLE:')) {
      const cleanMessage = error.message.split(
        'POST_SCHEDULING_NOT_AVAILABLE:'
      )[1];
      return new Error(cleanMessage || 'Post scheduling is not available yet.');
    }

    if (
      error.message === 'Network request failed' ||
      error.code === 'ECONNABORTED'
    ) {
      return new Error(
        'Network error: Unable to connect to the server. Please check your connection and try again.'
      );
    }

    if (error instanceof AxiosError) {
      if (error.response?.status === 401) {
        if (error.response.data?.code === 'USER_DELETED') {
          return new Error(
            'Your account has been deleted. Please sign up for a new account if you wish to continue using the service.'
          );
        }
        return new Error('Session expired. Please log in again.');
      }

      if (error.response?.status === 404) {
        return new Error('Content not found. Please refresh and try again.');
      }

      if (error.response?.status === 500) {
        return new Error('Server error. Please try again later.');
      }

      if (error.response?.data?.errors?.[0]) {
        return new Error(
          error.response.data.errors[0].message || error.response.data.errors[0]
        );
      }

      if (error.response?.data?.message) {
        return new Error(error.response.data.message);
      }

      if (error.response?.data?.error) {
        return new Error(error.response.data.error);
      }
    }

    if (error.message) {
      return new Error(error.message);
    }

    return new Error('An unexpected error occurred. Please try again.');
  }
}

export const postService = PostService.getInstance();
export default postService;

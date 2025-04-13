import { api } from './AxiosService';
import { AxiosError } from 'axios';

export interface Hashtag {
  tag: string;
  count: number;
  lastUsed?: string;
  isRecent?: boolean;
  id?: string;
}

class HashtagService {
  private static instance: HashtagService;

  private constructor() {}

  static getInstance(): HashtagService {
    if (!HashtagService.instance) {
      HashtagService.instance = new HashtagService();
    }
    return HashtagService.instance;
  }

  async getPopularHashtags(limit: number = 10): Promise<Hashtag[]> {
    try {
      console.log(`[HashtagService] Fetching popular hashtags, limit: ${limit}`);
      const response = await api.get(`/hashtags/popular?limit=${limit}`);
      console.log('[HashtagService] Popular hashtags response:', response.data);
      return response.data || [];
    } catch (error) {
      console.error('[HashtagService] Error fetching popular hashtags:', error);
      if (error instanceof AxiosError && error.response?.status === 404) {
        console.warn('[HashtagService] Popular hashtags endpoint not found');
      }
      return [];
    }
  }

  async getRecentHashtags(limit: number = 10): Promise<Hashtag[]> {
    try {
      console.log(`[HashtagService] Fetching recent hashtags, limit: ${limit}`);
      const response = await api.get(`/hashtags/recent?limit=${limit}`);
      console.log('[HashtagService] Recent hashtags response:', response.data);
      return response.data || [];
    } catch (error) {
      console.error('[HashtagService] Error fetching recent hashtags:', error);
      if (error instanceof AxiosError && error.response?.status === 404) {
        console.warn('[HashtagService] Recent hashtags endpoint not found');
      }
      return [];
    }
  }

  async searchHashtags(query: string, limit: number = 20): Promise<Hashtag[]> {
    try {
      console.log(`[HashtagService] Searching hashtags: "${query}", limit: ${limit}`);
      const response = await api.get(`/hashtags?q=${encodeURIComponent(query)}&limit=${limit}`);
      console.log('[HashtagService] Hashtag search response:', response.data);
      return response.data || [];
    } catch (error) {
      console.error('[HashtagService] Error searching hashtags:', error);
      if (error instanceof AxiosError && error.response?.status === 404) {
        console.warn('[HashtagService] Hashtag search endpoint not found');
      }
      return [];
    }
  }

  async getAllHashtags(limit: number = 20): Promise<Hashtag[]> {
    try {
      console.log(`[HashtagService] Fetching all hashtags, limit: ${limit}`);
      const response = await api.get(`/hashtags?limit=${limit}`);
      console.log('[HashtagService] All hashtags response:', response.data);
      return response.data || [];
    } catch (error) {
      console.error('[HashtagService] Error fetching all hashtags:', error);
      if (error instanceof AxiosError && error.response?.status === 404) {
        console.warn('[HashtagService] All hashtags endpoint not found');
      }
      return [];
    }
  }
}

export const hashtagService = HashtagService.getInstance();
export default hashtagService;

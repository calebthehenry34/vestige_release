import AsyncStorage from '@react-native-async-storage/async-storage';
import storyService from './storyService';
import { prefetchImages } from '../utils/imageUtils'; // Uses enhancedImageUtils internally
import { getMediaUrl } from '../utils/imageUtils';
import { ImagePriority } from '../utils/EnhancedImageService';
import { StoryGroup } from '../types/story';

const STORY_FEED_CACHE_KEY = '@storyFeedCache';
const CACHE_EXPIRY_MS = 15 * 60 * 1000; // Cache for 15 minutes

interface CachedStoryFeed {
  timestamp: number;
  data: StoryGroup[];
}

/**
 * Fetches the story feed, caches the data, and preloads media.
 */
const preloadStoryFeed = async (): Promise<void> => {
  console.log('[StoryPreloadingService] Starting story feed preloading...');
  try {
    // 1. Fetch the story feed data
    const storyGroups: StoryGroup[] = await storyService.getFeedStories();
    console.log(`[StoryPreloadingService] Fetched ${storyGroups.length} story groups.`);

    if (!storyGroups || storyGroups.length === 0) {
      console.log('[StoryPreloadingService] No story groups to preload.');
      // Clear cache if feed is empty
      await AsyncStorage.removeItem(STORY_FEED_CACHE_KEY);
      return;
    }

    // 2. Cache the fetched data with a timestamp
    const cacheData: CachedStoryFeed = {
      timestamp: Date.now(),
      data: storyGroups,
    };
    await AsyncStorage.setItem(STORY_FEED_CACHE_KEY, JSON.stringify(cacheData));
    console.log('[StoryPreloadingService] Story feed data cached.');

    // 3. Extract media URLs to preload (e.g., first story media from each group)
    const mediaUrlsToPrefetch: string[] = [];
    storyGroups.forEach(group => {
      // Prefetch user profile picture
      if (group.user?.profilePicture) {
         const profilePicUrl = getMediaUrl(group.user.profilePicture);
         if (profilePicUrl) {
            mediaUrlsToPrefetch.push(profilePicUrl);
         }
      }
      // Prefetch first story media
      if (group.stories && group.stories.length > 0) {
        const firstStory = group.stories[0];
        if (firstStory?.media) {
          const mediaUrl = getMediaUrl(firstStory.media);
          if (mediaUrl) {
            mediaUrlsToPrefetch.push(mediaUrl);
          }
        }
      }
    });

    const uniqueUrls = [...new Set(mediaUrlsToPrefetch)]; // Remove duplicates

    if (uniqueUrls.length > 0) {
      console.log(`[StoryPreloadingService] Prefetching ${uniqueUrls.length} media URLs with MEDIUM priority...`);
      // 4. Prefetch the extracted media URLs
      await prefetchImages(uniqueUrls, ImagePriority.MEDIUM);
      console.log('[StoryPreloadingService] Media prefetching initiated.');
    } else {
      console.log('[StoryPreloadingService] No media URLs found to prefetch.');
    }

  } catch (error) {
    console.error('[StoryPreloadingService] Failed to preload story feed:', error);
    // Don't throw error here, preloading is best-effort
  }
};

/**
 * Gets the cached story feed data if available and not expired.
 */
const getCachedStoryFeed = async (): Promise<StoryGroup[] | null> => {
  try {
    const cachedJson = await AsyncStorage.getItem(STORY_FEED_CACHE_KEY);
    if (!cachedJson) {
      console.log('[StoryPreloadingService] No story feed cache found.');
      return null;
    }

    const cachedData: CachedStoryFeed = JSON.parse(cachedJson);
    const now = Date.now();

    if (now - cachedData.timestamp > CACHE_EXPIRY_MS) {
      console.log('[StoryPreloadingService] Story feed cache expired.');
      await AsyncStorage.removeItem(STORY_FEED_CACHE_KEY); // Remove expired cache
      return null;
    }

    console.log('[StoryPreloadingService] Returning cached story feed data.');
    return cachedData.data;
  } catch (error) {
    console.error('[StoryPreloadingService] Error reading story feed cache:', error);
    return null;
  }
};


export const storyPreloadingService = {
  preloadStoryFeed,
  getCachedStoryFeed,
};

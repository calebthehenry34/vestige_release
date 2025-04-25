import { Platform } from 'react-native';
// Remove direct AsyncStorage import
// import AsyncStorage from '@react-native-async-storage/async-storage';
import { storage as crossPlatformStorage } from './crossPlatformStorage'; // Import our wrapper
import * as FileSystem from 'expo-file-system';
import { getImageUrl } from '../config/config';
import { enhancedImageService } from './EnhancedImageService';
import { CloudFrontHandler } from './imageHandlers/CloudFrontHandler';

// Debug flag - set to false to disable logs
const DEBUG = false;

const IS_WEB = Platform.OS === 'web';

// Helper function for logging
const logDebug = (message: string, ...args: any[]) => {
  if (DEBUG) {
    console.log(message, ...args);
  }
};

// Cache configuration
const CACHE_CONFIG = {
  // Cache expiration time in milliseconds (1 day)
  EXPIRY_TIME: 86400000,
  // Maximum number of items to store in in-memory cache
  MAX_MEMORY_ITEMS: 100,
  // Maximum disk cache size in bytes (50MB) - Native Only
  MAX_DISK_CACHE_SIZE: 50 * 1024 * 1024,
  // Prefix for AsyncStorage keys
  STORAGE_PREFIX: 'img_cache_',
  // Directory for disk cache - Native Only
  CACHE_DIRECTORY: IS_WEB ? '' : `${FileSystem.cacheDirectory}images/`,
  // URL patterns that can be cached (adjust based on CDN domains)
  CACHEABLE_URL_PATTERNS: [
    'cloudfront.net',
    'amazonaws.com',
    'vestige',
    'getvestige.com',
  ],
  // Categories for cache organization
  CATEGORIES: {
    PROFILE: 'profile',
    POSTS: 'posts',
    EXPLORE: 'explore',
    STORIES: 'stories',
  },
};

// Types
type CacheEntry = {
  url: string;
  timestamp: number;
  localUri?: string; // Native only
  size?: number; // Native only
  category?: string;
};

type MemoryCacheItem = {
  localUri: string; // Original URL on web, local path on native
  timestamp: number;
  size?: number; // Native only
  category?: string;
};

// In-memory cache for fastest access
const memoryCache: Map<string, MemoryCacheItem> = new Map();

/**
 * Service for efficiently caching and managing images.
 * On Web, relies on browser caching and AsyncStorage/Memory for metadata/quick access.
 */
class ImageCacheService {
  private initialized: boolean = false;
  private initPromise: Promise<void> | null = null;
  private isWeb = IS_WEB;

  constructor() {
    if ((ImageCacheService as any).instance) {
      return (ImageCacheService as any).instance;
    }
    (ImageCacheService as any).instance = this;
    this.initPromise = this.setupCacheDirectory();
  }

  /**
   * Initialize the cache directory (Native Only) and cleanup old files
   */
  private async setupCacheDirectory(): Promise<void> {
    if (this.isWeb) {
      logDebug('[ImageCacheService] Web platform: Skipping FileSystem setup.');
      this.initialized = true;
      // Still perform metadata cleanup
      this.cleanupCache().catch((error) =>
        logDebug('[ImageCacheService] Web cleanup error:', error)
      );
      return;
    }

    // Native setup
    try {
      const dirInfo = await FileSystem.getInfoAsync(
        CACHE_CONFIG.CACHE_DIRECTORY
      );
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(CACHE_CONFIG.CACHE_DIRECTORY, {
          intermediates: true,
        });
      }
      this.initialized = true;
      this.cleanupCache().catch((error) =>
        logDebug('[ImageCacheService] Native cleanup error:', error)
      );
    } catch (error) {
      logDebug('[ImageCacheService] Native setup error:', error);
      this.initialized = false; // Retry on next use
    }
  }

  /**
   * Ensure the cache is initialized before proceeding
   */
  private async ensureInitialized(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) {
      await this.initPromise;
    } else {
      // Should not happen if constructor ran, but as fallback:
      this.initPromise = this.setupCacheDirectory();
      await this.initPromise;
    }
    // Clear promise after completion
    this.initPromise = null;
  }

  /**
   * Clean up old cache entries (Metadata relevant for both, files for native)
   */
  private async cleanupCache(): Promise<void> {
    try {
      // Use crossPlatformStorage
      const keys = await crossPlatformStorage.getAllKeys();
      const cacheKeys = keys.filter((key) =>
        key.startsWith(CACHE_CONFIG.STORAGE_PREFIX)
      );
      if (cacheKeys.length === 0) return;

      // Use crossPlatformStorage
      const values = await crossPlatformStorage.multiGet(cacheKeys);
      if (!values) {
        // Handle potential null return from multiGet on error
        logDebug(
          '[ImageCacheService] Failed to get multiple cache entries during cleanup.'
        );
        return;
      }
      const now = Date.now();
      const expiredKeys: string[] = [];
      const entriesToCheck: CacheEntry[] = []; // For disk limit check on native

      for (const [key, value] of values) {
        if (!value) continue;
        try {
          const entry: CacheEntry = JSON.parse(value);
          if (now - entry.timestamp > CACHE_CONFIG.EXPIRY_TIME) {
            expiredKeys.push(key);
            // Attempt to delete file only on native
            if (!this.isWeb && entry.localUri) {
              FileSystem.deleteAsync(entry.localUri, {
                idempotent: true,
              }).catch(() => {}); // Best effort
            }
            memoryCache.delete(entry.url); // Remove from memory cache too
          } else if (!this.isWeb && entry.localUri && entry.size) {
            entriesToCheck.push(entry); // Collect valid native entries for size check
          }
        } catch (e) {
          expiredKeys.push(key); // Remove invalid JSON entries
        }
      }

      if (expiredKeys.length > 0) {
        // Use crossPlatformStorage
        await crossPlatformStorage.multiRemove(expiredKeys);
      }

      // Native-only disk limit enforcement
      if (!this.isWeb) {
        await this.enforceDiskCacheLimit(entriesToCheck);
      }

      this.enforceMemoryCacheLimit();
    } catch (error) {
      logDebug('[ImageCacheService] Cleanup error:', error);
    }
  }

  /**
   * Remove a specific cache entry (Metadata + Native File)
   */
  private async removeCacheEntry(entry: CacheEntry): Promise<void> {
    try {
      const key = `${CACHE_CONFIG.STORAGE_PREFIX}${this.hashUrl(entry.url)}`;
      // Use crossPlatformStorage
      await crossPlatformStorage.removeItem(key);
      memoryCache.delete(entry.url);

      // Remove the file only on native
      if (!this.isWeb && entry.localUri) {
        const fileInfo = await FileSystem.getInfoAsync(entry.localUri);
        if (fileInfo.exists) {
          await FileSystem.deleteAsync(entry.localUri, { idempotent: true });
        }
      }
    } catch (error) {
      logDebug('[ImageCacheService] Remove entry error:', error);
    }
  }

  /**
   * Enforce disk cache size limit by removing oldest entries (Native Only)
   * Accepts pre-filtered list of valid native entries.
   */
  private async enforceDiskCacheLimit(
    currentEntries: CacheEntry[]
  ): Promise<void> {
    if (this.isWeb) return; // Native only

    try {
      let totalSize = 0;
      const validNativeEntries: CacheEntry[] = [];

      // Verify files still exist and calculate size
      for (const entry of currentEntries) {
        if (entry.localUri && entry.size) {
          try {
            const fileInfo = await FileSystem.getInfoAsync(entry.localUri);
            if (fileInfo.exists) {
              totalSize += entry.size;
              validNativeEntries.push(entry);
            } else {
              // File missing, remove metadata
              const key = `${CACHE_CONFIG.STORAGE_PREFIX}${this.hashUrl(entry.url)}`;
              // Use crossPlatformStorage
              crossPlatformStorage.removeItem(key).catch(() => {});
              memoryCache.delete(entry.url);
            }
          } catch {
            /* Ignore errors checking individual files */
          }
        }
      }

      if (totalSize <= CACHE_CONFIG.MAX_DISK_CACHE_SIZE) return;

      validNativeEntries.sort((a, b) => a.timestamp - b.timestamp); // Oldest first

      let currentSize = totalSize;
      for (const entry of validNativeEntries) {
        if (currentSize <= CACHE_CONFIG.MAX_DISK_CACHE_SIZE) break;
        await this.removeCacheEntry(entry); // removeCacheEntry handles file deletion
        currentSize -= entry.size || 0;
      }
    } catch (error) {
      logDebug('[ImageCacheService] Disk cache limit error:', error);
    }
  }

  /**
   * Enforce memory cache item limit
   */
  private enforceMemoryCacheLimit(): void {
    if (memoryCache.size <= CACHE_CONFIG.MAX_MEMORY_ITEMS) return;
    const entries = Array.from(memoryCache.entries());
    entries.sort((a, b) => a[1].timestamp - b[1].timestamp); // Oldest first
    const entriesToRemove = entries.slice(
      0,
      entries.length - CACHE_CONFIG.MAX_MEMORY_ITEMS
    );
    for (const [key] of entriesToRemove) {
      memoryCache.delete(key);
    }
  }

  /**
   * Create a hash from a URL for use as a cache key
   */
  private hashUrl(url: string): string {
    let hash = 0;
    for (let i = 0; i < url.length; i++) {
      const char = url.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return hash.toString(36);
  }

  /**
   * Get the local URI (native) or original URL (web) for an image.
   */
  async getCachedImageUri(
    url: string | null | undefined,
    category?: string
  ): Promise<string | null> {
    if (!url) return null;

    if (url.startsWith('file:') || url.startsWith('data:')) {
      return url; // Return local/data URIs directly
    }

    const isCacheable = CACHE_CONFIG.CACHEABLE_URL_PATTERNS.some((pattern) =>
      url.includes(pattern)
    );
    if (!isCacheable) {
      return url; // Return non-cacheable URLs directly
    }

    await this.ensureInitialized();

    // --- Web Specific Logic ---
    if (this.isWeb) {
      // On web, we don't manage local files. Rely on browser cache.
      // Check memory cache for quick access (stores original URL)
      const memoryItem = memoryCache.get(url);
      if (memoryItem) {
        memoryItem.timestamp = Date.now(); // Update access time
        if (category) memoryItem.category = category;
        return memoryItem.localUri; // Return original URL stored
      }
      // Check AsyncStorage for metadata (optional, could just rely on browser)
      const cacheKey = `${CACHE_CONFIG.STORAGE_PREFIX}${this.hashUrl(url)}`;
      // Use crossPlatformStorage
      const cacheData = await crossPlatformStorage.getItem(cacheKey);
      if (cacheData) {
        try {
          const entry: CacheEntry = JSON.parse(cacheData);
          if (Date.now() - entry.timestamp <= CACHE_CONFIG.EXPIRY_TIME) {
            // Update memory cache
            memoryCache.set(url, {
              localUri: url,
              timestamp: Date.now(),
              category: entry.category || category,
            });
            this.enforceMemoryCacheLimit();
            // Update timestamp in AsyncStorage
            entry.timestamp = Date.now();
            if (category) entry.category = category;
            // Use crossPlatformStorage
            await crossPlatformStorage.setItem(cacheKey, JSON.stringify(entry));
            return url; // Return original URL
          } else {
            // Expired, remove from AsyncStorage
            // Use crossPlatformStorage
            await crossPlatformStorage.removeItem(cacheKey);
          }
        } catch {
          // Use crossPlatformStorage
          await crossPlatformStorage.removeItem(cacheKey);
        } // Remove invalid entry
      }

      // Not in caches, add metadata entry and return original URL
      const newEntry: CacheEntry = { url, timestamp: Date.now(), category };
      // Use crossPlatformStorage
      await crossPlatformStorage.setItem(cacheKey, JSON.stringify(newEntry));
      memoryCache.set(url, { localUri: url, timestamp: Date.now(), category });
      this.enforceMemoryCacheLimit();
      return url;
    }

    // --- Native Specific Logic ---
    try {
      // Check memory cache first
      const memoryCacheItem = memoryCache.get(url);
      if (memoryCacheItem && memoryCacheItem.localUri) {
        const fileInfo = await FileSystem.getInfoAsync(
          memoryCacheItem.localUri
        );
        if (fileInfo.exists) {
          memoryCacheItem.timestamp = Date.now();
          if (category) memoryCacheItem.category = category;
          return memoryCacheItem.localUri;
        } else {
          memoryCache.delete(url); // File missing
        }
      }

      // Check AsyncStorage cache
      const cacheKey = `${CACHE_CONFIG.STORAGE_PREFIX}${this.hashUrl(url)}`;
      // Use crossPlatformStorage
      const cacheData = await crossPlatformStorage.getItem(cacheKey);

      if (cacheData) {
        const cacheEntry: CacheEntry = JSON.parse(cacheData);
        if (Date.now() - cacheEntry.timestamp > CACHE_CONFIG.EXPIRY_TIME) {
          await this.removeCacheEntry(cacheEntry); // Expired
        } else if (cacheEntry.localUri) {
          const fileInfo = await FileSystem.getInfoAsync(cacheEntry.localUri);
          if (fileInfo.exists) {
            if (category && category !== cacheEntry.category) {
              cacheEntry.category = category;
            }
            cacheEntry.timestamp = Date.now(); // Update timestamp
            // Use crossPlatformStorage
            await crossPlatformStorage.setItem(
              cacheKey,
              JSON.stringify(cacheEntry)
            );
            memoryCache.set(url, {
              localUri: cacheEntry.localUri,
              timestamp: Date.now(),
              size: (fileInfo as any).size || 0,
              category: cacheEntry.category,
            });
            this.enforceMemoryCacheLimit();
            return cacheEntry.localUri;
          } else {
            await this.removeCacheEntry(cacheEntry); // File missing
          }
        }
      }

      // Not in cache, download (Native only)
      const filename = this.hashUrl(url) + '.img';
      const localUri = `${CACHE_CONFIG.CACHE_DIRECTORY}${filename}`;

      // Use CloudFrontHandler for CloudFront URLs, or appropriate handler for others
      let downloadSuccess = false;
      let downloadError = null;

      try {
        // Determine if this is a CloudFront URL or S3 URL that needs special handling
        if (url.includes('cloudfront.net') || url.includes('amazonaws.com')) {
          logDebug(`[ImageCacheService] Using CloudFrontHandler for: ${url}`);
          const cloudFrontHandler = new CloudFrontHandler();
          const result = await cloudFrontHandler.handleImage(url, {});

          if (result.success && result.uri) {
            // If CloudFrontHandler returned a file:// URI, use that
            if (result.uri.startsWith('file://')) {
              // We might need to copy the file to our cache directory
              if (result.uri !== localUri) {
                await FileSystem.copyAsync({
                  from: result.uri,
                  to: localUri,
                });
              }
              downloadSuccess = true;
            }
          } else {
            downloadError = result.error;
          }
        } else {
          // For other URLs, use the enhanced image service
          const result = await enhancedImageService.loadImage(url, {
            forceReload: true,
          });

          if (result.success && result.uri) {
            if (result.uri.startsWith('file://')) {
              // Copy the file to our cache directory if needed
              if (result.uri !== localUri) {
                await FileSystem.copyAsync({
                  from: result.uri,
                  to: localUri,
                });
              }
              downloadSuccess = true;
            }
          } else {
            downloadError = result.error;
          }
        }

        // Fallback to direct download as last resort
        if (!downloadSuccess) {
          logDebug(
            `[ImageCacheService] Specialized handlers failed, trying direct download: ${url}`
          );
          const downloadResult = await FileSystem.downloadAsync(url, localUri, {
            headers: {
              Origin: 'https://vestigeapp.com',
              Referer: 'https://vestigeapp.com/',
              Accept: '*/*',
            },
          });

          downloadSuccess = downloadResult.status === 200;
        }
      } catch (err) {
        logDebug(`[ImageCacheService] Error during download: ${url}`, err);
        downloadError = err;
      }

      if (downloadSuccess) {
        const fileInfo = await FileSystem.getInfoAsync(localUri, {
          size: true,
        });
        const fileSize = (fileInfo as any).size || 0;

        const newEntry: CacheEntry = {
          url,
          timestamp: Date.now(),
          localUri,
          size: fileSize,
          category,
        };
        // Use crossPlatformStorage
        await crossPlatformStorage.setItem(cacheKey, JSON.stringify(newEntry));
        memoryCache.set(url, {
          localUri,
          timestamp: Date.now(),
          size: fileSize,
          category,
        });
        this.enforceMemoryCacheLimit();
        await this.enforceDiskCacheLimit([]); // Pass empty array to force re-check

        return localUri;
      } else {
        // Download failed, cleanup potentially partial file
        FileSystem.deleteAsync(localUri, { idempotent: true }).catch(() => {});
        logDebug(
          `[ImageCacheService] Failed to download ${url}: ${downloadError || 'Unknown error'}`
        );
        return url; // Return original URL on failure
      }
    } catch (error) {
      logDebug(
        '[ImageCacheService] Error getting/caching native image:',
        url,
        error
      );
      return url; // Return original URL on error
    }
  }

  /**
   * Prefetch an array of images in the background
   */
  async prefetchImages(
    urls: (string | null | undefined)[],
    category?: string
  ): Promise<void> {
    const validUrls = urls.filter((url) => !!url) as string[];
    if (validUrls.length === 0) return;

    // No actual file prefetching on web, maybe just populate metadata?
    // For now, make it a no-op on web to avoid issues.
    if (this.isWeb) return;

    // Native prefetching
    return new Promise((resolve) => {
      setTimeout(async () => {
        // Run slightly delayed
        try {
          await this.ensureInitialized();
          const batchSize = 5;
          for (let i = 0; i < validUrls.length; i += batchSize) {
            const batch = validUrls.slice(i, i + batchSize);
            // Use getCachedImageUri which handles download if needed
            await Promise.all(
              batch.map((url) =>
                this.getCachedImageUri(url, category).catch(() => {})
              )
            ); // Ignore individual errors
          }
        } catch (error) {
          logDebug('[ImageCacheService] Prefetch error:', error);
        }
        resolve();
      }, 100);
    });
  }

  /**
   * Clear all cached images (Metadata + Native Files)
   */
  async clearCache(): Promise<void> {
    try {
      await this.ensureInitialized();
      memoryCache.clear();

      // Use crossPlatformStorage
      const keys = await crossPlatformStorage.getAllKeys();
      const cacheKeys = keys.filter((key) =>
        key.startsWith(CACHE_CONFIG.STORAGE_PREFIX)
      );
      if (cacheKeys.length > 0) {
        // Use crossPlatformStorage
        await crossPlatformStorage.multiRemove(cacheKeys);
      }

      // Native only: Delete cache directory contents
      if (!this.isWeb && CACHE_CONFIG.CACHE_DIRECTORY) {
        await FileSystem.deleteAsync(CACHE_CONFIG.CACHE_DIRECTORY, {
          idempotent: true,
        });
        await FileSystem.makeDirectoryAsync(CACHE_CONFIG.CACHE_DIRECTORY, {
          intermediates: true,
        }); // Recreate
        logDebug('[ImageCacheService] Native cache directory cleared.');
      }
      logDebug('[ImageCacheService] Cache cleared.');
    } catch (error) {
      logDebug('[ImageCacheService] Clear cache error:', error);
    }
  }

  /**
   * Clear cached images for a specific category (Metadata + Native Files)
   */
  async clearCategoryCache(category: string): Promise<void> {
    if (!category) return;
    logDebug(`[ImageCacheService] Clearing cache for category: ${category}`);

    try {
      await this.ensureInitialized();
      const keysToRemove: string[] = [];
      const filesToDelete: string[] = []; // Native only

      // Clear memory cache entries for category
      for (const [url, entry] of memoryCache.entries()) {
        if (entry.category === category) {
          memoryCache.delete(url);
        }
      }

      // Find AsyncStorage entries and native files to remove
      // Use crossPlatformStorage
      const keys = await crossPlatformStorage.getAllKeys();
      const cacheKeys = keys.filter((key) =>
        key.startsWith(CACHE_CONFIG.STORAGE_PREFIX)
      );
      if (cacheKeys.length > 0) {
        // Use crossPlatformStorage
        const values = await crossPlatformStorage.multiGet(cacheKeys);
        if (!values) {
          // Handle potential null return from multiGet on error
          logDebug(
            `[ImageCacheService] Failed to get multiple cache entries during category cleanup: ${category}`
          );
          return;
        }
        for (const [key, value] of values) {
          if (!value) continue;
          try {
            const entry: CacheEntry = JSON.parse(value);
            if (entry.category === category) {
              keysToRemove.push(key);
              if (!this.isWeb && entry.localUri) {
                filesToDelete.push(entry.localUri);
              }
            }
          } catch {
            keysToRemove.push(key);
          } // Remove invalid entries too
        }
      }

      // Remove from AsyncStorage
      if (keysToRemove.length > 0) {
        // Use crossPlatformStorage
        await crossPlatformStorage.multiRemove(keysToRemove);
      }

      // Native only: Delete files
      if (!this.isWeb && filesToDelete.length > 0) {
        await Promise.all(
          filesToDelete.map(
            (uri) =>
              FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {}) // Best effort
          )
        );
      }

      logDebug(
        `[ImageCacheService] Removed ${keysToRemove.length} ${category} cache entries.`
      );
    } catch (error) {
      logDebug(`[ImageCacheService] Clear ${category} cache error:`, error);
    }
  }

  /**
   * Get cache information for diagnostics
   */
  async getCacheInfo(): Promise<{
    memoryEntries: number;
    diskEntries: number; // AsyncStorage entries count
    totalSize: number; // Native filesystem size
    categoryCounts: Record<string, number>;
  }> {
    let nativeTotalSize = 0;
    let diskEntryCount = 0;
    const categoryCounts: Record<string, number> = {};

    try {
      await this.ensureInitialized();

      // Get AsyncStorage entries
      // Use crossPlatformStorage
      const keys = await crossPlatformStorage.getAllKeys();
      const cacheKeys = keys.filter((key) =>
        key.startsWith(CACHE_CONFIG.STORAGE_PREFIX)
      );
      diskEntryCount = cacheKeys.length;

      if (cacheKeys.length > 0) {
        // Use crossPlatformStorage
        const values = await crossPlatformStorage.multiGet(cacheKeys);
        if (!values) {
          // Handle potential null return from multiGet on error
          logDebug(
            '[ImageCacheService] Failed to get multiple cache entries during getCacheInfo.'
          );
        } else {
          for (const [_, value] of values) {
            if (!value) continue;
            try {
              const entry: CacheEntry = JSON.parse(value);
              if (entry.category) {
                categoryCounts[entry.category] =
                  (categoryCounts[entry.category] || 0) + 1;
              }
              // Accumulate size only if native and size exists
              if (!this.isWeb && entry.size) {
                // Could optionally re-verify file existence here for accuracy
                nativeTotalSize += entry.size;
              }
            } catch {
              /* Skip invalid */
            }
          }
        }
      }

      // Native only: Could re-read directory for more accurate size, but might be slow.
      // Relying on stored metadata size for now.
    } catch (error) {
      logDebug('[ImageCacheService] Get cache info error:', error);
    }

    return {
      memoryEntries: memoryCache.size,
      diskEntries: diskEntryCount,
      totalSize: nativeTotalSize, // Represents native disk usage
      categoryCounts,
    };
  }

  /**
   * Process a URL through the image URL formatter and caching mechanism
   */
  async getOptimizedImageUrl(
    input: string | null | undefined,
    token?: string | null,
    category?: string
  ): Promise<string | null> {
    if (!input) return null;
    const formattedUrl = getImageUrl(input, token); // Assumes getImageUrl is safe
    if (!formattedUrl) return null;
    return this.getCachedImageUri(formattedUrl, category);
  }
}

// Export singleton instance
export const imageCacheService = new ImageCacheService();

// Helper function to get optimized cached image
export const getCachedImage = async (
  url: string | null | undefined,
  token?: string | null,
  category?: string
): Promise<string | null> => {
  return imageCacheService.getOptimizedImageUrl(url, token, category);
};

// Helper to prefetch multiple images
export const prefetchImages = async (
  urls: (string | null | undefined)[],
  category?: string
): Promise<void> => {
  return imageCacheService.prefetchImages(urls, category);
};

// Helper to clear a category of cached images
export const clearCategoryCache = async (category: string): Promise<void> => {
  return imageCacheService.clearCategoryCache(category);
};

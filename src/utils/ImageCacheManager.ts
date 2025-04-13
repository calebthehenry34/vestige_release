/**
 * ImageCacheManager.ts
 *
 * A comprehensive image cache manager that handles:
 * - Efficient storage and retrieval of cached images
 * - Cache expiration and cleanup
 * - Memory and disk space management
 * - Cache validation
 */

import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const IS_WEB = Platform.OS === 'web';

// Cache configuration
const CACHE_CONFIG = {
  // Maximum cache size (2GB) - Applies mainly to native
  MAX_CACHE_SIZE: 2 * 1024 * 1024 * 1024,
  // Normal cache entry expiration (7 days)
  CACHE_EXPIRY: 7 * 24 * 60 * 60 * 1000,
  // For emergency situations, we'll use entries up to this old (30 days)
  EMERGENCY_CACHE_EXPIRY: 30 * 24 * 60 * 60 * 1000,
  // Storage key for cache metadata (AsyncStorage works on web)
  METADATA_KEY: 'enhanced_image_cache_metadata',
  // Directory name for the enhanced image cache (Native only)
  CACHE_DIR_NAME: 'enhanced_image_cache',
  // Cleanup interval (check every hour)
  CLEANUP_INTERVAL: 60 * 60 * 1000,
};

// Cache entry metadata
interface CacheEntry {
  uri: string;         // Original URI
  cachedPath: string;  // Local cached path (Native only)
  size: number;        // File size in bytes (Native only)
  timestamp: number;   // When it was cached
  lastAccessed: number; // When it was last accessed
  accessCount: number;  // How many times it was accessed
  hash: string;        // Content hash (for validation)
}

// Cache metadata
interface CacheMetadata {
  entries: Record<string, CacheEntry>;
  totalSize: number; // Tracks native cache size
  lastCleanup: number;
}

// File system info type (Native only relevance)
interface FileInfo {
  exists: boolean;
  size?: number;
  uri?: string;
  isDirectory?: boolean;
  modificationTime?: number;
}

/**
 * ImageCacheManager - Handles all caching operations for images.
 * On Web, it bypasses FileSystem operations and relies on browser caching.
 */
export class ImageCacheManager {
  private isWeb = IS_WEB;
  private metadata: CacheMetadata = {
    entries: {},
    totalSize: 0,
    lastCleanup: 0,
  };

  private initialized: boolean = false;
  private initPromise: Promise<void> | null = null;
  private cacheDirectory: string = ''; // Native only
  private cleanupTimeout: NodeJS.Timeout | null = null;

  /**
   * Initialize the cache manager
   */
  public async initialize(): Promise<void> {
    if (this.initialized) return;

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = this.doInitialize();
    return this.initPromise;
  }

  /**
   * Internal initialization method
   */
  private async doInitialize(): Promise<void> {
    try {
      // Load metadata (works on web via AsyncStorage)
      await this.loadMetadata();

      if (!this.isWeb) {
        // Native-specific FileSystem setup
        const baseDir = FileSystem.cacheDirectory;
        if (!baseDir) {
          throw new Error('Native cache directory not available');
        }
        this.cacheDirectory = `${baseDir}${CACHE_CONFIG.CACHE_DIR_NAME}/`;

        const dirInfo = await FileSystem.getInfoAsync(this.cacheDirectory);
        if (!dirInfo.exists) {
          await FileSystem.makeDirectoryAsync(this.cacheDirectory, { intermediates: true });
        }
        // Validate native cache files against metadata
        await this.validateMetadata();
      } else {
         console.log('[ImageCacheManager] Web platform: Skipping FileSystem setup.');
         // Optionally clear web-specific metadata if needed, though AsyncStorage persists
      }

      // Schedule cleanup check (relevant for metadata cleanup on both platforms)
      this.scheduleCleanup();

      this.initialized = true;
      console.log(`[ImageCacheManager] Successfully initialized for ${Platform.OS}.`);

    } catch (error) {
      console.error('[ImageCacheManager] Initialization error:', error);
      // Use defaults if initialization fails
      this.metadata = { entries: {}, totalSize: 0, lastCleanup: 0 };
      this.cacheDirectory = this.isWeb ? '' : (FileSystem.cacheDirectory || '');
      this.initialized = true; // Mark as initialized to prevent repeated attempts
    } finally {
        this.initPromise = null; // Clear promise after completion/failure
    }
  }

  /**
   * Load metadata from storage (AsyncStorage)
   */
  private async loadMetadata(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(CACHE_CONFIG.METADATA_KEY);
      if (data) {
        this.metadata = JSON.parse(data);
        // Basic validation of loaded metadata structure could go here if needed
      }
    } catch (error) {
      console.error('[ImageCacheManager] Failed to load metadata:', error);
      this.metadata = { entries: {}, totalSize: 0, lastCleanup: 0 }; // Reset on failure
    }
  }

  /**
   * Save metadata to storage (AsyncStorage)
   */
  private async saveMetadata(): Promise<void> {
    try {
      await AsyncStorage.setItem(CACHE_CONFIG.METADATA_KEY, JSON.stringify(this.metadata));
    } catch (error) {
      console.error('[ImageCacheManager] Failed to save metadata:', error);
    }
  }

  /**
   * Validate metadata by checking that files actually exist (Native Only)
   */
  private async validateMetadata(): Promise<void> {
    if (this.isWeb) return; // Filesystem validation is native-only

    try {
      const validEntries: Record<string, CacheEntry> = {};
      let validSize = 0;

      for (const [key, entry] of Object.entries(this.metadata.entries)) {
        if (!entry || !entry.cachedPath) continue; // Skip entries without a path

        try {
          const fileInfo = await FileSystem.getInfoAsync(entry.cachedPath);
          if (fileInfo && fileInfo.exists) {
            entry.size = fileInfo.size || 0; // Update size
            validEntries[key] = entry;
            validSize += entry.size;
          } else {
            console.log(`[ImageCacheManager] Removing missing native cache entry: ${key}`);
          }
        } catch (error) {
          // Log error but continue validation
          console.error(`[ImageCacheManager] Error checking native cache entry ${key}:`, error);
        }
      }

      this.metadata.entries = validEntries;
      this.metadata.totalSize = validSize;
      await this.saveMetadata(); // Save corrected metadata

    } catch (error) {
      console.error('[ImageCacheManager] Failed to validate native metadata:', error);
    }
  }

  /**
   * Schedule cache cleanup (Metadata cleanup relevant for both)
   */
  private scheduleCleanup(): void {
    if (this.cleanupTimeout) {
      clearTimeout(this.cleanupTimeout);
    }

    this.cleanupTimeout = setTimeout(() => {
      this.cleanCache() // cleanCache handles platform difference
        .catch(error => console.error('[ImageCacheManager] Cleanup error:', error))
        .finally(() => this.scheduleCleanup()); // Reschedule after completion
    }, CACHE_CONFIG.CLEANUP_INTERVAL);
  }

  /**
   * Compute a hash for a URI (for cache key) - Used by both
   */
  private computeHash(uri: string): string {
    let hash = 0;
    for (let i = 0; i < uri.length; i++) {
      const char = uri.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16);
  }

  /**
   * Generate a cached filename for a URI (Native Only)
   */
  private getCacheFilename(uri: string): string {
    // This function is primarily for native file naming
    if (this.isWeb) return ''; // Not used for web file paths

    const hash = this.computeHash(uri);
    let ext = 'jpg';
    try {
      const matches = uri.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
      if (matches && matches.length > 1 && matches[1]) {
        ext = matches[1].toLowerCase();
        if (ext === 'jpeg') ext = 'jpg';
        if (!['jpg', 'png', 'gif', 'webp'].includes(ext)) {
          ext = 'jpg';
        }
      }
    } catch (e) { /* Use default */ }
    return `${hash}.${ext}`;
  }

  /**
   * Check if an image is cached (Native Only for file check)
   */
  public async hasCachedImage(uri: string, allowExpired: boolean = false): Promise<boolean> {
    if (this.isWeb) return false; // No filesystem cache check on web

    await this.initialize();

    const entry = this.metadata.entries[uri];
    if (!entry || !entry.cachedPath) return false;

    const now = Date.now();
    if (!allowExpired && now - entry.timestamp > CACHE_CONFIG.CACHE_EXPIRY) {
      return false; // Expired
    }

    try {
      const fileInfo: FileInfo = await FileSystem.getInfoAsync(entry.cachedPath);
      return !!fileInfo && fileInfo.exists === true;
    } catch (error) {
      console.warn(`[ImageCacheManager] Error checking native cache status for ${uri}:`, error);
      return false;
    }
  }

  /**
   * Get a cached image path (Native Only)
   */
  public async getCachedImage(uri: string, allowExpired: boolean = false): Promise<string | null> {
     if (this.isWeb) return null; // Return null on web, expect component to use original URI

    await this.initialize();

    const entry = this.metadata.entries[uri];
    if (!entry || !entry.cachedPath) return null;

    const now = Date.now();
    const maxAge = allowExpired ? CACHE_CONFIG.EMERGENCY_CACHE_EXPIRY : CACHE_CONFIG.CACHE_EXPIRY;
    if (now - entry.timestamp > maxAge) {
        return null; // Too old
    }

    try {
      const fileInfo: FileInfo = await FileSystem.getInfoAsync(entry.cachedPath);
      if (!fileInfo || !fileInfo.exists) {
        // File missing, remove invalid entry from metadata
        delete this.metadata.entries[uri];
        this.metadata.totalSize -= entry.size;
        this.saveMetadata().catch(err => console.error('[ImageCacheManager] Error saving metadata after removing missing entry:', err));
        return null;
      }

      // Update access info (relevant for native LRU)
      entry.lastAccessed = now;
      entry.accessCount += 1;
      this.saveMetadata().catch(err => console.error('[ImageCacheManager] Error saving metadata after access update:', err));

      return entry.cachedPath; // Return the native file path
    } catch (error) {
      console.error(`[ImageCacheManager] Error getting native cache entry ${uri}:`, error);
      return null;
    }
  }

  /**
   * Cache an image (Native Only for file operations)
   */
  public async cacheImage(uri: string, localPath: string): Promise<string | null> {
    if (this.isWeb) return uri; // On web, return original URI, no file caching here

    await this.initialize();

    // Skip caching if source isn't a network URI (already local)
    if (!localPath.startsWith('http://') && !localPath.startsWith('https://')) {
       return uri; // Return original URI if source is local
    }

    try {
      // Check source file exists (important for native copy)
      const sourceInfo: FileInfo = await FileSystem.getInfoAsync(localPath);
      if (!sourceInfo || !sourceInfo.exists) {
        console.error(`[ImageCacheManager] Native source file does not exist: ${localPath}`);
        return null; // Cannot cache if source doesn't exist
      }

      const filename = this.getCacheFilename(uri);
      const cachedPath = `${this.cacheDirectory}${filename}`;
      const fileSize = sourceInfo.size || 0;

      // Handle existing entry update or new entry creation
      const existingEntry = this.metadata.entries[uri];
      if (existingEntry) {
        if (existingEntry.cachedPath === cachedPath) { // Already cached correctly
             existingEntry.timestamp = Date.now();
             existingEntry.lastAccessed = Date.now();
             await this.saveMetadata();
             return cachedPath;
        } else { // Overwrite old entry
             try {
                 await FileSystem.deleteAsync(existingEntry.cachedPath, { idempotent: true });
                 this.metadata.totalSize -= existingEntry.size;
             } catch (e) { /* Ignore delete error */ }
        }
      }

      // Ensure space
      if (this.metadata.totalSize + fileSize > CACHE_CONFIG.MAX_CACHE_SIZE) {
        await this.makeSpace(fileSize); // makeSpace is native-only
      }

      // Copy file
      await FileSystem.copyAsync({ from: localPath, to: cachedPath });

      // Update metadata
      this.metadata.entries[uri] = {
        uri, cachedPath, size: fileSize,
        timestamp: Date.now(), lastAccessed: Date.now(),
        accessCount: 1, hash: this.computeHash(uri),
      };
      this.metadata.totalSize += fileSize;
      await this.saveMetadata();

      return cachedPath; // Return new native cache path
    } catch (error) {
      console.error(`[ImageCacheManager] Error caching native image ${uri}:`, error);
      // Attempt to clean up partially downloaded file if error occurred
      const filename = this.getCacheFilename(uri);
      const cachedPath = `${this.cacheDirectory}${filename}`;
      FileSystem.deleteAsync(cachedPath, { idempotent: true }).catch(() => {}); // Best effort cleanup
      return null; // Indicate caching failed
    }
  }

  /**
   * Make space in the cache (Native Only)
   */
  private async makeSpace(neededSize: number): Promise<void> {
    if (this.isWeb) return; // Filesystem operation

    const entries = Object.values(this.metadata.entries).filter(entry => !!entry && entry.cachedPath);
    if (entries.length === 0) return;

    entries.sort((a, b) => a.lastAccessed - b.lastAccessed); // LRU

    let freedSpace = 0;
    const now = Date.now();

    // Pass 1: Remove expired
    const expiredEntries = entries.filter(e => now - e.timestamp > CACHE_CONFIG.CACHE_EXPIRY);
    for (const entry of expiredEntries) {
        if (freedSpace >= neededSize) break;
        try {
            await FileSystem.deleteAsync(entry.cachedPath, { idempotent: true });
            freedSpace += entry.size;
            this.metadata.totalSize -= entry.size;
            delete this.metadata.entries[entry.uri];
        } catch (error) { console.error(`[ImageCacheManager] Error deleting expired file ${entry.cachedPath}:`, error); }
    }

    // Pass 2: Remove oldest if still needed
    if (freedSpace < neededSize) {
        const remainingEntries = Object.values(this.metadata.entries)
                                     .filter(entry => !!entry && entry.cachedPath)
                                     .sort((a, b) => a.lastAccessed - b.lastAccessed); // Re-sort remaining by LRU
        for (const entry of remainingEntries) {
            if (freedSpace >= neededSize) break;
            try {
                await FileSystem.deleteAsync(entry.cachedPath, { idempotent: true });
                freedSpace += entry.size;
                this.metadata.totalSize -= entry.size;
                delete this.metadata.entries[entry.uri];
            } catch (error) { console.error(`[ImageCacheManager] Error deleting LRU file ${entry.cachedPath}:`, error); }
        }
    }

    if (freedSpace > 0) {
        await this.saveMetadata();
        console.log(`[ImageCacheManager] Freed ${freedSpace} bytes of native cache space`);
    }
  }

  /**
   * Clean the cache (Handles platform difference)
   */
  public async cleanCache(): Promise<void> {
    await this.initialize(); // Ensure initialized

    const now = Date.now();
    let expiredEntriesFound = false;

    // Clean metadata (relevant for both platforms)
    const validEntries: Record<string, CacheEntry> = {};
    let nativeValidSize = 0; // Only track native size

    for (const [uri, entry] of Object.entries(this.metadata.entries)) {
        if (entry && now - entry.timestamp <= CACHE_CONFIG.CACHE_EXPIRY) {
            // Keep non-expired metadata entries
            validEntries[uri] = entry;
            if (!this.isWeb && entry.cachedPath) {
                 // If native, re-accumulate size (could re-validate file existence here too if needed)
                 nativeValidSize += entry.size;
            }
        } else if (entry) {
            expiredEntriesFound = true;
            // If native, attempt to delete the expired file
            if (!this.isWeb && entry.cachedPath) {
                FileSystem.deleteAsync(entry.cachedPath, { idempotent: true })
                    .catch(error => console.error(`[ImageCacheManager] Error deleting expired file ${entry.cachedPath} during cleanup:`, error));
            }
        }
    }

    this.metadata.entries = validEntries;
    this.metadata.totalSize = nativeValidSize; // Update total size based on remaining native files
    this.metadata.lastCleanup = now;

    // Native-specific: Check if total size exceeds threshold and trigger makeSpace
    if (!this.isWeb && this.metadata.totalSize > CACHE_CONFIG.MAX_CACHE_SIZE * 0.9) {
        const targetSize = CACHE_CONFIG.MAX_CACHE_SIZE * 0.7;
        const sizeToFree = this.metadata.totalSize - targetSize;
        if (sizeToFree > 0) {
            await this.makeSpace(sizeToFree); // makeSpace will save metadata again
        } else {
             await this.saveMetadata(); // Save metadata if makeSpace wasn't needed
        }
    } else {
         await this.saveMetadata(); // Save updated metadata
    }

    if (expiredEntriesFound) {
        console.log(`[ImageCacheManager] Cleaned expired cache entries.`);
    }
  }

  /**
   * Clear the entire cache (Handles platform difference)
   */
  public async clearCache(): Promise<void> {
    await this.initialize();

    // Native: Delete all files in cache directory
    if (!this.isWeb && this.cacheDirectory) {
      try {
        await FileSystem.deleteAsync(this.cacheDirectory, { idempotent: true });
        // Recreate directory after deleting
        await FileSystem.makeDirectoryAsync(this.cacheDirectory, { intermediates: true });
        console.log('[ImageCacheManager] Native cache directory cleared and recreated.');
      } catch (error) {
        console.error('[ImageCacheManager] Error clearing native cache directory:', error);
      }
    }

    // Both: Reset metadata in AsyncStorage
    this.metadata = { entries: {}, totalSize: 0, lastCleanup: Date.now() };
    await this.saveMetadata();

    console.log('[ImageCacheManager] Cache metadata cleared.');
  }

  /**
   * Get cache statistics (totalSize is native-only)
   */
  public getCacheStats(): {
    totalEntries: number; // Metadata entries count
    totalSize: number;    // Native filesystem size
    oldestEntry: number;  // Timestamp
    newestEntry: number;  // Timestamp
  } {
    const entries = Object.values(this.metadata.entries).filter(entry => !!entry);
    let oldestTimestamp = Date.now();
    let newestTimestamp = 0;

    for (const entry of entries) {
      if (entry) {
        oldestTimestamp = Math.min(oldestTimestamp, entry.timestamp);
        newestTimestamp = Math.max(newestTimestamp, entry.timestamp);
      }
    }

    return {
      totalEntries: entries.length,
      totalSize: this.isWeb ? 0 : this.metadata.totalSize, // Size is only relevant for native
      oldestEntry: entries.length > 0 ? oldestTimestamp : 0,
      newestEntry: entries.length > 0 ? newestTimestamp : 0,
    };
  }
}

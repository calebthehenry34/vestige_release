import { useCallback, useEffect, useRef } from 'react';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { MediaItem } from '../utils/types';

const CACHE_DIR = `${FileSystem.cacheDirectory}media-editor/`;
const MAX_CACHE_SIZE = 500 * 1024 * 1024; // 500MB
const CACHE_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours

interface CacheEntry {
  uri: string;
  size: number;
  timestamp: number;
}

interface CacheMetadata {
  entries: Record<string, CacheEntry>;
  totalSize: number;
}

export function useMediaCache() {
  const metadata = useRef<CacheMetadata>({
    entries: {},
    totalSize: 0,
  });

  // Initialize cache directory and load metadata
  useEffect(() => {
    const initCache = async () => {
      try {
        // Create cache directory if it doesn't exist
        const dirInfo = await FileSystem.getInfoAsync(CACHE_DIR);
        if (!dirInfo.exists) {
          await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
        }

        // Load cache metadata
        const metadataPath = `${CACHE_DIR}metadata.json`;
        const metadataInfo = await FileSystem.getInfoAsync(metadataPath);
        if (metadataInfo.exists) {
          const content = await FileSystem.readAsStringAsync(metadataPath);
          metadata.current = JSON.parse(content);
        }

        // Clean expired entries
        await cleanExpiredEntries();
      } catch (error) {
        console.error('Error initializing cache:', error);
      }
    };

    initCache();
  }, []);

  // Save metadata to disk
  const saveMetadata = useCallback(async () => {
    try {
      const metadataPath = `${CACHE_DIR}metadata.json`;
      await FileSystem.writeAsStringAsync(
        metadataPath,
        JSON.stringify(metadata.current)
      );
    } catch (error) {
      console.error('Error saving cache metadata:', error);
    }
  }, []);

  // Clean expired entries
  const cleanExpiredEntries = useCallback(async () => {
    const now = Date.now();
    const entries = metadata.current.entries;
    let totalSize = 0;

    for (const [key, entry] of Object.entries(entries)) {
      if (now - entry.timestamp > CACHE_EXPIRY) {
        // Delete expired file
        try {
          await FileSystem.deleteAsync(entry.uri, { idempotent: true });
          delete entries[key];
        } catch (error) {
          console.error('Error deleting expired cache entry:', error);
        }
      } else {
        totalSize += entry.size;
      }
    }

    metadata.current.totalSize = totalSize;
    await saveMetadata();
  }, [saveMetadata]);

  // Make space in cache if needed
  const makeSpace = useCallback(async (neededSize: number) => {
    if (metadata.current.totalSize + neededSize <= MAX_CACHE_SIZE) return;

    // Sort entries by timestamp
    const entries = Object.entries(metadata.current.entries)
      .sort(([, a], [, b]) => a.timestamp - b.timestamp);

    let freedSpace = 0;
    for (const [key, entry] of entries) {
      if (metadata.current.totalSize - freedSpace + neededSize <= MAX_CACHE_SIZE) break;

      try {
        await FileSystem.deleteAsync(entry.uri, { idempotent: true });
        freedSpace += entry.size;
        delete metadata.current.entries[key];
      } catch (error) {
        console.error('Error deleting cache entry:', error);
      }
    }

    metadata.current.totalSize -= freedSpace;
    await saveMetadata();
  }, [saveMetadata]);

  // Cache a media item
  const cacheItem = useCallback(async (
    item: MediaItem,
    processedUri: string
  ): Promise<string> => {
    try {
      const info = await FileSystem.getInfoAsync(processedUri);
      if (!info.exists) return processedUri;

      // Generate cache path
      const ext = processedUri.split('.').pop() || 'jpg';
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const cachePath = `${CACHE_DIR}${filename}`;

      // Make space if needed
      await makeSpace(info.size);

      // Copy file to cache
      await FileSystem.copyAsync({
        from: processedUri,
        to: cachePath,
      });

      // Update metadata
      const entry: CacheEntry = {
        uri: cachePath,
        size: info.size,
        timestamp: Date.now(),
      };
      metadata.current.entries[item.uri] = entry;
      metadata.current.totalSize += info.size;
      await saveMetadata();

      return cachePath;
    } catch (error) {
      console.error('Error caching media item:', error);
      return processedUri;
    }
  }, [makeSpace, saveMetadata]);

  // Get cached item if available
  const getCachedItem = useCallback((uri: string): string | null => {
    const entry = metadata.current.entries[uri];
    if (!entry) return null;

    // Update timestamp
    entry.timestamp = Date.now();
    saveMetadata().catch(console.error);

    return entry.uri;
  }, [saveMetadata]);

  // Clear all cached items
  const clearCache = useCallback(async () => {
    try {
      await FileSystem.deleteAsync(CACHE_DIR, { idempotent: true });
      await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
      metadata.current = { entries: {}, totalSize: 0 };
      await saveMetadata();
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }, [saveMetadata]);

  return {
    cacheItem,
    getCachedItem,
    clearCache,
  };
}

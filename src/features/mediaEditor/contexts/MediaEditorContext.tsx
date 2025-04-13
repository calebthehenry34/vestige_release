import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { MediaItem, MediaAdjustments, DEFAULT_ADJUSTMENTS } from '../utils/types';
import { useMediaBatch } from '../hooks/useMediaBatch';
import { useMediaCache } from '../hooks/useMediaCache';
import { useMemoryManager } from '../hooks/useMemoryManager';

interface MediaEditorContextValue {
  currentItem: MediaItem | null;
  adjustments: MediaAdjustments;
  processing: boolean;
  progress: number;
  error: string | null;
  setCurrentItem: (item: MediaItem | null) => void;
  updateAdjustments: (updates: Partial<MediaAdjustments>) => void;
  resetAdjustments: () => void;
  processItem: () => Promise<string>;
  processBatch: (items: MediaItem[]) => Promise<string[]>;
  cleanup: () => Promise<void>;
}

const MediaEditorContext = createContext<MediaEditorContextValue | null>(null);

interface MediaEditorProviderProps {
  children: React.ReactNode;
  onProgress?: (progress: number) => void;
  onError?: (error: string) => void;
}

export const MediaEditorProvider: React.FC<MediaEditorProviderProps> = ({
  children,
  onProgress,
  onError,
}) => {
  // State
  const [currentItem, setCurrentItem] = useState<MediaItem | null>(null);
  const [adjustments, setAdjustments] = useState<MediaAdjustments>(DEFAULT_ADJUSTMENTS);
  const [error, setError] = useState<string | null>(null);

  // Hooks
  const { state: batchState, processBatch: processMediaBatch, processPreview } = useMediaBatch({
    onProgress,
    onError: (err) => {
      setError(err);
      onError?.(err);
    },
  });

  const { cacheItem, getCachedItem, clearCache } = useMediaCache();
  const { createTempFile, cleanup: cleanupMemory } = useMemoryManager();

  // Keep track of temporary files
  const tempFiles = useRef<Set<string>>(new Set());

  // Update adjustments
  const updateAdjustments = useCallback((updates: Partial<MediaAdjustments>) => {
    setAdjustments(prev => ({
      ...prev,
      ...updates,
    }));
  }, []);

  // Reset adjustments to default
  const resetAdjustments = useCallback(() => {
    setAdjustments(DEFAULT_ADJUSTMENTS);
  }, []);

  // Process single item
  const processItem = useCallback(async (): Promise<string> => {
    if (!currentItem) throw new Error('No item selected');

    try {
      // Check cache first
      const cacheKey = `${currentItem.uri}-${JSON.stringify(adjustments)}`;
      const cachedResult = getCachedItem(cacheKey);
      if (cachedResult) return cachedResult;

      // Process preview
      const preview = await processPreview(currentItem, adjustments);

      // Create temp file
      const tempFile = await createTempFile(preview);
      tempFiles.current.add(tempFile);

      // Cache result
      const finalResult = await cacheItem(currentItem, tempFile);
      if (!finalResult) throw new Error('Failed to cache processed item');
      
      return finalResult;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      setError(message);
      onError?.(message);
      throw error;
    }
  }, [currentItem, adjustments, processPreview, createTempFile, cacheItem, getCachedItem, onError]);

  // Process multiple items
  const processBatch = useCallback(async (items: MediaItem[]): Promise<string[]> => {
    try {
      // Create adjustments map
      const adjustmentsMap = items.reduce((acc, item) => {
        acc[item.uri] = adjustments;
        return acc;
      }, {} as Record<string, MediaAdjustments>);

      // Process batch
      const results = await processMediaBatch(items, adjustmentsMap);

      // Cache results
      const cachedResults = await Promise.all(
        results.map(async (result, index) => {
          const tempFile = await createTempFile(result.uri);
          tempFiles.current.add(tempFile);
          const cachedUri = await cacheItem(items[index], tempFile);
          if (!cachedUri) throw new Error('Failed to cache processed item');
          return cachedUri;
        })
      );

      return cachedResults;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      setError(message);
      onError?.(message);
      throw error;
    }
  }, [adjustments, processMediaBatch, createTempFile, cacheItem, onError]);

  // Cleanup resources
  const cleanup = useCallback(async () => {
    try {
      // Clear temp files
      for (const file of tempFiles.current) {
        await cleanupMemory();
      }
      tempFiles.current.clear();

      // Reset state
      setCurrentItem(null);
      resetAdjustments();
      setError(null);
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }, [cleanupMemory, resetAdjustments]);

  const value: MediaEditorContextValue = {
    currentItem,
    adjustments,
    processing: batchState.processing,
    progress: batchState.progress,
    error,
    setCurrentItem,
    updateAdjustments,
    resetAdjustments,
    processItem,
    processBatch,
    cleanup,
  };

  return (
    <MediaEditorContext.Provider value={value}>
      {children}
    </MediaEditorContext.Provider>
  );
};

export const useMediaEditor = () => {
  const context = useContext(MediaEditorContext);
  if (!context) {
    throw new Error('useMediaEditor must be used within a MediaEditorProvider');
  }
  return context;
};

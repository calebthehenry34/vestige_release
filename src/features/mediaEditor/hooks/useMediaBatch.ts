import { useCallback, useState } from 'react';
import { MediaItem, MediaAdjustments, MediaResult, validateMediaItem } from '../utils/types';
import { processMediaBatch } from '../utils/mediaProcessing';
import { applyGLAdjustments } from '../utils/glProcessing';

interface BatchProcessingState {
  processing: boolean;
  progress: number;
  error: string | null;
}

interface UseMediaBatchOptions {
  batchSize?: number;
  onProgress?: (progress: number) => void;
  onError?: (error: string) => void;
}

export function useMediaBatch(options: UseMediaBatchOptions = {}) {
  const { batchSize = 2, onProgress, onError } = options;
  const [state, setState] = useState<BatchProcessingState>({
    processing: false,
    progress: 0,
    error: null,
  });

  // Cache for preview results with size limit
  const previewCache = new Map<string, string>();
  const MAX_CACHE_SIZE = 5; // Limit number of cached previews

  const updateProgress = useCallback((progress: number) => {
    setState(prev => ({ ...prev, progress }));
    onProgress?.(progress);
  }, [onProgress]);

  const handleError = useCallback((error: string) => {
    setState(prev => ({ ...prev, error }));
    onError?.(error);
  }, [onError]);

  // Type guard to ensure MediaItem has a valid URI
  const isValidMediaItem = (item: MediaItem): item is MediaItem & { uri: string } => {
    return typeof item.uri === 'string' && item.uri.length > 0;
  };

  const processPreview = useCallback(async (
    item: MediaItem,
    adjustments: MediaAdjustments
  ): Promise<string> => {
    if (!isValidMediaItem(item)) {
      throw new Error('Invalid media item: missing URI');
    }

    // TypeScript now knows item.uri is a string
    const cacheKey = `${item.uri}-${JSON.stringify(adjustments)}`;
    if (previewCache.has(cacheKey)) {
      return previewCache.get(cacheKey)!;
    }

    try {
      const result = await applyGLAdjustments(
        item.uri,
        adjustments,
        { width: item.width || 0, height: item.height || 0 }
      );
      // Implement LRU-style caching
      if (previewCache.size >= MAX_CACHE_SIZE) {
        const firstKey = previewCache.keys().next().value;
        previewCache.delete(firstKey);
      }
      previewCache.set(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Error generating preview:', error);
      // Since we've already validated item.uri with isValidMediaItem above,
      // TypeScript knows it's a string at this point
      return item.uri;
    }
  }, []);

  const processBatch = useCallback(async (
    items: MediaItem[],
    adjustments: Record<string, MediaAdjustments>
  ): Promise<MediaResult[]> => {
    setState({ processing: true, progress: 0, error: null });

    try {
      // Filter out invalid items and process in smaller batches
      const results: MediaResult[] = [];
      const validItems = items.filter(item => isValidMediaItem(item) && validateMediaItem(item).isValid);
      
      for (let i = 0; i < validItems.length; i += batchSize) {
        const batchItems = validItems.slice(i, i + batchSize);
        const batchAdjustments: Record<string, MediaAdjustments> = {};
        
        // Get adjustments for current batch
        batchItems.forEach(item => {
          if (isValidMediaItem(item) && adjustments[item.uri]) {
            batchAdjustments[item.uri] = adjustments[item.uri];
          }
        });

        const batchResults = await processMediaBatch(
          batchItems,
          batchAdjustments,
          undefined,
          progress => {
            const totalProgress = (i + progress * batchSize) / validItems.length;
            updateProgress(totalProgress);
          }
        );

        results.push(...batchResults);

        // Force garbage collection between batches
        if (global.gc) {
          global.gc();
        }
      }

      setState(prev => ({ ...prev, processing: false, progress: 1 }));
      return results;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      handleError(errorMessage);
      setState(prev => ({ ...prev, processing: false }));
      return [];
    }
  }, [updateProgress, handleError]);

  const clearCache = useCallback(() => {
    previewCache.clear();
  }, []);

  return {
    state,
    processBatch,
    processPreview,
    clearCache,
  };
}

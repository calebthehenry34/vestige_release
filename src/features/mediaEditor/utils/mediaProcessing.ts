import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { MediaItem, MediaResult, MediaAdjustments, CropRegion, MediaProcessingOptions, DEFAULT_PROCESSING_OPTIONS } from './types';
import { getFileInfo } from './fileUtils';

/**
 * Process a single media item with adjustments
 */
export async function processMediaItem(
  item: MediaItem,
  adjustments: MediaAdjustments,
  options: MediaProcessingOptions = DEFAULT_PROCESSING_OPTIONS
): Promise<MediaResult> {
  if (item.type === 'video') {
    return processVideo(item, adjustments, options);
  }
  return processImage(item, adjustments, options);
}

/**
 * Process multiple media items in batch
 */
export async function processMediaBatch(
  items: MediaItem[],
  adjustments: Record<string, MediaAdjustments>,
  options: MediaProcessingOptions = DEFAULT_PROCESSING_OPTIONS,
  onProgress?: (progress: number) => void
): Promise<MediaResult[]> {
  const results: MediaResult[] = [];
  let processed = 0;

  for (const item of items) {
    const itemAdjustments = adjustments[item.uri] || {};
    const result = await processMediaItem(item, itemAdjustments, options);
    results.push(result);

    processed++;
    onProgress?.(processed / items.length);
  }

  return results;
}

/**
 * Process an image with adjustments
 */
async function processImage(
  item: MediaItem,
  adjustments: MediaAdjustments,
  options: MediaProcessingOptions
): Promise<MediaResult> {
  const { uri } = item;
  const { crop } = options;

  // Apply image manipulations
  const manipulateResult = await manipulateAsync(
    uri,
    [
      ...(crop
        ? [
            {
              crop: {
                originX: crop.x,
                originY: crop.y,
                width: crop.width,
                height: crop.height,
              },
            },
          ]
        : []),
      {
        resize: {
          width: options.resize?.width || item.width,
          height: options.resize?.height || item.height,
        },
      },
    ],
    {
      compress: options.compressionLevel || 1,
      format: options.format || SaveFormat.JPEG,
    }
  );

  // Get file info for the processed image
  const fileInfo = await getFileInfo(manipulateResult.uri);

  return {
    uri: manipulateResult.uri,
    type: 'image',
    adjustments,
    crop,
    dimensions: {
      width: manipulateResult.width,
      height: manipulateResult.height,
    },
    width: manipulateResult.width,
    height: manipulateResult.height,
    size: fileInfo.size,
  };
}

/**
 * Process a video with adjustments
 */
async function processVideo(
  item: MediaItem,
  adjustments: MediaAdjustments,
  options: MediaProcessingOptions
): Promise<MediaResult> {
  // For now, just return the original video
  // Video processing will be implemented later
  const fileInfo = await getFileInfo(item.uri);

  return {
    uri: item.uri,
    type: 'video',
    adjustments,
    crop: options.crop,
    dimensions: {
      width: item.width,
      height: item.height,
    },
    width: item.width,
    height: item.height,
    size: fileInfo.size,
    duration: item.duration,
  };
}

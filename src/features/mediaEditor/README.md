# Media Editor Feature

A powerful media editing feature for React Native applications that provides GL-based image processing, batch operations, and memory management.

## Features

- GL-based image adjustments (brightness, contrast, saturation, etc.)
- Batch processing support
- Memory and cache management
- Support for both images and videos
- TypeScript support
- React hooks for easy integration

## Installation

Ensure you have the required dependencies installed:

```bash
npm install gl-react gl-react-native expo-image-manipulator @react-native-community/slider
```

## Usage

### Basic Example

```tsx
import { MediaEditor, MediaEditorProvider } from '@features/mediaEditor';

function App() {
  return (
    <MediaEditorProvider>
      <YourApp />
    </MediaEditorProvider>
  );
}

function ImageEditor({ uri }) {
  const { processItem } = useMediaEditor();
  
  const handleSave = async (result) => {
    console.log('Processed image URI:', result.uri);
  };

  return (
    <MediaEditor
      item={{ uri, type: 'image' }}
      onSave={handleSave}
      onCancel={() => {}}
    />
  );
}
```

### Batch Processing

```tsx
import { useMediaBatch } from '@features/mediaEditor';

function BatchProcessor({ images }) {
  const { processBatch, state } = useMediaBatch({
    onProgress: (progress) => console.log(`Progress: ${progress * 100}%`),
    onError: (error) => console.error('Processing error:', error),
  });

  const handleProcessBatch = async () => {
    const adjustments = images.reduce((acc, img) => ({
      ...acc,
      [img.uri]: { brightness: 0.2, contrast: 0.1 },
    }), {});

    const results = await processBatch(images, adjustments);
    console.log('Processed images:', results);
  };

  return (
    <View>
      <Button
        title="Process Images"
        onPress={handleProcessBatch}
        disabled={state.processing}
      />
      {state.processing && (
        <ProgressBar progress={state.progress} />
      )}
    </View>
  );
}
```

## Components

### MediaEditor

The main component for editing individual media items.

```tsx
interface MediaEditorProps {
  item: MediaItem;
  onSave: (result: { uri: string; adjustments: MediaAdjustments }) => void;
  onCancel: () => void;
}
```

### MediaPreview

A component for previewing media with applied adjustments.

```tsx
interface MediaPreviewProps {
  item: MediaItem;
  adjustments: MediaAdjustments;
  onLoad?: () => void;
}
```

## Hooks

### useMediaEditor

The main hook for accessing the media editor context.

```tsx
const {
  currentItem,
  adjustments,
  processing,
  progress,
  error,
  setCurrentItem,
  updateAdjustments,
  resetAdjustments,
  processItem,
  processBatch,
  cleanup,
} = useMediaEditor();
```

### useMediaBatch

Hook for batch processing media items.

```tsx
const {
  state,
  processBatch,
  processPreview,
  clearCache,
} = useMediaBatch({
  batchSize?: number;
  onProgress?: (progress: number) => void;
  onError?: (error: string) => void;
});
```

### useMediaCache

Hook for managing media caching.

```tsx
const {
  cacheItem,
  getCachedItem,
  clearCache,
} = useMediaCache();
```

### useMemoryManager

Hook for managing memory usage.

```tsx
const {
  createTempFile,
  deleteTempFile,
  cleanup,
  memoryUsage,
} = useMemoryManager();
```

## Types

### MediaItem

```tsx
interface MediaItem extends ImagePickerAsset {
  type: 'image' | 'video';
  duration?: number;
  thumbnail?: string;
}
```

### MediaAdjustments

```tsx
interface MediaAdjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
  tint: number;
  highlights: number;
  shadows: number;
  sharpness: number;
  vignette: number;
}
```

## Configuration

You can customize the media editor behavior through the `MediaEditorConfig`:

```tsx
const config: MediaEditorConfig = {
  maxImageSize: 50 * 1024 * 1024, // 50MB
  maxVideoSize: 200 * 1024 * 1024, // 200MB
  supportedImageTypes: ['image/jpeg', 'image/png', 'image/heic'],
  supportedVideoTypes: ['video/mp4', 'video/quicktime'],
  maxDuration: 300, // 5 minutes
  maxBatchSize: 10,
  cacheSize: 500 * 1024 * 1024, // 500MB
  tempStorageSize: 1024 * 1024 * 1024, // 1GB
};
```

## Best Practices

1. Always wrap your app with `MediaEditorProvider` at the root level.
2. Clean up resources when components unmount using the cleanup functions.
3. Handle errors appropriately using the error states provided.
4. Monitor memory usage when processing large batches.
5. Use the cache system to improve performance for frequently accessed items.

## Error Handling

The feature provides comprehensive error handling through the `MediaEditorError` type:

```tsx
interface MediaEditorError extends Error {
  code: MediaErrorCode;
  details?: any;
}

enum MediaErrorCode {
  INVALID_INPUT = 'INVALID_INPUT',
  PROCESSING_FAILED = 'PROCESSING_FAILED',
  FILE_SYSTEM_ERROR = 'FILE_SYSTEM_ERROR',
  GL_ERROR = 'GL_ERROR',
  MEMORY_ERROR = 'MEMORY_ERROR',
  UNKNOWN = 'UNKNOWN',
}
```

## Performance Considerations

1. Use batch processing for multiple items
2. Enable caching for frequently accessed items
3. Monitor memory usage with useMemoryManager
4. Clean up resources when they're no longer needed
5. Use appropriate compression settings for your use case

## Contributing

Feel free to submit issues and enhancement requests!

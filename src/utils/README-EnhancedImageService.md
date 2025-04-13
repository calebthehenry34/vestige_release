# Enhanced Image Loading Service

This comprehensive image loading service addresses various failures in image loading, specifically targeting the following issues:

- Path resolution problems with profile images
- Circuit breaker issues causing too many skipped URLs
- CloudFront URL handling and parameter issues
- Insufficient fallback mechanisms when primary image sources fail

## Architecture

The service is built with the following components:

```
EnhancedImageService (main coordinator)
├── AdaptiveCircuitBreaker (intelligent failure detection)
├── ImageCacheManager (disk/memory caching)
└── Specialized Handlers
    ├── ProfileImageHandler (profile/avatar images)
    ├── CloudFrontHandler (CloudFront CDN URLs)
    ├── S3Handler (direct S3 bucket access)
    └── GeneralHandler (fallback for other image types)
```

## Features

1. **Robust Path Resolution**
   - Correctly handles relative and absolute paths
   - Special handling for profile image paths that were causing errors
   - Intelligent prefix detection for different resource types

2. **Adaptive Circuit Breaking**
   - Dynamic thresholds based on failure patterns
   - Pattern-specific circuit breaking (per domain/path)
   - Partial open states with self-healing capabilities
   - Tracks success/failure rates to optimize future requests

3. **Enhanced Fallback Chain**
   - Prioritized fallback chain with smart routing
   - Domain-specific handlers for different URL types 
   - Automatic fallback to S3 when CloudFront fails
   - Multiple URL variations attempted for each resource

4. **Improved Caching Strategy**
   - Multi-level caching (memory + disk)
   - Cache validation and repair mechanisms
   - Space management with least-recently-used eviction
   - Efficient storage and retrieval of cached images

5. **Comprehensive Telemetry**
   - Detailed logging of success/failure patterns
   - Performance metrics for different image types
   - Automatic URL pattern optimization based on success rates

## Usage

The service provides a drop-in replacement for the existing image utilities with the same interface:

```typescript
import { 
  preloadImage, 
  getMediaUrl, 
  preprocessImage, 
  prefetchImages,
  // ... other exports
} from '../utils/enhancedImageUtils';

// Use just like the original imageUtils module
const imageUri = getMediaUrl(mediaItem);
const localUri = await preloadImage(imageUri);
```

### Key Functions

- `preloadImage(uri)`: Downloads and caches an image, returning a local URI
- `getMediaUrl(mediaItem)`: Gets the best URL for a media item
- `prefetchImages(uris)`: Prefetches multiple images in the background
- `prefetchProfileImages(uris)`: Prefetches profile images with high priority
- `getImageDimensions(uri)`: Gets dimensions for an image (with caching)
- `cleanImageCache()`: Cleans the image cache

## Testing

A test component is included at `src/tests/imageLoaderTest.js` which compares the original and enhanced implementations with various problematic URLs.

To run the tests in the app:

```jsx
import ImageLoadingTest from './tests/imageLoaderTest';

// Then render the component:
<ImageLoadingTest />
```

## Implementation Details

### URL Resolution and Normalization

The service implements a multi-stage URL resolution process:

1. Detect URL type (profile, CloudFront, S3, general)
2. Apply type-specific normalization and processing
3. Try optimal URL first based on historic performance
4. If failure occurs, attempt variations in decreasing priority

### Fallback Chain

When a primary URL fails, the service attempts fallbacks in this order:

1. Same URL with different parameter variations
2. Same resource on alternative domains (CloudFront ↔ S3)
3. Different URL patterns for the same resource
4. Cached versions (including expired cache in emergencies)

### Circuit Breaking Logic

The adaptive circuit breaker:

1. Tracks success/failure rates per URL pattern
2. When failures exceed thresholds, temporarily blocks that pattern
3. Uses exponential backoff with jitter for retries
4. Automatically "half-opens" circuits after cooling period
5. Self-heals based on success rate improvements

### Caching Strategy

The cache manager implements:

1. Hashed filenames based on content URIs
2. Metadata tracking for size and access frequency
3. LRU (Least Recently Used) eviction policy
4. Automatic cleanup of expired items
5. Cache validation on startup to prevent corruption

## Performance Improvements

- **Success Rate**: Higher success rate for previously failing image loads
- **Speed**: Faster loading using the most efficient URL patterns
- **Reliability**: Continues functioning even with temporary CDN failures
- **Resource Usage**: More efficient memory and disk usage through smart caching

## Migration

To migrate to the enhanced image service:

1. Import from `enhancedImageUtils.ts` instead of `imageUtils.ts`
2. Use the same function signatures as before (no code changes needed)
3. Optionally leverage new capabilities like priority-based prefetching

## Additional Configuration

The service can be configured through constants in each module:

- `EnhancedImageService.ts`: General settings like cache expiry
- `AdaptiveCircuitBreaker.ts`: Failure thresholds and reset times
- `ImageCacheManager.ts`: Cache size limits and cleanup intervals

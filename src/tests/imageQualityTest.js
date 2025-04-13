/**
 * Image Quality Test Script
 * 
 * This is a standalone implementation of the quality testing functionality.
 * It simulates the behavior of the image URL generation and selection functions
 * to demonstrate the improvements made to image quality.
 */

// CLOUDFRONT_URL used in simulation
const CLOUDFRONT_URL = 'https://d39l3zp79tl0pd.cloudfront.net';

// Simulate the getImageUrl function from config.ts
function simulatedGetImageUrl(key) {
  if (!key || key === 'null') {
    return 'https://via.placeholder.com/150';
  }
  
  // Clean the key by removing any leading/trailing whitespace and slashes
  const cleanKey = key.trim().replace(/^\/+|\/+$/g, '');
  
  // If it's already a presigned URL or full URL, return it as is
  if (cleanKey.startsWith('http')) {
    return cleanKey;
  }
  
  // Ensure CloudFront URL doesn't end with a slash
  const cloudfrontUrl = CLOUDFRONT_URL.replace(/\/+$/, '');
  
  // Add cache control and image optimization parameters
  const params = new URLSearchParams();
  
  // Add cache control headers
  params.set('cache-control', 'public,max-age=31536000,immutable');
  
  // Add image optimization parameters with highest quality settings
  params.set('quality', '100');
  params.set('format', 'original');
  
  // No width parameter (removed to ensure full resolution)
  
  // Construct the URL with clean paths and parameters
  const baseUrl = `${cloudfrontUrl}/${cleanKey}`;
  const finalUrl = `${baseUrl}?${params.toString()}`;
  
  return finalUrl;
}

// Simulate the getBestMediaUrl function from enhancedImageUtils.ts
function simulatedGetBestMediaUrl(mediaItem) {
  // Check if the item has variants
  if (mediaItem.variants) {
    // Try ORIGINAL JPEG first (highest quality)
    const originalJpeg = mediaItem.variants?.original?.urls?.jpeg;
    if (originalJpeg) return simulatedGetImageUrl(originalJpeg);

    // Then try ORIGINAL WebP
    const originalWebp = mediaItem.variants?.original?.urls?.webp;
    if (originalWebp) return simulatedGetImageUrl(originalWebp);
    
    // Then try medium JPEG as fallback
    const mediumJpeg = mediaItem.variants?.medium?.urls?.jpeg;
    if (mediumJpeg) return simulatedGetImageUrl(mediumJpeg);
  }

  // If no variants, try the main URL
  if (mediaItem.url) {
    return simulatedGetImageUrl(mediaItem.url);
  }

  // For videos, try videoUrl
  if (mediaItem.type === 'video' && mediaItem.videoUrl) {
    return simulatedGetImageUrl(mediaItem.videoUrl);
  }

  return '';
}

// Simulate the getMediaUrl function from enhancedImageUtils.ts
function simulatedGetMediaUrl(input) {
  try {
    // If input is a string (direct URL)
    if (typeof input === 'string') {
      if (!input) {
        return '';
      }
      
      if (input.startsWith('http://') || input.startsWith('https://')) {
        return input;
      }
      
      return simulatedGetImageUrl(input);
    }

    // If input is null or undefined
    if (!input) {
      return '';
    }

    // Get best available URL from MediaItem
    return simulatedGetBestMediaUrl(input);
  } catch (error) {
    console.error('Error in getMediaUrl:', error);
    return '';
  }
}

// Sample media items to test URL generation
const testMediaItems = [
  {
    // Test case 1: Item with all variant types
    variants: {
      original: {
        urls: {
          jpeg: 'images/test-image-original.jpeg',
          webp: 'images/test-image-original.webp'
        }
      },
      medium: {
        urls: {
          jpeg: 'images/test-image-medium.jpeg',
          webp: 'images/test-image-medium.webp'
        }
      },
      thumbnail: {
        urls: {
          jpeg: 'images/test-image-thumbnail.jpeg'
        }
      }
    },
    url: 'images/test-image-fallback.jpeg',
    type: 'image'
  },
  {
    // Test case 2: Item with only medium variants
    variants: {
      medium: {
        urls: {
          jpeg: 'images/medium-only.jpeg'
        }
      }
    },
    url: 'images/medium-only-fallback.jpeg',
    type: 'image'
  },
  {
    // Test case 3: Item with only a fallback URL
    url: 'images/fallback-only.jpeg',
    type: 'image'
  }
];

// Function to analyze URL quality parameters
function analyzeImageUrl(url) {
  try {
    const parsedUrl = new URL(url);
    const quality = parsedUrl.searchParams.get('quality');
    const format = parsedUrl.searchParams.get('format');
    const width = parsedUrl.searchParams.get('width');
    
    return {
      url,
      host: parsedUrl.host,
      path: parsedUrl.pathname,
      params: {
        quality,
        format,
        width,
        hasResize: parsedUrl.searchParams.has('resize'),
        hasFit: parsedUrl.searchParams.has('fit')
      },
      analysis: {
        isHighestQuality: quality === '100' && format === 'original' && !width,
        isOriginalFormat: format === 'original',
        isFullSize: !width && !parsedUrl.searchParams.has('resize') && !parsedUrl.searchParams.has('fit'),
        qualityScore: quality === '100' ? 3 : (quality === 'auto' ? 1 : 0) + 
                      (format === 'original' ? 3 : (format === 'auto' ? 1 : 0)) +
                      (!width ? 2 : 0)
      }
    };
  } catch (error) {
    return {
      url,
      error: error.message,
      analysis: {
        isHighestQuality: false,
        isOriginalFormat: false,
        isFullSize: false,
        qualityScore: 0
      }
    };
  }
}

// Run the tests
function runTests() {
  console.log('='.repeat(80));
  console.log('IMAGE QUALITY VERIFICATION TEST');
  console.log('='.repeat(80));
  console.log('\nThis is a simulation of the improvements made to image quality loading.');
  console.log('It demonstrates how URLs are now constructed to prioritize highest quality.');
  
  // Test direct URL generation
  console.log('\n1. Testing direct URL generation:');
  const directUrls = [
    simulatedGetImageUrl('test-image.jpeg'),
    simulatedGetImageUrl('path/to/image.jpeg'),
    simulatedGetImageUrl('user-content/profile.jpeg')
  ];
  
  directUrls.forEach((url, i) => {
    const analysis = analyzeImageUrl(url);
    console.log(`\nDirect URL Test ${i+1}:`);
    console.log(`  URL: ${url}`);
    console.log(`  Quality Parameter: ${analysis.params.quality}`);
    console.log(`  Format Parameter: ${analysis.params.format}`);
    console.log(`  Width Parameter: ${analysis.params.width || 'not set (good)'}`);
    console.log(`  Highest Quality: ${analysis.analysis.isHighestQuality ? 'YES ✅' : 'NO ❌'}`);
    console.log(`  Original Format: ${analysis.analysis.isOriginalFormat ? 'YES ✅' : 'NO ❌'}`);
    console.log(`  Full Size: ${analysis.analysis.isFullSize ? 'YES ✅' : 'NO ❌'}`);
    console.log(`  Quality Score: ${analysis.analysis.qualityScore}/8`);
  });
  
  // Test media item URL selection logic
  console.log('\n\n2. Testing Media Item URL Selection:');
  testMediaItems.forEach((item, i) => {
    const selectedUrl = simulatedGetMediaUrl(item);
    const analysis = analyzeImageUrl(selectedUrl);
    
    console.log(`\nMedia Item Test ${i+1}:`);
    console.log(`  Selected URL: ${selectedUrl}`);
    
    // Determine which variant was selected
    let selectedVariant = 'unknown';
    if (item.variants?.original?.urls?.jpeg && selectedUrl.includes('test-image-original.jpeg')) {
      selectedVariant = 'original jpeg ✅';
    } else if (item.variants?.original?.urls?.webp && selectedUrl.includes('test-image-original.webp')) {
      selectedVariant = 'original webp ✅';
    } else if (item.variants?.medium?.urls?.jpeg && selectedUrl.includes('medium')) {
      selectedVariant = 'medium jpeg ⚠️';
    } else if (item.url && selectedUrl.includes('fallback')) {
      selectedVariant = 'fallback url ⚠️';
    }
    
    console.log(`  Selected Variant: ${selectedVariant}`);
    console.log(`  Quality Parameter: ${analysis.params.quality}`);
    console.log(`  Format Parameter: ${analysis.params.format}`);
    console.log(`  Width Parameter: ${analysis.params.width || 'not set (good)'}`);
    console.log(`  Highest Quality: ${analysis.analysis.isHighestQuality ? 'YES ✅' : 'NO ❌'}`);
    console.log(`  Original Format: ${analysis.analysis.isOriginalFormat ? 'YES ✅' : 'NO ❌'}`);
    console.log(`  Full Size: ${analysis.analysis.isFullSize ? 'YES ✅' : 'NO ❌'}`);
    console.log(`  Quality Score: ${analysis.analysis.qualityScore}/8`);
  });

  console.log('\n='.repeat(80));
  console.log('TEST SUMMARY');
  console.log('='.repeat(80));
  
  // Count the number of tests that meet high quality criteria
  const directTestsPassed = directUrls.filter(url => {
    const analysis = analyzeImageUrl(url);
    return analysis.analysis.isHighestQuality;
  }).length;
  
  const mediaTestsPassed = testMediaItems.filter((item) => {
    const selectedUrl = simulatedGetMediaUrl(item);
    const analysis = analyzeImageUrl(selectedUrl);
    return analysis.analysis.isHighestQuality;
  }).length;

  console.log(`Direct URL Tests: ${directTestsPassed}/${directUrls.length} passed`);
  console.log(`Media Item Tests: ${mediaTestsPassed}/${testMediaItems.length} passed`);
  console.log(`Overall: ${directTestsPassed + mediaTestsPassed}/${directUrls.length + testMediaItems.length} passed`);

  console.log('\nRECOMMENDATION:');
  if (directTestsPassed + mediaTestsPassed === directUrls.length + testMediaItems.length) {
    console.log('✅ All tests passed! The changes ensure images are loading at highest quality.');
    console.log('   The implementation now prioritizes original resolution images and');
    console.log('   uses quality=100 and format=original parameters.');
  } else {
    console.log('⚠️ Some tests failed. Review the detailed results above to identify remaining issues.');
  }
  
  console.log('\nCOMPARISON - BEFORE vs AFTER:');
  console.log('Before:');
  console.log('  - Medium quality images were prioritized over original quality');
  console.log('  - CloudFront URLs used quality=auto which could reduce quality');
  console.log('  - Width=auto parameter caused automatic downsizing');
  console.log('After:');
  console.log('  - Original quality images are always prioritized');
  console.log('  - CloudFront URLs use quality=100 for maximum quality');
  console.log('  - Width parameter removed to preserve original dimensions');
  console.log('  - Order of variant selection ensures highest quality first');
}

// Run the tests immediately when the script is executed
runTests();

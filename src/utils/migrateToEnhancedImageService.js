/**
 * migrateToEnhancedImageService.js
 * 
 * A utility script to help migrate the app to use the enhanced image service.
 * This script includes examples and functions to test and verify the integration.
 * 
 * Usage:
 * 1. Import the script: import { migrateComponent } from '../utils/migrateToEnhancedImageService';
 * 2. Run the migration test: migrateComponent('ProfileScreen');
 */

import * as originalUtils from './imageUtils';
import * as enhancedUtils from './enhancedImageUtils';
import { Alert } from 'react-native';

/**
 * Test the enhanced image service with a specific URL
 * @param {string} url - The URL to test
 * @returns {Promise<{ original: string, enhanced: string }>} - Results from both implementations
 */
export const testImageUrl = async (url) => {
  console.log(`[ImageServiceMigration] Testing URL: ${url}`);
  
  try {
    // Original implementation
    console.log(`[ImageServiceMigration] Testing with original implementation...`);
    const startOriginal = Date.now();
    let originalResult = '';
    let originalError = null;
    
    try {
      originalResult = await originalUtils.preloadImage(url);
    } catch (error) {
      originalError = error;
      console.error(`[ImageServiceMigration] Original implementation error:`, error);
    }
    
    const originalTime = Date.now() - startOriginal;
    console.log(`[ImageServiceMigration] Original implementation took ${originalTime}ms`);
    
    // Enhanced implementation
    console.log(`[ImageServiceMigration] Testing with enhanced implementation...`);
    const startEnhanced = Date.now();
    let enhancedResult = '';
    let enhancedError = null;
    
    try {
      enhancedResult = await enhancedUtils.preloadImage(url);
    } catch (error) {
      enhancedError = error;
      console.error(`[ImageServiceMigration] Enhanced implementation error:`, error);
    }
    
    const enhancedTime = Date.now() - startEnhanced;
    console.log(`[ImageServiceMigration] Enhanced implementation took ${enhancedTime}ms`);
    
    // Compare results
    const success = !enhancedError && enhancedResult;
    const improvement = (originalError && !enhancedError) || 
                        (!originalResult && enhancedResult) ||
                        (enhancedTime < originalTime * 0.8);
    
    console.log(`[ImageServiceMigration] Results:`, {
      success,
      improvement,
      originalResult: originalResult || 'FAILED',
      enhancedResult: enhancedResult || 'FAILED',
      originalTime,
      enhancedTime,
      speedup: originalTime > 0 ? `${((originalTime - enhancedTime) / originalTime * 100).toFixed(1)}%` : 'N/A'
    });
    
    return {
      success,
      improvement,
      originalResult: originalResult || '',
      enhancedResult: enhancedResult || '',
      originalError,
      enhancedError,
      originalTime,
      enhancedTime
    };
  } catch (error) {
    console.error(`[ImageServiceMigration] Test error:`, error);
    return {
      success: false,
      originalResult: '',
      enhancedResult: '',
      originalError: error,
      enhancedError: error
    };
  }
};

/**
 * Test multiple problematic URLs and compare performance
 */
export const testProblematicUrls = async () => {
  const problematicUrls = [
    // Profile image that caused errors in logs
    'profiles/67d8bb0e6e749581c45ecdf5/b454a1e5-58bd-4109-8ccb-292eb870129c',
    // With leading slash (common variation)
    '/profiles/67d8bb0e6e749581c45ecdf5/b454a1e5-58bd-4109-8ccb-292eb870129c',
    // CloudFront URL 
    'https://d39l3zp79tl0pd.cloudfront.net/posts/77ae4679-287e-4554-abc3-d321c471a037/thumbnail/jpeg.jpg',
    // S3 URL
    'https://vestige.s3.us-east-2.amazonaws.com/posts/77ae4679-287e-4554-abc3-d321c471a037/thumbnail/jpeg.jpg'
  ];
  
  const results = [];
  
  for (const url of problematicUrls) {
    const result = await testImageUrl(url);
    results.push({ url, ...result });
  }
  
  const improvements = results.filter(r => r.improvement).length;
  const successes = results.filter(r => r.success).length;
  
  return {
    total: results.length,
    improvements,
    successes,
    results
  };
};

/**
 * Migration function for a specific component
 * @param {string} componentName - The name of the component to migrate
 * @returns {Promise<void>}
 */
export const migrateComponent = async (componentName) => {
  console.log(`[ImageServiceMigration] Starting migration test for ${componentName}`);
  
  try {
    // Run tests on problematic URLs
    const testResults = await testProblematicUrls();
    
    // Show a summary alert
    Alert.alert(
      'Enhanced Image Service Test',
      `Results for ${componentName}:\n\n` +
      `URLs Tested: ${testResults.total}\n` +
      `Successful: ${testResults.successes}\n` +
      `Improved: ${testResults.improvements}\n\n` +
      `The Enhanced Image Service ${testResults.improvements > 0 ? 
        'shows improvements and is ready for integration.' : 
        'was tested but no significant improvements were found.'
      }`,
      [{ text: 'OK' }]
    );
    
    return testResults;
  } catch (error) {
    console.error(`[ImageServiceMigration] Migration test error:`, error);
    
    Alert.alert(
      'Enhanced Image Service Test Failed',
      `An error occurred during the test: ${error.message}`,
      [{ text: 'OK' }]
    );
    
    return {
      total: 0,
      improvements: 0,
      successes: 0,
      error
    };
  }
};

/**
 * Instructions for migrating a component
 */
export const migrationInstructions = `
To migrate a component to use the Enhanced Image Service:

1. Import from enhancedImageUtils instead of imageUtils:

   // BEFORE
   import { preloadImage, getMediaUrl } from '../utils/imageUtils';
   
   // AFTER
   import { preloadImage, getMediaUrl } from '../utils/enhancedImageUtils';

2. You can keep using the same functions with the same signatures - no code changes needed.

3. For advanced features, you can use additional capabilities like:

   import { 
     prefetchImages, 
     prefetchProfileImages, 
     ImagePriority 
   } from '../utils/enhancedImageUtils';
   
   // Prioritize important images
   prefetchProfileImages([user1.avatar, user2.avatar]);
   
   // Queue background images with lower priority
   prefetchImages(backgroundImageUrls, ImagePriority.LOW);

4. Verify the migration with the test utility:

   import { migrateComponent } from '../utils/migrateToEnhancedImageService';
   
   // In your component initialization or onMount:
   migrateComponent('YourComponentName');
`;

/**
 * Export default object for easy importing
 */
export default {
  testImageUrl,
  testProblematicUrls,
  migrateComponent,
  migrationInstructions
};

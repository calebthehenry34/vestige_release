/**
 * imageLoaderTest.js
 * 
 * A test script to verify the functionality of the enhanced image loading service
 * and compare it with the original implementation.
 * 
 * Usage:
 * node imageLoaderTest.js
 */

import React from 'react';
import { AppRegistry, View, Text, Image, ScrollView, StyleSheet } from 'react-native';
import * as originalUtils from '../utils/imageUtils';
import * as enhancedUtils from '../utils/enhancedImageUtils';
import { ImageType, ImagePriority } from '../utils/EnhancedImageService';

// Test URLs including the problematic ones from the error logs
const TEST_URLS = [
  // Profile images - the ones causing problems in the error logs
  'profiles/67d8bb0e6e749581c45ecdf5/b454a1e5-58bd-4109-8ccb-292eb870129c',
  '/profiles/67d8bb0e6e749581c45ecdf5/b454a1e5-58bd-4109-8ccb-292eb870129c',
  
  // Different URL formats
  'https://d39l3zp79tl0pd.cloudfront.net/posts/77ae4679-287e-4554-abc3-d321c471a037/thumbnail/jpeg.jpg',
  'https://vestige.s3.us-east-2.amazonaws.com/posts/77ae4679-287e-4554-abc3-d321c471a037/thumbnail/jpeg.jpg',
  
  // Test with query parameters
  'https://d39l3zp79tl0pd.cloudfront.net/posts/77ae4679-287e-4554-abc3-d321c471a037/thumbnail/jpeg.jpg?quality=auto&format=auto',
  
  // Some known good URLs for comparison
  'https://picsum.photos/200/300',
  'https://picsum.photos/200',
];

// Test MediaItem objects
const TEST_MEDIA_ITEMS = [
  {
    type: 'image',
    url: 'https://d39l3zp79tl0pd.cloudfront.net/posts/77ae4679-287e-4554-abc3-d321c471a037/image.jpg',
    variants: {
      medium: {
        urls: {
          jpeg: 'posts/77ae4679-287e-4554-abc3-d321c471a037/medium/jpeg.jpg'
        }
      },
      original: {
        urls: {
          jpeg: 'posts/77ae4679-287e-4554-abc3-d321c471a037/original/jpeg.jpg',
          webp: 'posts/77ae4679-287e-4554-abc3-d321c471a037/original/webp.webp'
        }
      }
    }
  },
  {
    type: 'video',
    videoUrl: 'posts/77ae4679-287e-4554-abc3-d321c471a037/video.mp4'
  }
];

/**
 * Component to test and compare image loading with both implementations
 */
const ImageLoadingTest = () => {
  const [results, setResults] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function runTests() {
      const testResults = [];
      
      // Test preloadImage function
      console.log('Testing preloadImage...');
      for (const url of TEST_URLS) {
        try {
          console.log(`Testing URL: ${url}`);
          
          // Original implementation
          const startOriginal = Date.now();
          let originalResult;
          let originalError = null;
          try {
            originalResult = await originalUtils.preloadImage(url);
          } catch (error) {
            originalError = error;
          }
          const originalTime = Date.now() - startOriginal;
          
          // Enhanced implementation
          const startEnhanced = Date.now();
          let enhancedResult;
          let enhancedError = null;
          try {
            enhancedResult = await enhancedUtils.preloadImage(url);
          } catch (error) {
            enhancedError = error;
          }
          const enhancedTime = Date.now() - startEnhanced;
          
          testResults.push({
            url,
            originalResult: originalResult || 'FAILED',
            originalError: originalError ? String(originalError) : null,
            originalTime,
            enhancedResult: enhancedResult || 'FAILED',
            enhancedError: enhancedError ? String(enhancedError) : null,
            enhancedTime,
            improvement: originalError && !enhancedError
          });
        } catch (error) {
          console.error('Test error:', error);
        }
      }
      
      // Test getMediaUrl function
      console.log('Testing getMediaUrl...');
      for (const mediaItem of TEST_MEDIA_ITEMS) {
        try {
          const originalUrl = originalUtils.getMediaUrl(mediaItem);
          const enhancedUrl = enhancedUtils.getMediaUrl(mediaItem);
          
          testResults.push({
            mediaItem: JSON.stringify(mediaItem).substring(0, 50) + '...',
            originalUrl,
            enhancedUrl,
            improvement: enhancedUrl && (!originalUrl || enhancedUrl !== originalUrl)
          });
        } catch (error) {
          console.error('MediaItem test error:', error);
        }
      }
      
      setResults(testResults);
      setLoading(false);
    }
    
    runTests();
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Running Image Loading Tests...</Text>
        <Text>Please wait while the tests are executing...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Image Loading Test Results</Text>
      
      <Text style={styles.sectionTitle}>URL Tests</Text>
      {results.filter(r => r.url).map((result, index) => (
        <View key={index} style={styles.resultItem}>
          <Text style={styles.url}>{result.url}</Text>
          
          <View style={styles.resultRow}>
            <Text style={styles.label}>Original:</Text>
            <Text style={styles.value}>
              {result.originalResult === 'FAILED' ? 'FAILED' : 'SUCCESS'}
              {result.originalTime ? ` (${result.originalTime}ms)` : ''}
            </Text>
          </View>
          
          {result.originalError && (
            <Text style={styles.error}>{result.originalError}</Text>
          )}
          
          <View style={styles.resultRow}>
            <Text style={styles.label}>Enhanced:</Text>
            <Text style={[
              styles.value,
              result.improvement ? styles.improvement : null
            ]}>
              {result.enhancedResult === 'FAILED' ? 'FAILED' : 'SUCCESS'}
              {result.enhancedTime ? ` (${result.enhancedTime}ms)` : ''}
              {result.improvement ? ' [IMPROVED]' : ''}
            </Text>
          </View>
          
          {result.enhancedError && (
            <Text style={styles.error}>{result.enhancedError}</Text>
          )}
          
          {result.enhancedResult !== 'FAILED' && (
            <View style={styles.imageContainer}>
              <Image 
                source={{ uri: result.enhancedResult }} 
                style={styles.image}
                resizeMode="contain"
              />
            </View>
          )}
        </View>
      ))}
      
      <Text style={styles.sectionTitle}>MediaItem Tests</Text>
      {results.filter(r => r.mediaItem).map((result, index) => (
        <View key={index} style={styles.resultItem}>
          <Text style={styles.url}>{result.mediaItem}</Text>
          
          <View style={styles.resultRow}>
            <Text style={styles.label}>Original URL:</Text>
            <Text style={styles.value}>{result.originalUrl || 'NONE'}</Text>
          </View>
          
          <View style={styles.resultRow}>
            <Text style={styles.label}>Enhanced URL:</Text>
            <Text style={[
              styles.value,
              result.improvement ? styles.improvement : null
            ]}>
              {result.enhancedUrl || 'NONE'}
              {result.improvement ? ' [IMPROVED]' : ''}
            </Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  resultItem: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  url: {
    fontSize: 14,
    fontFamily: 'monospace',
    color: '#0366d6',
    marginBottom: 8,
  },
  resultRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    width: 100,
  },
  value: {
    fontSize: 14,
    flex: 1,
  },
  error: {
    fontSize: 12,
    color: '#e74c3c',
    marginLeft: 100,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  improvement: {
    color: '#27ae60',
    fontWeight: 'bold',
  },
  imageContainer: {
    marginTop: 8,
    height: 150,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 4,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});

// Register as standalone component
AppRegistry.registerComponent('ImageLoadingTest', () => ImageLoadingTest);

export default ImageLoadingTest;

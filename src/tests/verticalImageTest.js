/**
 * Vertical Image Position Test
 * 
 * This script tests the vertical image positioning logic in enhancedImageUtils.ts.
 * It applies different vertical positions to images and shows the results.
 */

const fs = require('fs');
const path = require('path');
const { Image } = require('react-native');
const { manipulateAsync, SaveFormat } = require('expo-image-manipulator');
const FileSystem = require('expo-file-system');

// Import the utility functions we want to test
const { customPreprocessImageWithPosition, normalizeVerticalImage } = require('../utils/enhancedImageUtils');

// Test URL or path to a vertical image
const testImagePath = process.argv[2] || 'https://source.unsplash.com/random/1080x1920?portrait';

// Output directory for processed images
const outputDir = path.join(__dirname, 'temp');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

/**
 * Download an image from URL to local file
 */
async function downloadImage(url) {
  const fileName = path.join(outputDir, `original-${Date.now()}.jpg`);
  await FileSystem.downloadAsync(url, fileName);
  return fileName;
}

/**
 * Mock getImageDimensions from EnhancedImageService
 */
async function getImageDimensions(uri) {
  return new Promise((resolve, reject) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      (error) => reject(error)
    );
  });
}

/**
 * Test the image positioning with different vertical positions
 */
async function testPositioning() {
  try {
    // Download or use local image
    console.log(`Using test image: ${testImagePath}`);
    let localImageUri = testImagePath;
    
    if (testImagePath.startsWith('http')) {
      console.log('Downloading image...');
      localImageUri = await downloadImage(testImagePath);
      console.log(`Downloaded to: ${localImageUri}`);
    }
    
    // Get dimensions
    const dimensions = await getImageDimensions(localImageUri);
    console.log('Original dimensions:', dimensions);
    
    const isVertical = dimensions.height > dimensions.width;
    console.log(`Image is ${isVertical ? 'vertical' : 'horizontal'}`);
    
    if (!isVertical) {
      console.log('WARNING: Testing with a horizontal image. Results may not be relevant for vertical image positioning.');
    }
    
    // Standard aspect ratios to test with
    const aspectRatios = {
      'portrait_9x16': 9/16,  // 9:16 (standard portrait)
      'portrait_4x5': 4/5,    // 4:5 (Instagram-like portrait)
    };
    
    // Test with different vertical positions
    const positions = [
      { name: 'top', value: -1.0 },
      { name: 'upper_quarter', value: -0.5 },
      { name: 'center', value: 0 },
      { name: 'lower_quarter', value: 0.5 },
      { name: 'bottom', value: 1.0 }
    ];
    
    // Create a test report
    const testReport = {
      originalImage: localImageUri,
      dimensions,
      tests: []
    };
    
    // Run detailed tests with visual output
    for (const [ratioName, aspectRatio] of Object.entries(aspectRatios)) {
      for (const position of positions) {
        console.log(`Processing with ${ratioName}, position: ${position.name} (${position.value})`);
        
        // Use our custom preprocessing function directly
        const outputPath = path.join(outputDir, `${ratioName}_${position.name}.jpg`);
        
        const result = await customPreprocessImageWithPosition(
          localImageUri,
          aspectRatio,
          position.value
        );
        
        // Save the resulting image
        await FileSystem.copyAsync({
          from: result,
          to: outputPath
        });
        
        // Add to report
        testReport.tests.push({
          ratioName,
          positionName: position.name,
          positionValue: position.value,
          outputPath,
        });
        
        console.log(`Saved to: ${outputPath}`);
      }
    }
    
    // Write test report as JSON
    const reportPath = path.join(outputDir, 'vertical-test-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(testReport, null, 2));
    console.log(`Test report saved to: ${reportPath}`);
    
    console.log('\nTest completed successfully!');
    console.log('Check the output directory for processed images:', outputDir);
    
    // Draw a visual representation of the test positions
    console.log('\nVisual position representation:');
    console.log('┌─────────────┐');
    console.log('│      -1     │  (Top)');
    console.log('│             │');
    console.log('│    -0.5     │');
    console.log('│             │');
    console.log('│      0      │  (Center)');
    console.log('│             │');
    console.log('│     0.5     │');
    console.log('│             │');
    console.log('│      1      │  (Bottom)');
    console.log('└─────────────┘');
    
  } catch (error) {
    console.error('Error during test:', error);
  }
}

// Run the test
testPositioning();

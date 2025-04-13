/**
 * Diagnostic Vertical Image Positioning Test
 * 
 * A comprehensive test to diagnose and fix the vertical image positioning issue.
 * This script will help us understand why vertical images are showing the wrong part.
 */

const fs = require('fs');
const path = require('path');
const { manipulateAsync, SaveFormat } = require('expo-image-manipulator');
const FileSystem = require('expo-file-system');

// Import the utility functions
const { normalizeVerticalImage } = require('../utils/enhancedImageUtils');

// Specify a test image path (default or from command line)
const testImagePath = process.argv[2] || 'https://source.unsplash.com/random/1080x1920?portrait';

// Output directory for diagnostic images
const outputDir = path.join(__dirname, 'diagnostics');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

/**
 * Test with different vertical positions
 */
async function runDiagnosticTests() {
  console.log('====================================');
  console.log('VERTICAL IMAGE POSITIONING DIAGNOSIS');
  console.log('====================================');
  console.log('Test image:', testImagePath);
  
  // First, download or use a local image
  let localImagePath = testImagePath;
  if (testImagePath.startsWith('http')) {
    console.log('Downloading test image...');
    localImagePath = `${outputDir}/original-test-image.jpg`;
    
    // Download using Expo FileSystem
    await FileSystem.downloadAsync(testImagePath, localImagePath);
    console.log('Downloaded test image to:', localImagePath);
  }
  
  // Now let's create examples with different positions
  const positions = [
    { name: 'top', value: -1.0 },
    { name: 'center', value: 0 },
    { name: 'bottom', value: 1.0 }
  ];
  
  // Generate diagnostic test cases
  console.log('\nGenerating test cases with different positions:');
  for (const position of positions) {
    const outputPath = `${outputDir}/position-${position.name}.jpg`;
    console.log(`\nProcessing ${position.name} position (${position.value})...`);
    
    try {
      // Process the image with our normalized handler
      console.log('Calling normalizeVerticalImage with position:', position.value);
      const processedImageUri = await normalizeVerticalImage(
        localImagePath, 
        position.value
      );
      
      // Save the result for analysis
      console.log('Processing complete, copying result to:', outputPath);
      await FileSystem.copyAsync({
        from: processedImageUri,
        to: outputPath
      });
      
      console.log(`✓ ${position.name.toUpperCase()} position saved successfully.`);
    } catch (error) {
      console.error(`✗ Error processing ${position.name} position:`, error);
    }
  }
  
  // Create a diagnostic HTML file to compare all results
  const htmlOutput = `${outputDir}/vertical-image-diagnostic.html`;
  const htmlContent = `
  <!DOCTYPE html>
  <html>
  <head>
    <title>Vertical Image Positioning Diagnosis</title>
    <style>
      body { font-family: Arial, sans-serif; max-width: 1200px; margin: 0 auto; padding: 20px; }
      .comparison { display: flex; gap: 20px; flex-wrap: wrap; margin-top: 30px; }
      .image-container { flex: 1; min-width: 300px; }
      .image-container img { width: 100%; border: 1px solid #ccc; }
      h1, h2, h3 { color: #333; }
      .position-info { margin-top: 5px; padding: 5px; background: #f0f0f0; }
    </style>
  </head>
  <body>
    <h1>Vertical Image Positioning Diagnosis</h1>
    <p>This page shows the results of vertical image positioning with different crop positions.</p>
    
    <div class="comparison">
      <div class="image-container">
        <h3>Original Image</h3>
        <img src="./original-test-image.jpg" alt="Original Image">
        <div class="position-info">Original Image</div>
      </div>
      
      <div class="image-container">
        <h3>Top Position (-1.0)</h3>
        <img src="./position-top.jpg" alt="Top Position">
        <div class="position-info">cropPosition = -1.0</div>
      </div>
      
      <div class="image-container">
        <h3>Center Position (0)</h3>
        <img src="./position-center.jpg" alt="Center Position">
        <div class="position-info">cropPosition = 0</div>
      </div>
      
      <div class="image-container">
        <h3>Bottom Position (1.0)</h3>
        <img src="./position-bottom.jpg" alt="Bottom Position">
        <div class="position-info">cropPosition = 1.0</div>
      </div>
    </div>
    
    <h2>Diagnosis Instructions</h2>
    <ol>
      <li>Look at all four images above</li>
      <li>Verify that the top position shows the top portion of the image</li>
      <li>Verify that the center position shows the middle portion</li>
      <li>Verify that the bottom position shows the bottom portion</li>
    </ol>
    <p>If the images don't show the expected portions, there's a problem with the crop positioning algorithm.</p>
  </body>
  </html>
  `;
  
  fs.writeFileSync(htmlOutput, htmlContent);
  console.log(`\nDiagnostic HTML file created at: ${htmlOutput}`);
  console.log('\nOpen this HTML file in a browser to visually compare the results.');
  console.log('\nDiagnostic test complete!');
}

// Run the diagnostic tests
runDiagnosticTests().catch(error => {
  console.error('Diagnostic test failed:', error);
});

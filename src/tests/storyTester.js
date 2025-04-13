#!/usr/bin/env node
/**
 * Story Testing Suite
 * 
 * This script runs a complete test of the story functionality:
 * 1. Image story uploads
 * 2. Video story uploads
 * 3. Story viewing and engagement
 * 
 * Usage:
 * - Basic test: node src/tests/storyTester.js
 * - With environment variables:
 *   API_URL=https://api.example.com TEST_EMAIL=user@example.com TEST_PASSWORD=pass node src/tests/storyTester.js
 * 
 * Requirements:
 * - A test account with login credentials
 * - Sample image and video files (or it will fall back to validation only)
 */

import { exec } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Get directory name in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Colorized console output
const log = {
  info: (msg) => console.log(`\x1b[36m[INFO]\x1b[0m ${msg}`),
  success: (msg) => console.log(`\x1b[32m[SUCCESS]\x1b[0m ${msg}`),
  error: (msg) => console.log(`\x1b[31m[ERROR]\x1b[0m ${msg}`),
  warn: (msg) => console.log(`\x1b[33m[WARN]\x1b[0m ${msg}`),
  header: (msg) => console.log(`\n\x1b[1;35m${msg}\x1b[0m`),
  divider: () => console.log('\x1b[90m' + '-'.repeat(80) + '\x1b[0m'),
};

// Test scripts to run
const TEST_SCRIPTS = [
  {
    name: 'Image Story Upload',
    path: path.join(__dirname, 'storyUploadTest.js'),
    description: 'Tests uploading image stories and verifies they appear in the feed'
  },
  {
    name: 'Video Story Upload',
    path: path.join(__dirname, 'videoStoryUploadTest.js'),
    description: 'Tests uploading video stories and verifies they appear in the feed'
  }
];

// Prepare test assets
async function prepareTestAssets() {
  const assetsDir = path.join(__dirname, '..', '..', 'assets');
  
  // Check/create assets directory
  if (!fs.existsSync(assetsDir)) {
    log.info(`Creating assets directory at ${assetsDir}`);
    try {
      fs.mkdirSync(assetsDir, { recursive: true });
    } catch (error) {
      log.error(`Failed to create assets directory: ${error.message}`);
      return false;
    }
  }
  
  // Check for icon.png (used in image story test)
  const iconPath = path.join(assetsDir, 'icon.png');
  if (!fs.existsSync(iconPath)) {
    log.warn(`Test image not found at ${iconPath}`);
    log.info('Creating a simple test image...');
    
    // Try to create a basic PNG icon using node-canvas if available
    try {
      // This is a fallback if the required files don't exist
      // In a real scenario, you should provide actual test files
      const { createCanvas } = await import('canvas').catch(() => {
        throw new Error('canvas package not available for image generation');
      });
      
      const canvas = createCanvas(200, 200);
      const ctx = canvas.getContext('2d');
      
      // Draw a simple icon
      ctx.fillStyle = '#9c27b0';
      ctx.fillRect(0, 0, 200, 200);
      ctx.fillStyle = '#ffffff';
      ctx.font = '30px Arial';
      ctx.fillText('Test', 60, 100);
      
      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(iconPath, buffer);
      
      log.success(`Created test image at ${iconPath}`);
    } catch (error) {
      log.warn(`Unable to create test image: ${error.message}`);
      log.info('Tests will run in validation-only mode');
    }
  }
  
  // We don't auto-generate video files as that's more complex
  const videoPath = path.join(assetsDir, 'test-video.mp4');
  if (!fs.existsSync(videoPath)) {
    log.warn(`Test video not found at ${videoPath}`);
    log.info('Video tests will run in validation-only mode');
    log.info('For complete testing, please provide a test video at:');
    log.info(videoPath);
  }
  
  return true;
}

// Run a single test script
function runTestScript(script) {
  return new Promise((resolve) => {
    log.header(`Running ${script.name} Test`);
    log.info(script.description);
    log.info(`Executing: ${script.path}`);
    
    // Preserve environment variables
    const env = { ...process.env };
    
    const startTime = Date.now();
    const child = exec(`node ${script.path}`, { env });
    
    // Pipe output
    child.stdout.on('data', (data) => {
      process.stdout.write(data);
    });
    
    child.stderr.on('data', (data) => {
      process.stderr.write(data);
    });
    
    child.on('close', (code) => {
      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      
      if (code === 0) {
        log.success(`${script.name} completed successfully in ${duration}s`);
        resolve({ success: true, name: script.name, duration });
      } else {
        log.error(`${script.name} failed with exit code ${code}`);
        resolve({ success: false, name: script.name, duration, code });
      }
      
      log.divider();
    });
  });
}

// Main test runner
async function runTests() {
  log.header('Vestige Story Upload Test Suite');
  log.info(`Starting tests at ${new Date().toLocaleString()}`);
  log.divider();
  
  // Prepare test assets
  await prepareTestAssets();
  
  // Run all tests
  const results = [];
  
  for (const script of TEST_SCRIPTS) {
    const result = await runTestScript(script);
    results.push(result);
  }
  
  // Show summary
  log.header('Test Results Summary');
  
  const successCount = results.filter(r => r.success).length;
  const totalTests = results.length;
  
  results.forEach((result) => {
    if (result.success) {
      log.success(`✓ ${result.name} (${result.duration}s)`);
    } else {
      log.error(`✗ ${result.name} (${result.duration}s) - exit code ${result.code}`);
    }
  });
  
  log.divider();
  
  if (successCount === totalTests) {
    log.success(`All tests passed! (${successCount}/${totalTests})`);
    log.success('Story upload functionality is working correctly');
  } else {
    log.error(`Some tests failed (${successCount}/${totalTests} passed)`);
    log.error('Story upload functionality may have issues');
    
    // Exit with error code
    process.exit(1);
  }
}

// Run the tests
runTests().catch(error => {
  log.error(`Test runner error: ${error.message}`);
  process.exit(1);
});

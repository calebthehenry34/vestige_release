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
 * - Basic test: node src/systemTests/stories/storyTester.js
 * - With environment variables:
 *   API_URL=https://api.example.com TEST_EMAIL=user@example.com TEST_PASSWORD=pass node src/systemTests/stories/storyTester.js
 * 
 * Requirements:
 * - A test account with login credentials (defaults to admin account)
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

// Ensure test assets directory exists
function ensureAssetsDirectory() {
  const assetsDir = path.join(__dirname, '..', '..', '..', 'assets');
  
  // Check/create assets directory
  if (!fs.existsSync(assetsDir)) {
    log.info(`Creating assets directory at ${assetsDir}`);
    try {
      fs.mkdirSync(assetsDir, { recursive: true });
      log.success(`Created assets directory at ${assetsDir}`);
    } catch (error) {
      log.error(`Failed to create assets directory: ${error.message}`);
      return false;
    }
  }
  
  return true;
}

// Check if backend is running
async function checkBackendStatus() {
  const API_URL = process.env.API_URL || 'http://localhost:3000/api';
  
  log.info(`Checking if backend API is accessible at ${API_URL}...`);
  
  return new Promise((resolve) => {
    const child = exec(`curl -s ${API_URL}/health || echo "Connection failed"`, { timeout: 5000 });
    
    child.stdout.on('data', (data) => {
      if (data.includes('Connection failed') || data.includes('Failed') || data.includes('Error')) {
        log.warn(`Backend API at ${API_URL} may not be running or accessible`);
        log.warn('Tests may fail if the backend is not running');
        resolve(false);
      } else {
        log.success(`Backend API is running at ${API_URL}`);
        resolve(true);
      }
    });
    
    child.on('error', () => {
      log.warn(`Could not connect to backend API at ${API_URL}`);
      log.warn('Tests may fail if the backend is not running');
      resolve(false);
    });
    
    // Handle timeout
    setTimeout(() => {
      log.warn(`Connection timeout when checking backend at ${API_URL}`);
      log.warn('Tests may fail if the backend is not running');
      resolve(false);
    }, 5000);
  });
}

// Log test environment details
function logEnvironmentDetails() {
  // Configuration
  const API_URL = process.env.API_URL || 'http://localhost:3000/api';
  const TEST_EMAIL = process.env.TEST_EMAIL || 'admin@vestige.com';
  const TEST_PASSWORD = process.env.TEST_PASSWORD ? '*****' : 'test123 (default)';
  
  log.header('Test Environment');
  log.info(`API URL: ${API_URL}`);
  log.info(`Test Email: ${TEST_EMAIL}`);
  log.info(`Test Password: ${TEST_PASSWORD}`);
  log.info(`Node.js Version: ${process.version}`);
  log.info(`Platform: ${process.platform}`);
  log.divider();
}

// Run a single test script with error handling
function runTestScript(script) {
  return new Promise((resolve) => {
    log.header(`Running ${script.name} Test`);
    log.info(script.description);
    log.info(`Executing: ${script.path}`);
    
    // Preserve environment variables
    const env = { ...process.env };
    
    // If TEST_EMAIL is not explicitly set, use admin credentials from createAdmin.js
    if (!env.TEST_EMAIL) {
      env.TEST_EMAIL = 'admin@vestige.com';
      env.TEST_PASSWORD = 'test123';
    }
    
    // Ensure test has reasonable timeouts
    if (!env.TIMEOUT) env.TIMEOUT = '60000'; // 60s default timeout
    
    const startTime = Date.now();
    const child = exec(`node ${script.path}`, { 
      env,
      // Increase the maxBuffer to handle larger outputs
      maxBuffer: 1024 * 1024 * 5 // 5MB
    });
    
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
        log.error(`${script.name} failed with exit code ${code} after ${duration}s`);
        resolve({ success: false, name: script.name, duration, code });
      }
      
      log.divider();
    });
    
    // Handle script execution errors
    child.on('error', (error) => {
      log.error(`Error executing ${script.path}: ${error.message}`);
      resolve({ 
        success: false, 
        name: script.name, 
        duration: ((Date.now() - startTime) / 1000).toFixed(2),
        error: error.message
      });
      log.divider();
    });
  });
}

// Main test runner
async function runTests() {
  log.header('Vestige Story Upload Test Suite');
  log.info(`Starting tests at ${new Date().toLocaleString()}`);
  log.divider();
  
  // Log environment details
  logEnvironmentDetails();
  
  // Check if backend is running
  const backendStatus = await checkBackendStatus();
  if (!backendStatus) {
    log.warn('Proceeding with tests despite potential backend issues');
    log.divider();
  }
  
  // Prepare test environment
  if (!ensureAssetsDirectory()) {
    log.error('Failed to prepare test environment. Exiting.');
    process.exit(1);
  }
  
  // Run all tests
  const results = [];
  
  for (const script of TEST_SCRIPTS) {
    try {
      const result = await runTestScript(script);
      results.push(result);
    } catch (error) {
      log.error(`Error running test ${script.name}: ${error.message}`);
      results.push({ 
        success: false, 
        name: script.name, 
        error: error.message 
      });
    }
  }
  
  // Show summary
  log.header('Test Results Summary');
  
  const successCount = results.filter(r => r.success).length;
  const totalTests = results.length;
  
  results.forEach((result) => {
    if (result.success) {
      log.success(`✓ ${result.name} (${result.duration}s)`);
    } else {
      if (result.error) {
        log.error(`✗ ${result.name}: ${result.error}`);
      } else {
        log.error(`✗ ${result.name} (${result.duration}s) - exit code ${result.code}`);
      }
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

// Run the tests with comprehensive error handling
try {
  runTests().catch(error => {
    log.error(`Test runner error: ${error.message}`);
    if (error.stack) {
      log.error(`Stack trace: ${error.stack}`);
    }
    process.exit(1);
  });
} catch (error) {
  log.error(`Unexpected error: ${error.message}`);
  if (error.stack) {
    log.error(`Stack trace: ${error.stack}`);
  }
  process.exit(1);
}

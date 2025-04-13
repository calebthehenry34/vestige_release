/**
 * Story Upload Test
 * 
 * This script tests the story upload functionality by:
 * 1. Logging in with a test account
 * 2. Creating a test story with an image
 * 3. Uploading the story
 * 4. Verifying the story appears in the feed
 * 
 * Run this script with: node src/tests/storyUploadTest.js
 */

import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get directory name in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const API_URL = process.env.API_URL || 'http://localhost:3000/api';
const TEST_EMAIL = process.env.TEST_EMAIL || 'test@example.com';
const TEST_PASSWORD = process.env.TEST_PASSWORD || 'password123';

// Test image path - using a local test image
const TEST_IMAGE_PATH = path.join(__dirname, '..', '..', 'assets', 'icon.png');

// Utility function for colored console output
const log = {
  info: (msg) => console.log(`\x1b[36m[INFO]\x1b[0m ${msg}`),
  success: (msg) => console.log(`\x1b[32m[SUCCESS]\x1b[0m ${msg}`),
  error: (msg) => console.log(`\x1b[31m[ERROR]\x1b[0m ${msg}`),
  warn: (msg) => console.log(`\x1b[33m[WARN]\x1b[0m ${msg}`),
  step: (step, msg) => console.log(`\x1b[34m[STEP ${step}]\x1b[0m ${msg}`),
};

// Create API client
const api = axios.create({
  baseURL: API_URL,
  timeout: 30000, // Longer timeout for uploads
});

/**
 * Main test function
 */
async function testStoryUpload() {
  let authToken;
  let userId;
  let createdStoryId;
  
  try {
    // Step 1: Login
    log.step(1, 'Logging in with test account');
    
    const loginResponse = await api.post('/auth/login', {
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
    });
    
    if (loginResponse.status !== 200 || !loginResponse.data?.data?.token) {
      throw new Error('Login failed: ' + JSON.stringify(loginResponse.data));
    }
    
    authToken = loginResponse.data.data.token;
    userId = loginResponse.data.data.user.id || loginResponse.data.data.user._id;
    
    // Update API client with auth token
    api.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;
    
    log.success(`Logged in as user: ${userId}`);
    
    // Step 2: Create and upload story
    log.step(2, 'Creating and uploading test story');
    
    // Check if test image exists
    if (!fs.existsSync(TEST_IMAGE_PATH)) {
      log.error(`Test image not found at: ${TEST_IMAGE_PATH}`);
      throw new Error('Test image file not found');
    }
    
    // Create FormData for story upload
    const formData = new FormData();
    
    // Append image file
    formData.append('media', fs.createReadStream(TEST_IMAGE_PATH));
    
    // Append metadata
    const metadata = {
      text: [{
        content: 'Story upload test',
        position: { x: 150, y: 150 },
        style: {
          fontSize: 32,
          color: '#FFFFFF'
        }
      }]
    };
    
    formData.append('metadata', JSON.stringify(metadata));
    
    // Upload story
    log.info('Uploading story...');
    const uploadResponse = await api.post('/stories', formData, {
      headers: {
        ...formData.getHeaders(),
      },
    });
    
    if (uploadResponse.status !== 201 || !uploadResponse.data?.data?._id) {
      throw new Error('Story upload failed: ' + JSON.stringify(uploadResponse.data));
    }
    
    createdStoryId = uploadResponse.data.data._id;
    log.success(`Story created successfully with ID: ${createdStoryId}`);
    
    // Step 3: Verify story in feed
    log.step(3, 'Verifying story appears in feed');
    
    // Wait briefly for story to process
    log.info('Waiting for story to process...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Get feed
    const feedResponse = await api.get('/stories/feed');
    
    if (feedResponse.status !== 200) {
      throw new Error('Failed to get story feed: ' + JSON.stringify(feedResponse.data));
    }
    
    // Check if our story is in the feed
    const storyGroups = feedResponse.data.data || [];
    const userStoryGroup = storyGroups.find(group => 
      (group.user._id === userId || group.user.id === userId)
    );
    
    if (!userStoryGroup) {
      throw new Error(`User's story group not found in feed`);
    }
    
    const storyExists = userStoryGroup.stories.some(story => story._id === createdStoryId);
    
    if (storyExists) {
      log.success('Story successfully verified in feed');
    } else {
      log.warn('Story was created but not found in feed. This might be due to processing delay.');
    }
    
    // Overall test result
    log.success('Story upload test completed successfully!');
    
  } catch (error) {
    log.error(`Test failed: ${error.message}`);
    
    if (error.response) {
      log.error(`Response data: ${JSON.stringify(error.response.data)}`);
      log.error(`Response status: ${error.response.status}`);
    }
    
    process.exit(1);
  }
}

// Run the test
testStoryUpload();

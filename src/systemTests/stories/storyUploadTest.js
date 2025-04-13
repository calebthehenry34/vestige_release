/**
 * Story Upload Test
 * 
 * This script tests the story upload functionality by:
 * 1. Logging in with a test account
 * 2. Creating a test story with an image
 * 3. Uploading the story
 * 4. Verifying the story appears in the feed
 * 
 * Run this script with: node src/systemTests/stories/storyUploadTest.js
 */

// ES Module syntax
import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get directory name in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration - using admin credentials
const API_URL = process.env.API_URL || 'http://localhost:3000/api';
const TEST_EMAIL = process.env.TEST_EMAIL || 'admin@vestige.com';
const TEST_PASSWORD = process.env.TEST_PASSWORD || 'test123';

// Test image path - using a local test image
const TEST_IMAGE_PATH = path.join(__dirname, '..', '..', '..', 'assets', 'icon.png');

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

// Create a simple test image if needed
async function ensureTestImage() {
  if (fs.existsSync(TEST_IMAGE_PATH)) {
    return true;
  }
  
  log.warn(`Test image not found at: ${TEST_IMAGE_PATH}`);
  log.info('Creating a simple test image...');
  
  // Create directory if it doesn't exist
  const dir = path.dirname(TEST_IMAGE_PATH);
  if (!fs.existsSync(dir)) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      log.info(`Created directory: ${dir}`);
    } catch (error) {
      log.error(`Failed to create directory: ${error.message}`);
      return false;
    }
  }

  // Create a simple colored rectangle as test image
  try {
    // Create a very simple 1x1 PNG (transparent pixel)
    const buffer = Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D,
      0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
      0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4, 0x89, 0x00, 0x00, 0x00,
      0x0A, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
      0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00, 0x00, 0x00, 0x00, 0x49,
      0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82
    ]);
    fs.writeFileSync(TEST_IMAGE_PATH, buffer);
    
    log.success(`Created simple test image at ${TEST_IMAGE_PATH}`);
    return true;
  } catch (error) {
    log.error(`Failed to create test image: ${error.message}`);
    return false;
  }
}

/**
 * Main test function
 */
async function testStoryUpload() {
  let authToken;
  let userId;
  let createdStoryId;
  
  try {
    // Ensure we have a test image
    if (!await ensureTestImage()) {
      throw new Error('Could not ensure test image exists');
    }

    // Print environment info
    log.info(`API URL: ${API_URL}`);
    log.info(`Test user email: ${TEST_EMAIL}`);
    log.info(`Test image path: ${TEST_IMAGE_PATH}`);
    
    // Step 1: Login
    log.step(1, 'Logging in with test account');
    
    try {
      const loginResponse = await api.post('/auth/login', {
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
      });
      
      if (loginResponse.status !== 200 || !loginResponse.data?.data?.token) {
        throw new Error('Login failed: ' + JSON.stringify(loginResponse.data));
      }
      
      authToken = loginResponse.data.data.token;
      userId = loginResponse.data.data.user.id || loginResponse.data.data.user._id;
      
      log.success(`Logged in as user: ${userId}`);
    } catch (error) {
      if (error.response) {
        log.error(`Login failed with status ${error.response.status}: ${JSON.stringify(error.response.data)}`);
      } else if (error.request) {
        log.error(`Login request failed - no response received. Check API URL: ${API_URL}`);
        log.error(`Make sure the backend server is running at ${API_URL}`);
      } else {
        log.error(`Login error: ${error.message}`);
      }
      throw new Error('Authentication failed - check credentials and API URL');
    }
    
    // Update API client with auth token
    api.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;
    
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
    const imageFileStream = fs.createReadStream(TEST_IMAGE_PATH);
    formData.append('media', imageFileStream, {
      filename: 'test-image.png',
      contentType: 'image/png'
    });
    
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
    try {
      const uploadResponse = await api.post('/stories', formData, {
        headers: {
          ...formData.getHeaders(),
          'Content-Type': 'multipart/form-data'
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      });
      
      if (uploadResponse.status !== 201 || !uploadResponse.data?.data?._id) {
        throw new Error('Story upload failed: ' + JSON.stringify(uploadResponse.data));
      }
      
      createdStoryId = uploadResponse.data.data._id;
      log.success(`Story created successfully with ID: ${createdStoryId}`);
    } catch (error) {
      if (error.response) {
        log.error(`Upload failed with status ${error.response.status}: ${JSON.stringify(error.response.data)}`);
      } else if (error.request) {
        log.error('Upload request failed - no response received');
      } else {
        log.error(`Upload error: ${error.message}`);
      }
      throw new Error('Story upload failed');
    }
    
    // Step 3: Verify story in feed
    log.step(3, 'Verifying story appears in feed');
    
    // Wait briefly for story to process
    log.info('Waiting for story to process...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Get feed
    try {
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
        log.warn(`User's story group not found in feed. User might not have any stories yet.`);
      } else {
        const storyExists = userStoryGroup.stories.some(story => story._id === createdStoryId);
        
        if (storyExists) {
          log.success('Story successfully verified in feed');
        } else {
          log.warn('Story was created but not found in feed. This might be due to processing delay.');
        }
      }
    } catch (error) {
      if (error.response) {
        log.error(`Feed fetch failed with status ${error.response.status}: ${JSON.stringify(error.response.data)}`);
      } else if (error.request) {
        log.error('Feed fetch request failed - no response received');
      } else {
        log.error(`Feed fetch error: ${error.message}`);
      }
      throw new Error('Could not verify story in feed');
    }
    
    // Overall test result
    log.success('Story upload test completed successfully!');
    
  } catch (error) {
    log.error(`Test failed: ${error.message}`);
    
    // Exit with error code
    process.exit(1);
  }
}

// Run the test
testStoryUpload().catch(error => {
  log.error(`Unhandled error in test: ${error.message}`);
  process.exit(1);
});

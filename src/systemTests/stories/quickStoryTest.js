/**
 * Quick Story Upload Test
 * 
 * This is a simplified test script that focuses on just the core API interactions
 * for story creation, without any extra features like text or stickers.
 * 
 * Run with: node src/systemTests/stories/quickStoryTest.js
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
const TEST_EMAIL = process.env.TEST_EMAIL || 'admin@vestige.com';
const TEST_PASSWORD = process.env.TEST_PASSWORD || 'test123';
const TEST_IMAGE_PATH = path.join(__dirname, '..', '..', '..', 'assets', 'icon.png');

// Set up API client
const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});

// Colored logging
const log = {
  info: (msg) => console.log(`\x1b[36m[INFO]\x1b[0m ${msg}`),
  success: (msg) => console.log(`\x1b[32m[SUCCESS]\x1b[0m ${msg}`),
  error: (msg) => console.log(`\x1b[31m[ERROR]\x1b[0m ${msg}`),
  debug: (msg, obj) => console.log(`\x1b[35m[DEBUG]\x1b[0m ${msg}`, obj || ''),
};

async function runQuickTest() {
  let token, userId, storyId;
  
  try {
    // STEP 1: Login
    log.info('Logging in...');
    const loginRes = await api.post('/auth/login', {
      email: TEST_EMAIL,
      password: TEST_PASSWORD
    });
    
    token = loginRes.data.data.token;
    userId = loginRes.data.data.user.id || loginRes.data.data.user._id;
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    log.success(`Logged in as ${userId}`);
    
    // STEP 2: Create simple story
    log.info('Creating story...');
    const formData = new FormData();
    
    // Add test image
    const fileStream = fs.createReadStream(TEST_IMAGE_PATH);
    formData.append('media', fileStream, {
      filename: 'test-story.png',
      contentType: 'image/png'
    });
    
    // Very minimal metadata
    const metadata = {};
    formData.append('metadata', JSON.stringify(metadata));
    
    // Upload
    const uploadRes = await api.post('/stories', formData, {
      headers: {
        ...formData.getHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    });
    
    storyId = uploadRes.data.data._id;
    log.success(`Story created with ID: ${storyId}`);
    
    // STEP 3: Wait and verify
    log.info('Waiting for processing...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Check feed
    log.info('Checking feed for the story...');
    const feedRes = await api.get('/stories/feed');
    const storyGroups = feedRes.data.data;
    
    // Find our user's story group
    const userGroup = storyGroups.find(g => g.user._id === userId || g.user.id === userId);
    
    if (!userGroup) {
      log.error('User not found in story groups!');
      process.exit(1);
    }
    
    // Check if our story is in the group
    const storyFound = userGroup.stories.some(s => s._id === storyId);
    
    if (storyFound) {
      log.success('SUCCESS! Story was found in the feed.');
    } else {
      log.error('Story was NOT found in the feed!');
      log.debug('Stories in user group:', userGroup.stories.map(s => s._id));
      process.exit(1);
    }
    
    // STEP 4: Check user stories endpoint
    log.info('Checking user stories endpoint...');
    const userStoriesRes = await api.get(`/stories/user/${userId}`);
    const userStories = userStoriesRes.data.data.stories;
    
    const storyInUserStories = userStories.some(s => s._id === storyId);
    
    if (storyInUserStories) {
      log.success('SUCCESS! Story was found in user stories.');
    } else {
      log.error('Story was NOT found in user stories!');
      log.debug('User stories:', userStories.map(s => s._id));
      process.exit(1);
    }
    
    log.success('ALL TESTS PASSED! Story upload is working correctly at the API level.');
    
  } catch (error) {
    log.error('Test failed:');
    if (error.response) {
      log.debug('Server response:', {
        status: error.response.status,
        data: error.response.data
      });
    } else {
      log.debug('Error:', error.message);
    }
    process.exit(1);
  }
}

runQuickTest();

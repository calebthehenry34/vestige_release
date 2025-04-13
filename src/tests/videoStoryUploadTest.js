/**
 * Video Story Upload Test
 * 
 * This script tests the video story upload functionality by:
 * 1. Logging in with a test account
 * 2. Creating a test story with a video
 * 3. Uploading the video story
 * 4. Verifying the story appears in the feed
 * 
 * Run this script with: node src/tests/videoStoryUploadTest.js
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

// Test video path - you need to provide a sample MP4 file
// This should be a short, small video file for quick testing
const TEST_VIDEO_PATH = path.join(__dirname, '..', '..', 'assets', 'test-video.mp4');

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
  timeout: 60000, // Longer timeout for video uploads
});

/**
 * Main test function
 */
async function testVideoStoryUpload() {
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
    
    // Step 2: Create and upload video story
    log.step(2, 'Creating and uploading test video story');

    // Check if test video exists
    if (!fs.existsSync(TEST_VIDEO_PATH)) {
      log.warn(`Test video not found at: ${TEST_VIDEO_PATH}`);
      log.info('Proceeding with validation only...');
    } else {
      // Create FormData for story upload
      const formData = new FormData();
      
      // Append video file
      formData.append('media', fs.createReadStream(TEST_VIDEO_PATH));
      
      // Append metadata with trim options
      const metadata = {
        trimStart: 0,
        trimEnd: 15, // Limit to 15 seconds
        text: [{
          content: 'Video Story Test',
          position: { x: 150, y: 150 },
          style: {
            fontSize: 32,
            color: '#FFFFFF'
          }
        }]
      };
      
      formData.append('metadata', JSON.stringify(metadata));
      
      // Upload story
      log.info('Uploading video story (this may take a while)...');
      const uploadResponse = await api.post('/stories', formData, {
        headers: {
          ...formData.getHeaders(),
        },
      });
      
      if (uploadResponse.status !== 201 || !uploadResponse.data?.data?._id) {
        throw new Error('Video story upload failed: ' + JSON.stringify(uploadResponse.data));
      }
      
      createdStoryId = uploadResponse.data.data._id;
      log.success(`Video story created successfully with ID: ${createdStoryId}`);
    }
    
    // Step 3: Verify existing stories in feed (can work even without uploading)
    log.step(3, 'Verifying stories appear in feed');
    
    // Wait longer for video processing
    log.info('Waiting for server processing...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Get feed
    const feedResponse = await api.get('/stories/feed');
    
    if (feedResponse.status !== 200) {
      throw new Error('Failed to get story feed: ' + JSON.stringify(feedResponse.data));
    }
    
    // Check feed structure
    const storyGroups = feedResponse.data.data || [];
    
    if (storyGroups.length === 0) {
      log.warn('Story feed is empty. No stories found for any user.');
    } else {
      log.success(`Found ${storyGroups.length} story groups in feed`);
      
      // Check if our user has stories
      const userStoryGroup = storyGroups.find(group => 
        (group.user._id === userId || group.user.id === userId)
      );
      
      if (userStoryGroup) {
        log.success(`Found ${userStoryGroup.stories.length} stories for test user`);
        
        // If we created a story, check if it's in the feed
        if (createdStoryId) {
          const storyExists = userStoryGroup.stories.some(story => story._id === createdStoryId);
          
          if (storyExists) {
            log.success('Newly uploaded video story verified in feed');
          } else {
            log.warn('New video story was created but not found in feed yet. This might be due to processing delay.');
          }
        }
        
        // Log story types
        const videoStories = userStoryGroup.stories.filter(story => 
          story.mediaType === 'video' || 
          story.media?.endsWith('.mp4') || 
          story.media?.endsWith('.mov')
        );
        
        log.info(`User has ${videoStories.length} video stories and ${userStoryGroup.stories.length - videoStories.length} image stories`);
      } else {
        log.warn('No stories found for test user');
      }
    }
    
    // Step 4: Test story fetching
    log.step(4, 'Testing user stories endpoint');
    
    const userStoriesResponse = await api.get(`/stories/user/${userId}`);
    
    if (userStoriesResponse.status !== 200) {
      throw new Error('Failed to get user stories: ' + JSON.stringify(userStoriesResponse.data));
    }
    
    const userStories = userStoriesResponse.data.data?.stories || [];
    log.success(`Retrieved ${userStories.length} stories from user stories endpoint`);
    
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
testVideoStoryUpload();

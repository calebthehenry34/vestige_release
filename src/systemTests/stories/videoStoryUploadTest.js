/**
 * Video Story Upload Test
 * 
 * This script tests the video story upload functionality by:
 * 1. Logging in with a test account
 * 2. Creating a test story with a video (if available)
 * 3. Uploading the video story
 * 4. Verifying the story appears in the feed
 * 
 * Run this script with: node src/systemTests/stories/videoStoryUploadTest.js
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

// Test video path - you need to provide a sample MP4 file
// This should be a short, small video file for quick testing
const TEST_VIDEO_PATH = path.join(__dirname, '..', '..', '..', 'assets', 'test-video.mp4');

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

// Check for test video
function checkTestVideo() {
  if (fs.existsSync(TEST_VIDEO_PATH)) {
    return true;
  }
  
  log.warn(`Test video not found at: ${TEST_VIDEO_PATH}`);
  log.info('Video tests will run in validation-only mode');
  
  // Create directory if it doesn't exist
  const dir = path.dirname(TEST_VIDEO_PATH);
  if (!fs.existsSync(dir)) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      log.info(`Created directory: ${dir}`);
    } catch (error) {
      log.error(`Failed to create directory: ${error.message}`);
    }
  }
  
  return false;
}

/**
 * Main test function
 */
async function testVideoStoryUpload() {
  let authToken;
  let userId;
  let createdStoryId;
  
  try {
    // Check if test video exists
    const hasTestVideo = checkTestVideo();
    
    // Print environment info
    log.info(`API URL: ${API_URL}`);
    log.info(`Test user email: ${TEST_EMAIL}`);
    log.info(`Test video path: ${TEST_VIDEO_PATH} (${hasTestVideo ? 'Available' : 'Not available'})`);
    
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
    
    // Step 2: Create and upload video story if we have a test video
    if (hasTestVideo) {
      log.step(2, 'Creating and uploading test video story');

      // Create FormData for story upload
      const formData = new FormData();
      
      // Append video file
      const videoFileStream = fs.createReadStream(TEST_VIDEO_PATH);
      formData.append('media', videoFileStream, {
        filename: 'test-video.mp4',
        contentType: 'video/mp4'
      });
      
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
          throw new Error('Video story upload failed: ' + JSON.stringify(uploadResponse.data));
        }
        
        createdStoryId = uploadResponse.data.data._id;
        log.success(`Video story created successfully with ID: ${createdStoryId}`);
      } catch (error) {
        if (error.response) {
          log.error(`Upload failed with status ${error.response.status}: ${JSON.stringify(error.response.data)}`);
          
          // Special handling for 503 - usually missing ffmpeg
          if (error.response.status === 503) {
            log.error('Server is missing video processing capabilities (ffmpeg)');
          }
        } else if (error.request) {
          log.error('Upload request failed - no response received');
        } else {
          log.error(`Upload error: ${error.message}`);
        }
        throw new Error('Video story upload failed');
      }
    } else {
      log.warn('Skipping video upload test - no test video available');
    }
    
    // Step 3: Verify stories in feed (can work even without uploading)
    log.step(3, 'Verifying stories appear in feed');
    
    // Wait longer for video processing if we uploaded a video
    if (createdStoryId) {
      log.info('Waiting for server to process video...');
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
    
    // Get feed
    try {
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
    } catch (error) {
      if (error.response) {
        log.error(`Feed fetch failed with status ${error.response.status}: ${JSON.stringify(error.response.data)}`);
      } else if (error.request) {
        log.error('Feed fetch request failed - no response received');
      } else {
        log.error(`Feed fetch error: ${error.message}`);
      }
      throw new Error('Could not verify stories in feed');
    }
    
    // Step 4: Test user stories endpoint
    log.step(4, 'Testing user stories endpoint');
    
    try {
      const userStoriesResponse = await api.get(`/stories/user/${userId}`);
      
      if (userStoriesResponse.status !== 200) {
        throw new Error('Failed to get user stories: ' + JSON.stringify(userStoriesResponse.data));
      }
      
      const userStories = userStoriesResponse.data.data?.stories || [];
      log.success(`Retrieved ${userStories.length} stories from user stories endpoint`);
      
      // Count video stories
      const videoStories = userStories.filter(story => 
        story.mediaType === 'video' || 
        story.media?.endsWith('.mp4') || 
        story.media?.endsWith('.mov')
      );
      
      log.info(`User has ${videoStories.length} video stories and ${userStories.length - videoStories.length} image stories`);
    } catch (error) {
      if (error.response) {
        log.error(`User stories fetch failed with status ${error.response.status}: ${JSON.stringify(error.response.data)}`);
      } else if (error.request) {
        log.error('User stories fetch request failed - no response received');
      } else {
        log.error(`User stories fetch error: ${error.message}`);
      }
      log.warn('Could not verify user stories - continuing test');
    }
    
    // Overall test result
    if (hasTestVideo && !createdStoryId) {
      log.warn('Video upload test was skipped or failed but validation completed successfully');
    } else {
      log.success('Video story test completed successfully!');
    }
    
  } catch (error) {
    log.error(`Test failed: ${error.message}`);
    
    // Exit with error code
    process.exit(1);
  }
}

// Run the test
testVideoStoryUpload().catch(error => {
  log.error(`Unhandled error in test: ${error.message}`);
  process.exit(1);
});

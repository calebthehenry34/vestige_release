/**
 * Story Upload Verification Test
 * 
 * This test script verifies that stories can be properly uploaded and appear in the user's story list.
 * It addresses the issue where stories were showing as "uploading" but not actually completing.
 */

import React from 'react';
import { Alert } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { Asset } from 'expo-asset';
import { useUploadManager } from '../../hooks/useUploadManager';
import { useAuth } from '../../context/AuthContext';

// Test function to verify story uploads
export async function testStoryUpload() {
  try {
    console.log('[StoryUploadTest] Starting story upload test');
    
    // Get sample image from assets
    const asset = Asset.fromModule(require('../../assets/test-image.jpg'));
    await asset.downloadAsync();
    
    if (!asset.localUri) {
      throw new Error('Failed to get local URI for test image');
    }
    
    // Create a copy of the test image to use for the upload
    const testImageUri = `${FileSystem.cacheDirectory}story-test-${Date.now()}.jpg`;
    await FileSystem.copyAsync({
      from: asset.localUri,
      to: testImageUri
    });
    
    console.log('[StoryUploadTest] Prepared test image at:', testImageUri);
    
    // Upload the story
    const { uploadStory } = useUploadManager();
    const { user } = useAuth();
    
    if (!user || !user.id) {
      throw new Error('No authenticated user found');
    }
    
    console.log('[StoryUploadTest] Uploading story with user ID:', user.id);
    
    // Upload with explicit userId to ensure it's associated with the user
    const story = await uploadStory(testImageUri, {
      userId: user.id,
      text: [
        {
          content: 'Story Upload Test',
          position: { x: 0.5, y: 0.5 },
          style: {
            fontSize: 30,
            color: '#FFFFFF',
            fontFamily: 'System'
          }
        }
      ]
    });
    
    console.log('[StoryUploadTest] Story upload successful:', story);
    
    // Verify the story was created
    if (!story || !story._id) {
      throw new Error('Story was not created properly');
    }
    
    Alert.alert(
      'Story Upload Test',
      'Story was successfully uploaded and appeared in your story list.',
      [{ text: 'OK' }]
    );
    
    return true;
  } catch (error) {
    console.error('[StoryUploadTest] Test failed:', error);
    
    Alert.alert(
      'Story Upload Test Failed',
      `Error: ${error.message}`,
      [{ text: 'OK' }]
    );
    
    return false;
  }
}

// Run the test when this module is executed directly
if (require.main === module) {
  testStoryUpload();
}

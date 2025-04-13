import { useCallback } from 'react';
import { useUpload } from '../context/UploadContext';
import { useAuth } from '../context/AuthContext';
import postService from '../services/postService';
import { Post } from '../types/post';
import { Story } from '../types/story';
import storyService from '../services/storyService';
import { preprocessImageWithAspectRatio } from '../utils/imageUtils';
import { normalizeVerticalImage } from '../utils/enhancedImageUtils';
import * as FileSystem from 'expo-file-system';
import { Image } from 'react-native';


export const useUploadManager = () => {
  const { user } = useAuth();
  const { startUpload, updateProgress, completeUpload } = useUpload();

  const uploadPost = useCallback(async (data: FormData | any): Promise<Post> => {
    try {
      startUpload();
      console.log('[useUploadManager] Starting post upload');

      // Validate FormData structure
      if (!(data instanceof FormData)) {
        throw new Error('Data must be FormData');
      }

      // Get FormData formParts and validate
      const formParts = [...(data as any)._parts];

      // Find and validate media file
      const mediaFilePart = formParts.find(([fieldName, value]) =>
        fieldName === 'media' &&
        typeof value === 'object' &&
        value !== null &&
        'uri' in value
      );

      if (!mediaFilePart || !mediaFilePart[1]?.uri) {
        throw new Error('Missing or invalid media file');
      }

      // Find and parse initial content to get aspect ratio
      const initialContentPart = formParts.find(([fieldName]) => fieldName === 'content');
      if (!initialContentPart) {
        throw new Error('Missing content in FormData');
      }

      if (!initialContentPart[1]) {
        throw new Error('Missing content data in FormData');
      }

      let originalContent;
      try {
        originalContent = JSON.parse(initialContentPart[1] as string);
      } catch (e) {
        throw new Error('Invalid content format in FormData');
      }

      // Get aspect ratio from original content
      if (!originalContent.mediaItems || !Array.isArray(originalContent.mediaItems) || !originalContent.mediaItems[0]) {
        throw new Error('Invalid content structure: missing mediaItems array');
      }

      const originalMediaItem = originalContent.mediaItems[0] as { aspectRatio?: string };
      if (!originalMediaItem || typeof originalMediaItem !== 'object') {
        throw new Error('Invalid media item structure');
      }

      const aspectRatio = originalMediaItem.aspectRatio;
      if (!aspectRatio || typeof aspectRatio !== 'string') {
        console.error('[useUploadManager] Invalid aspect ratio:', { mediaItem: originalMediaItem });
        throw new Error('Missing or invalid aspect ratio in image content');
      }

      // Convert aspect ratio string to number (e.g., "4:5" -> 0.8)
      if (!aspectRatio.includes(':')) {
        console.error('[useUploadManager] Invalid aspect ratio format:', aspectRatio);
        throw new Error('Invalid aspect ratio format: must be in format width:height');
      }

      const parts = aspectRatio.split(':');
      if (parts.length !== 2) {
        console.error('[useUploadManager] Invalid aspect ratio parts:', parts);
        throw new Error('Invalid aspect ratio format: must have exactly two parts');
      }

      const [aspectWidth, aspectHeight] = parts.map(Number);
      if (!aspectWidth || !aspectHeight) {
        console.error('[useUploadManager] Invalid aspect ratio numbers:', { aspectWidth, aspectHeight });
        throw new Error('Invalid aspect ratio format: parts must be valid numbers');
      }

      const aspectRatioNumber = aspectWidth / aspectHeight;

      // Process image before upload
      const originalFile = mediaFilePart[1] as { uri: string; name?: string };
      if (!originalFile.uri) {
        throw new Error('Missing file URI');
      }

      // Generate a default filename if none provided
      const fileName = originalFile.name || `image-${Date.now()}.jpg`;

      // First, process the image with the provided aspect ratio
      // Remove the progress callback based on the TS error
      let processedUri = await preprocessImageWithAspectRatio(
        originalFile.uri!,
        aspectRatioNumber,
        2048 // Max dimension
        // (progress: number) => { updateProgress(progress * 25); } // Removed callback
      );
      updateProgress(25); // Manually update progress after this step

      // Get image dimensions after initial processing
      let dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
        Image.getSize(
          processedUri,
          (width: number, height: number) => resolve({ width, height }),
          (error: Error) => reject(new Error('Failed to get image dimensions'))
        );
      });

      // Check if aspect ratio needs normalization (not in supported list)
      let normalizedAspectRatio = aspectRatio;

      if (!['16:9', '9:16', '4:5', '7:12'].includes(aspectRatio)) {
        console.log('[useUploadManager] Detected non-standard aspect ratio:', aspectRatio);
        console.log('[useUploadManager] Normalizing image to standard aspect ratio...');

        try {
          // Use our new normalization function to fix the aspect ratio
          // Remove the progress callback based on the TS error
          processedUri = await normalizeVerticalImage(
            processedUri,
            0 // Default translateY
            // (progress: number) => { updateProgress(25 + (progress * 25)); } // Removed callback
          );
          updateProgress(50); // Manually update progress after this step


          // Get updated dimensions after normalization
          dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
            Image.getSize(
              processedUri,
              (width: number, height: number) => resolve({ width, height }),
              (error: Error) => reject(new Error('Failed to get normalized image dimensions'))
            );
          });

          // Calculate new aspect ratio from dimensions
          const isVertical = dimensions.height > dimensions.width;
          const calculatedRatio = dimensions.width / dimensions.height;

          // Map to the closest standard aspect ratio string
          if (isVertical) {
            if (Math.abs(calculatedRatio - (9/16)) < Math.abs(calculatedRatio - (4/5))) {
              normalizedAspectRatio = '9:16';
            } else if (Math.abs(calculatedRatio - (4/5)) < Math.abs(calculatedRatio - (7/12))) {
              normalizedAspectRatio = '4:5';
            } else {
              normalizedAspectRatio = '7:12';
            }
          } else {
            normalizedAspectRatio = '16:9';
          }

          // Verify the normalized aspect ratio is supported
          if (!['16:9', '9:16', '4:5', '7:12'].includes(normalizedAspectRatio)) {
            console.warn('[useUploadManager] Failed to properly normalize to a supported ratio:', normalizedAspectRatio);
            // Fallback to a safe default if somehow we got an unsupported ratio
            normalizedAspectRatio = isVertical ? '9:16' : '16:9';
          }

          console.log('[useUploadManager] Successfully normalized image to:', normalizedAspectRatio);
        } catch (error) {
          console.error('[useUploadManager] Failed to normalize image:', error);
          // Continue with original processing, will be caught by validation later if still problematic
        }
      }

      // Create new FormData with processed image
      const processedData = new FormData();

      // Add media file first
      // @ts-ignore - React Native specific FormData implementation
      processedData.append('media', {
        uri: processedUri,
        type: 'image/jpeg',
        name: fileName
      } as any);

      // Create content structure matching express-validator requirements
      const contentObj = {
        type: 'media',
        mediaType: 'image',
        mediaItems: [{
          type: 'image',
          width: dimensions.width,
          height: dimensions.height,
          aspectRatio: normalizedAspectRatio // Use the normalized aspect ratio
        }]
      };

      // Convert content to JSON string for FormData
      const contentStr = JSON.stringify(contentObj);

      // Log the content object for debugging
      console.log('[useUploadManager] Created content:', {
        raw: contentObj,
        stringified: contentStr
      });

      // Add fields to FormData in correct order
      processedData.append('content', contentStr);
      processedData.append('mediaType', 'image');
      if (originalContent.caption) {
        processedData.append('caption', originalContent.caption);
      }

      // Log final request structure
      console.log('[useUploadManager] Request structure:', {
        mediaType: 'image',
        content: contentObj,
        caption: originalContent.caption || undefined
      });

      // Log final FormData for validation
      console.log('[useUploadManager] Final FormData:', {
        content: contentObj,
        mediaType: 'image',
        caption: originalContent.caption || undefined,
        mediaFile: {
          uri: processedUri,
          type: 'image/jpeg',
          name: fileName
        }
      });

      // Additional validation logging
      const firstMediaItem = contentObj.mediaItems[0];
      console.log('[useUploadManager] Content validation:', {
        hasType: contentObj.type === 'media',
        hasMediaType: contentObj.mediaType === 'image',
        hasMediaItems: Array.isArray(contentObj.mediaItems),
        firstMediaItem,
        mediaItemValidation: firstMediaItem ? {
          hasType: firstMediaItem.type === 'image',
          hasWidth: typeof firstMediaItem.width === 'number',
          hasHeight: typeof firstMediaItem.height === 'number',
          hasAspectRatio: typeof firstMediaItem.aspectRatio === 'string'
        } : null
      });


      // Add other fields except content and media
      formParts.forEach(([fieldName, value]) => {
        if (fieldName !== 'content' && fieldName !== 'media' && fieldName !== 'mediaType') {
          processedData.append(fieldName, value as string);
        }
      });

      // Log FormData contents for debugging
      const processedParts = [...(processedData as any)._parts] as [string, any][];
      console.log('[useUploadManager] FormData parts:', processedParts.map(([key, value]) => ({
        key,
        type: typeof value,
        value: typeof value === 'string' ? value : '[File or Object]'
      })));

      // Validate required fields for simplified endpoint
      const mediaFile = processedParts.find(([fieldName, value]) =>
        fieldName === 'media' &&
        typeof value === 'object' &&
        value !== null &&
        'uri' in value &&
        'type' in value &&
        'name' in value
      );

      const contentPart = processedParts.find(([fieldName]) => fieldName === 'content');

      if (!mediaFile) {
        console.error('[useUploadManager] Media file validation failed:', {
          foundParts: processedParts.map(([fieldName]) => fieldName)
        });
        throw new Error('Missing or invalid media file in FormData');
      }

      if (!contentPart) {
        console.error('[useUploadManager] Content validation failed:', {
          foundParts: processedParts.map(([fieldName]) => fieldName)
        });
        throw new Error('Missing content in FormData');
      }

      // Basic content structure validation
      try {
        const parsedContent = JSON.parse(contentPart[1] as string);
        if (!parsedContent.type || !parsedContent.mediaType) {
          throw new Error('Invalid content structure: missing type or mediaType');
        }
      } catch (e) {
        console.error('[useUploadManager] Content parsing failed:', e);
        throw new Error('Invalid content format in FormData');
      }

      // Log validated FormData contents for debugging
      console.log('[useUploadManager] Validated FormData:', {
        entries: processedParts.map(([fieldName, value]) => ({
          fieldName,
          type: typeof value,
          isFile: typeof value === 'object' && value !== null,
          value: typeof value === 'object' && value !== null ? {
            uri: (value as any).uri,
            type: (value as any).type,
            name: (value as any).name,
            fieldName: (value as any).fieldName
          } : value
        }))
      });

      const post = await postService.createPost(processedData, (progress: number) => { // Add type annotation
        // Scale progress to 50-100% for upload
        const percentage = 50 + (progress * 50);
        console.log('[useUploadManager] Post upload progress:', percentage);
        updateProgress(percentage);
      });

      if (!post || !post._id) {
        throw new Error('Invalid response from server');
      }

      console.log('[useUploadManager] Post upload completed successfully');
      completeUpload(true);
      return post;
    } catch (error) {
      console.error('[useUploadManager] Post upload failed:', error);
      completeUpload(false);
      throw error;
    }
  }, [startUpload, updateProgress, completeUpload]);

  const uploadStory = useCallback(async (mediaUri: string, options?: {
    trimStart?: number;
    trimEnd?: number;
    text?: Array<{
      content: string;
      position: { x: number; y: number };
      style?: {
        fontSize?: number;
        color?: string;
        fontFamily?: string;
      };
      scale?: number; // Include scale from AdvancedTextEditor
    }>;
    stickers?: Array<{
      type: 'gif' | 'emoji';
      uri?: string;
      code?: string;
      position: { x: number; y: number };
      scale?: number;
    }>;
    taggedUsers?: string[]; // Add taggedUsers property
    userId?: string;
  }): Promise<Story> => {
    try {
      console.log('[useUploadManager] Starting story upload with options:', {
        mediaUri: mediaUri.split('/').pop(),
        hasOptions: !!options,
        trimStart: options?.trimStart,
        trimEnd: options?.trimEnd,
        hasText: options?.text?.length,
        hasStickers: options?.stickers?.length,
        hasTaggedUsers: options?.taggedUsers?.length // Log tagged users count
      });

      // Start upload state
      startUpload();
      console.log('[useUploadManager] Upload state initialized');

      // Wait a moment to ensure state is updated
      await new Promise(resolve => setTimeout(resolve, 50));

      // Validate media URI
      if (!mediaUri) {
        throw new Error('Media URI is required');
      }

      const isVideo = mediaUri.toLowerCase().endsWith('.mp4') || mediaUri.toLowerCase().endsWith('.mov');
      const isMovFile = mediaUri.toLowerCase().endsWith('.mov');

      // Log upload attempt
      console.log('[useUploadManager] Uploading story:', {
        mediaUri: mediaUri.split('/').pop(),
        isVideo,
        isMovFile,
        options,
        uploadState: { isUploading: true, progress: 0 }
      });

      // Explicitly force userId and include taggedUsers in the metadata
      const enhancedOptions = {
        ...options,
        userId: options?.userId || user?.id, // Ensure userId is always set
        taggedUsers: options?.taggedUsers || [] // Include taggedUsers, default to empty array
      };

      console.log('[useUploadManager] Enhanced story options with userId and taggedUsers:', {
        originalUserId: options?.userId,
        enhancedUserId: enhancedOptions.userId,
        taggedUsers: enhancedOptions.taggedUsers
      });

      console.log('[useUploadManager] >>> Calling storyService.createStory...'); // Log BEFORE the call

      const story = await storyService.createStory(mediaUri, enhancedOptions, (progress: number) => { // Add type annotation
        const percentage = Math.round(progress * 100);
        console.log('[useUploadManager] Story upload progress:', { // Restore concise progress log
          percentage
        });
        updateProgress(percentage);
      });

      console.log('[useUploadManager] <<< storyService.createStory returned/resolved.'); // Log AFTER the call

      console.log('[useUploadManager] Story upload completed successfully');
      completeUpload(true);
      return story;
    } catch (error) {
      console.error('[useUploadManager] <<< storyService.createStory threw error:', error); // Log error from the call
      console.error('[useUploadManager] Story upload failed:', error);
      completeUpload(false);
      throw error;
    }
  }, [startUpload, updateProgress, completeUpload, user]);

  const uploadMicroblogPreview = useCallback(async (formData: FormData & { content?: string }): Promise<Post> => {
    try {
      startUpload();
      console.log('[useUploadManager] Starting microblog preview upload');

      const post = await postService.createPost(formData, (progress: number) => { // Add type annotation
        const percentage = Math.round(progress * 100);
        console.log('[useUploadManager] Microblog preview upload progress:', percentage);
        updateProgress(percentage);
      });

      console.log('[useUploadManager] Microblog preview upload completed successfully');
      completeUpload(true);
      return post;
    } catch (error) {
      console.error('[useUploadManager] Microblog preview upload failed:', error);
      completeUpload(false);
      throw error;
    }
  }, [startUpload, updateProgress, completeUpload]);

  const uploadVideoPost = useCallback(async (postData: {
    mediaType: 'video';
    content: {
      type: 'video';
      videoUrl: string;
      title: string;
      thumbnailUri: string;
    };
    attachments?: Array<{ type: 'photo' | 'link', uri: string }>;
    hashtags?: string[];
    mentions?: string[];
  }): Promise<Post> => {
    try {
      startUpload();
      console.log('[useUploadManager] Starting video post upload');

      // Create FormData for the upload
      const formData = new FormData();

      // Create content object with proper structure
      const contentObj = {
        mediaType: 'video',
        ...postData.content,
        type: 'video' // Ensure type is set last to avoid duplicate properties
      };

      // Add content as JSON string
      formData.append('content', JSON.stringify(contentObj));
      formData.append('mediaType', postData.mediaType);

      // Add arrays as JSON strings
      if (postData.hashtags) formData.append('hashtags', JSON.stringify(postData.hashtags));
      if (postData.mentions) formData.append('mentions', JSON.stringify(postData.mentions));

      const post = await postService.createPost(formData, (progress: number) => { // Add type annotation
        const percentage = Math.round(progress * 100);
        console.log('[useUploadManager] Video post upload progress:', percentage);
        updateProgress(percentage);
      });

      console.log('[useUploadManager] Video post upload completed successfully');
      completeUpload(true);
      return post;
    } catch (error) {
      console.error('[useUploadManager] Video post upload failed:', error);
      completeUpload(false);
      throw error;
    }
  }, [startUpload, updateProgress, completeUpload]);

  const uploadTextPost = useCallback(async (postData: {
    mediaType: 'text';
    content: {
      type: 'text';
      title?: string;
      body: string;
      format?: 'plain' | 'longform';
      formatting?: Array<{ type: string; start: number; end: number }>;
      location?: string;
    };
    attachments?: Array<{ type: 'photo' | 'link', uri: string }>;
    hashtags?: string[];
    mentions?: string[];
  }): Promise<Post> => {
    try {
      startUpload();
      console.log('[useUploadManager] Starting text post upload');

      // Create FormData for the upload
      const formData = new FormData();

      // Create content object with proper structure
      const contentObj = {
        mediaType: 'text',
        ...postData.content,
        type: 'text' // Ensure type is set last to avoid duplicate properties
      };

      // Add content as JSON string
      formData.append('content', JSON.stringify(contentObj));
      formData.append('mediaType', postData.mediaType);

      // Add arrays as JSON strings
      if (postData.hashtags) formData.append('hashtags', JSON.stringify(postData.hashtags));
      if (postData.mentions) formData.append('mentions', JSON.stringify(postData.mentions));

      const post = await postService.createPost(formData, (progress: number) => { // Add type annotation
        const percentage = Math.round(progress * 100);
        console.log('[useUploadManager] Text post upload progress:', percentage);
        updateProgress(percentage);
      });

      console.log('[useUploadManager] Text post upload completed successfully');
      completeUpload(true);
      return post;
    } catch (error) {
      console.error('[useUploadManager] Text post upload failed:', error);
      completeUpload(false);
      throw error;
    }
  }, [startUpload, updateProgress, completeUpload]);

  const schedulePost = useCallback(async (data: FormData, scheduledDate: string): Promise<Post> => {
    try {
      startUpload();
      console.log('[useUploadManager] Starting scheduled post upload for:', scheduledDate);

      if (!(data instanceof FormData)) {
        throw new Error('Data must be FormData');
      }

      // Log the FormData parts for debugging before sending
      console.log('[useUploadManager] Schedule post FormData parts:');
      try {
        const formParts = [...(data as any)._parts];
        formParts.forEach(([key, value]) => {
          console.log(`  ${key}: ${typeof value === 'string' ? value : '[File or Object]'}`);
        });
      } catch (e) {
        console.log('[useUploadManager] Could not log FormData parts', e);
      }

      // NOTE: Image processing should happen *before* calling schedulePost.
      // This function now expects the FormData to contain a URI pointing
      // to a locally saved, already processed image file.

      // Schedule the post with the server using the provided data
      const post = await postService.schedulePost(data, scheduledDate, (progress: number) => { // Add type annotation
        const percentage = Math.round(progress * 100); // Progress is 0-100 for the upload itself
        console.log('[useUploadManager] Scheduled post upload progress:', percentage);
        updateProgress(percentage);
      });

      console.log('[useUploadManager] Scheduled post upload completed successfully');
      completeUpload(true);
      return post;
    } catch (error) {
      console.error('[useUploadManager] Scheduled post upload failed:', error);
      completeUpload(false);
      throw error;
    }
  }, [startUpload, updateProgress, completeUpload]);

  return {
    uploadPost,
    uploadMicroblogPreview,
    uploadVideoPost,
    uploadTextPost,
    uploadStory,
    schedulePost
  };
};

export default useUploadManager;

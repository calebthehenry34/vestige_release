/**
 * BaseImageHandler.ts
 * 
 * Defines the base interface and shared functionality for all image handlers
 */

import * as FileSystem from 'expo-file-system';
import { ImagePriority, DownloadResult } from '../EnhancedImageService';
import { Platform } from 'react-native';

export interface ImageHandlerOptions {
  priority?: ImagePriority;
  forceReload?: boolean;
  progressCallback?: (progress: number) => void;
}

/**
 * Base class for all image handlers
 */
export abstract class BaseImageHandler {
  // Constants
  protected MAX_RETRIES = 4;
  protected BASE_RETRY_DELAY = 300; // ms
  protected MAX_RETRY_DELAY = 5000; // ms
  
  /**
   * Handle an image download request
   */
  public abstract handleImage(
    uri: string,
    options?: ImageHandlerOptions
  ): Promise<DownloadResult>;
  
  /**
   * Utility method for waiting
   */
  protected wait(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  /**
   * Download an image with retries
   */
  protected async downloadWithRetries(
    uri: string,
    destinationUri: string,
    options: {
      maxRetries?: number;
      retryDelayBase?: number;
      progressCallback?: (progress: number) => void;
    } = {}
  ): Promise<DownloadResult> {
    const maxRetries = options.maxRetries ?? this.MAX_RETRIES;
    const retryDelayBase = options.retryDelayBase ?? this.BASE_RETRY_DELAY;
    let lastError: any = null;
    
    // Check if destination directory exists
    try {
      const destDir = destinationUri.substring(0, destinationUri.lastIndexOf('/'));
      const dirInfo = await FileSystem.getInfoAsync(destDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
      }
    } catch (error) {
      console.error('[BaseImageHandler] Error creating directory:', error);
      // Continue anyway, the download might still work
    }
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        if (attempt > 1) {
          // Calculate delay with exponential backoff
          const delay = Math.min(
            retryDelayBase * Math.pow(2, attempt - 1),
            this.MAX_RETRY_DELAY
          );
          console.log(`[BaseImageHandler] Retry ${attempt} after ${delay}ms`);
          await this.wait(delay);
        }
        
        console.log(`[BaseImageHandler] Download attempt ${attempt}/${maxRetries} for: ${uri}`);
        
        // Create a download resumable
        const downloadResumable = FileSystem.createDownloadResumable(
          uri,
          destinationUri,
          {},
          progress => {
            if (options.progressCallback) {
              const { totalBytesWritten, totalBytesExpectedToWrite } = progress;
              options.progressCallback(
                totalBytesExpectedToWrite > 0
                  ? totalBytesWritten / totalBytesExpectedToWrite
                  : 0
              );
            }
          }
        );
        
        // Attempt download
        const result = await downloadResumable.downloadAsync();
        
        if (!result) {
          throw new Error('Download failed with null result');
        }
        
        if (result.status !== 200) {
          throw new Error(`Download failed with status: ${result.status}`);
        }
        
        // Verify the downloaded file
        const fileInfo = await FileSystem.getInfoAsync(destinationUri);
        if (!fileInfo.exists || fileInfo.size === 0) {
          throw new Error('Downloaded file is invalid or empty');
        }
        
        console.log(`[BaseImageHandler] Successfully downloaded: ${uri}`);
        return {
          success: true,
          uri: destinationUri
        };
      } catch (error) {
        lastError = error;
        console.warn(`[BaseImageHandler] Download attempt ${attempt} failed:`, error);
        
        // Check for specific errors that should not be retried
        const errorMsg = String(error);
        if (
          errorMsg.includes('403') ||
          errorMsg.includes('access denied') ||
          errorMsg.includes('not found') ||
          errorMsg.includes('404')
        ) {
          console.log('[BaseImageHandler] Permanent error detected, not retrying');
          break; // Exit retry loop for permanent errors
        }
      }
    }
    
    return {
      success: false,
      uri: '',
      error: lastError
    };
  }
  
  /**
   * Create a unique filename for a URI
   */
  protected getUniqueFilename(uri: string): string {
    // Create a hash from the URI
    let hash = 0;
    for (let i = 0; i < uri.length; i++) {
      hash = ((hash << 5) - hash) + uri.charCodeAt(i);
      hash = hash & hash; // Convert to 32bit integer
    }
    hash = Math.abs(hash);
    
    // Get extension from original URI or default to jpg
    let extension = 'jpg';
    try {
      const matches = uri.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
      if (matches && matches.length > 1 && matches[1]) {
        extension = matches[1].toLowerCase();
      }
    } catch (e) {
      // Use default extension
    }
    
    return `image_${hash}.${extension}`;
  }
  
  /**
   * Get a temporary file path for downloading
   */
  protected getTempFilePath(uri: string): string {
    const filename = this.getUniqueFilename(uri);
    const tempDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
    
    if (!tempDir) {
      throw new Error('No directory available for temporary files');
    }
    
    return `${tempDir}temp_${filename}`;
  }
}

/**
 * GeneralHandler.ts
 * 
 * Handles general image loading for any type of image.
 * Serves as the fallback handler when more specialized handlers fail.
 */

import * as FileSystem from 'expo-file-system';
import { BaseImageHandler, ImageHandlerOptions } from './BaseImageHandler';
import { DownloadResult } from '../EnhancedImageService';

export class GeneralHandler extends BaseImageHandler {
  /**
   * Handle an image download request for any type of image
   */
  public async handleImage(
    uri: string,
    options: ImageHandlerOptions = {}
  ): Promise<DownloadResult> {
    console.log(`[GeneralHandler] Handling image: ${uri}`);
    
    try {
      // Special handling for local file URIs
      if (
        uri.startsWith('file://') ||
        uri.startsWith('assets-library://') ||
        uri.startsWith('content://') ||
        uri.startsWith('data:')
      ) {
        console.log(`[GeneralHandler] Local image detected: ${uri}`);
        
        // For local files, check if they exist
        if (uri.startsWith('file://')) {
          try {
            const fileInfo = await FileSystem.getInfoAsync(uri);
            if (fileInfo.exists) {
              return {
                success: true,
                uri
              };
            } else {
              return {
                success: false,
                uri: '',
                error: `Local file does not exist: ${uri}`
              };
            }
          } catch (error) {
            return {
              success: false,
              uri: '',
              error
            };
          }
        }
        
        // For other local resources, just return as is
        return {
          success: true,
          uri
        };
      }
      
      // For remote URLs, download the image
      const tempFilePath = this.getTempFilePath(uri);
      
      return await this.downloadWithRetries(uri, tempFilePath, {
        progressCallback: options.progressCallback,
      });
    } catch (error) {
      console.error(`[GeneralHandler] Error handling image: ${uri}`, error);
      return {
        success: false,
        uri: '',
        error
      };
    }
  }
  
  /**
   * Try various variations of a URL to maximize chances of success
   */
  public async tryUrlVariations(
    originalUri: string, 
    options: ImageHandlerOptions = {}
  ): Promise<DownloadResult> {
    // Array of URL transformation functions to try
    const transformations: ((url: string) => string)[] = [
      // Original URL
      (url: string): string => url,
      
      // Remove query parameters
      (url: string): string => {
        try {
          const parsedUrl = new URL(url);
          return `${parsedUrl.origin}${parsedUrl.pathname}`;
        } catch (e) {
          // If URL parsing fails, try to remove query params manually
          const parts = url.split('?');
          return parts[0] || url;
        }
      },
      
      // Try with different protocol (http/https)
      (url: string): string => {
        if (url.startsWith('https://')) {
          return url.replace('https://', 'http://');
        } else if (url.startsWith('http://')) {
          return url.replace('http://', 'https://');
        }
        return url;
      }
    ];
    
    // Try each transformation
    for (const transform of transformations) {
      try {
        const transformedUrl = transform(originalUri);
        
        // Skip if it's the same as the original and not the first attempt
        if (transformedUrl === originalUri && transform !== transformations[0]) {
          continue;
        }
        
        console.log(`[GeneralHandler] Trying URL variation: ${transformedUrl}`);
        
        const result = await this.handleImage(transformedUrl, options);
        if (result.success) {
          return result;
        }
      } catch (error) {
        console.warn(`[GeneralHandler] Error with URL variation:`, error);
        // Continue to the next variation
      }
    }
    
    // All variations failed
    return {
      success: false,
      uri: '',
      error: 'All URL variations failed'
    };
  }
}

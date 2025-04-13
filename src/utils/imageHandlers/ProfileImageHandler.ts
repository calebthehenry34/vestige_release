/**
 * ProfileImageHandler.ts
 * 
 * Specialized handler for profile images with improved path resolution
 * and fallback strategies specific to profile image URL patterns.
 */

import * as FileSystem from 'expo-file-system';
import { BaseImageHandler, ImageHandlerOptions } from './BaseImageHandler';
import { DownloadResult } from '../EnhancedImageService';
import config from '../../config/config';
import { getImageUrl } from '../../config/config';

export class ProfileImageHandler extends BaseImageHandler {
  /**
   * Handle an image download request for profile images
   */
  public async handleImage(
    uri: string,
    options: ImageHandlerOptions = {}
  ): Promise<DownloadResult> {
    console.log(`[ProfileImageHandler] Handling profile image: ${uri}`);
    
    try {
      // Check if this is a relative or absolute path
      const isRelativePath = !uri.startsWith('http') && 
                            !uri.startsWith('file://') &&
                            !uri.startsWith('data:');
      
      let resolvedUri = uri;
      
      if (isRelativePath) {
        // Handle relative paths carefully, this appears to be a major source of errors
        resolvedUri = this.resolveProfilePath(uri);
        console.log(`[ProfileImageHandler] Resolved relative path to: ${resolvedUri}`);
      }
      
      // Use a dedicated temp path for profile images
      const tempFilePath = this.getTempFilePath(resolvedUri);
      
      // Attempt download with the resolved URI
      const result = await this.downloadWithRetries(resolvedUri, tempFilePath, {
        progressCallback: options.progressCallback,
      });
      
      if (result.success) {
        return result;
      }
      
      // If direct download fails, try with URL variations
      return await this.tryProfileVariations(uri, options);
    } catch (error) {
      console.error(`[ProfileImageHandler] Error handling profile image: ${uri}`, error);
      return {
        success: false,
        uri: '',
        error
      };
    }
  }
  
  /**
   * Try various variations of a profile image path to maximize chances of success
   */
  private async tryProfileVariations(
    originalUri: string, 
    options: ImageHandlerOptions = {}
  ): Promise<DownloadResult> {
    console.log(`[ProfileImageHandler] Trying variations for: ${originalUri}`);
    
    const variations: string[] = [];
    
    try {
      // Add direct CloudFront URL
      if (originalUri.includes('/profiles/') && config.CLOUDFRONT_URL) {
        // Extract the profile path part
        const profilePathMatch = originalUri.match(/\/profiles\/[^?]*/);
        const profilePath = profilePathMatch ? profilePathMatch[0] : null;
        
        if (profilePath) {
          // Clean the profile path
          const cleanPath = profilePath.replace(/^\/+/, '');
          
          // Add CloudFront URL
          variations.push(`${config.CLOUDFRONT_URL}/${cleanPath}`);
          
          // Add CloudFront URL with quality parameters
          variations.push(`${config.CLOUDFRONT_URL}/${cleanPath}?quality=auto&format=auto`);
          
          // Add direct S3 URL
          if (config.S3_BUCKET) {
            variations.push(`https://${config.S3_BUCKET}.s3.us-east-2.amazonaws.com/${cleanPath}`);
          }
        }
      }
      
      // If we have a relative path, try both with and without leading slash
      if (!originalUri.startsWith('http') && !originalUri.startsWith('file://')) {
        const withoutLeadingSlash = originalUri.replace(/^\/+/, '');
        const withLeadingSlash = `/${withoutLeadingSlash}`;
        
        // URL with API base
        const apiBase = config.API_URL.replace(/\/api\/?$/, '');
        variations.push(`${apiBase}/${withoutLeadingSlash}`);
        
        // Try different combinations of profile paths
        if (originalUri.includes('/profiles/') || originalUri.includes('profile-pictures')) {
          const userIdMatch = originalUri.match(/profiles\/([^/]+)/);
          const userId = userIdMatch ? userIdMatch[1] : null;
          
          const imageIdMatch = originalUri.match(/([^/]+)$/);
          const imageId = imageIdMatch ? imageIdMatch[1] : null;
          
          if (userId && imageId) {
            // Try alternative profile URL formats
            variations.push(`${apiBase}/profiles/${userId}/images/${imageId}`);
            variations.push(`${apiBase}/users/${userId}/profile-pictures/${imageId}`);
          }
        }
      }
      
      // Try each variation
      for (const variation of variations) {
        if (variation === originalUri) continue; // Skip the original URL
        
        console.log(`[ProfileImageHandler] Trying URL variation: ${variation}`);
        const tempFilePath = this.getTempFilePath(variation);
        
        const result = await this.downloadWithRetries(variation, tempFilePath, {
          progressCallback: options.progressCallback,
          // Use fewer retries for variations to avoid waiting too long
          maxRetries: 2
        });
        
        if (result.success) {
          return result;
        }
      }
    } catch (error) {
      console.warn(`[ProfileImageHandler] Error creating URL variations:`, error);
    }
    
    // If all else fails, return failure
    return {
      success: false,
      uri: '',
      error: 'All profile image variations failed'
    };
  }
  
  /**
   * Resolve a relative profile path to a full URL
   */
  private resolveProfilePath(path: string): string {
    try {
      // Remove any leading slash 
      const cleanPath = path.replace(/^\/+/, '');
      
      // If path starts with 'profiles/', it's likely a relative profile path
      if (cleanPath.startsWith('profiles/')) {
        return getImageUrl(cleanPath);
      }
      
      // If the path contains a profile ID format
      const isProfileFormat = /profiles\/[0-9a-f]{24,}\/[0-9a-f-]{36,}/.test(cleanPath);
      if (isProfileFormat) {
        return getImageUrl(cleanPath);
      }
      
      // Default fallback
      return getImageUrl(cleanPath);
    } catch (error) {
      console.error('[ProfileImageHandler] Error resolving profile path:', error);
      return path; // Return original if resolution fails
    }
  }
  
  /**
   * Extract user ID from a profile image path
   */
  private extractUserId(path: string): string | null {
    try {
      // Common profile path format: /profiles/{userId}/{imageId}
      const matches = path.match(/profiles\/([0-9a-f]{24,})/);
      return matches && matches[1] ? matches[1] : null;
    } catch (error) {
      return null;
    }
  }
  
  /**
   * Extract image ID from a profile image path
   */
  private extractImageId(path: string): string | null {
    try {
      // The image ID is typically the last part of the path
      const matches = path.match(/([0-9a-f-]{36,})(?:\.[a-zA-Z]+)?$/);
      return matches && matches[1] ? matches[1] : null;
    } catch (error) {
      return null;
    }
  }
}

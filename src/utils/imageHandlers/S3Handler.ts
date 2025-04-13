/**
 * S3Handler.ts
 * 
 * Specialized handler for S3 URLs with improved error handling for S3's
 * specific behaviors and response patterns.
 */

import * as FileSystem from 'expo-file-system';
import { BaseImageHandler, ImageHandlerOptions } from './BaseImageHandler';
import { DownloadResult } from '../EnhancedImageService';
import config from '../../config/config';

export class S3Handler extends BaseImageHandler {
  /**
   * Handle an image download request for S3 URLs
   */
  public async handleImage(
    uri: string,
    options: ImageHandlerOptions = {}
  ): Promise<DownloadResult> {
    console.log(`[S3Handler] Handling S3 image: ${uri}`);
    
    try {
      // Normalize the S3 URL to ensure consistent handling
      const normalizedUri = this.normalizeS3Url(uri);
      
      // Use a dedicated temp path for S3 images
      const tempFilePath = this.getTempFilePath(normalizedUri);
      
      // First attempt with normalized URL
      console.log(`[S3Handler] Trying normalized URL: ${normalizedUri}`);
      const result = await this.downloadWithRetries(normalizedUri, tempFilePath, {
        progressCallback: options.progressCallback,
      });
      
      if (result.success) {
        return result;
      }
      
      // If normalized URL fails, try different variations
      return await this.tryUrlVariations(uri, options);
    } catch (error) {
      console.error(`[S3Handler] Error handling S3 image: ${uri}`, error);
      return {
        success: false,
        uri: '',
        error
      };
    }
  }
  
  /**
   * Try various variations of an S3 URL to maximize chances of success
   */
  private async tryUrlVariations(
    originalUri: string, 
    options: ImageHandlerOptions = {}
  ): Promise<DownloadResult> {
    const variations: string[] = [];
    
    try {
      // Parse the URL to extract components
      const url = new URL(originalUri);
      const pathWithoutQuery = url.pathname;
      
      // Variation 1: No query parameters
      variations.push(`${url.origin}${pathWithoutQuery}`);
      
      // Variation 2: Try the virtual hosted style URL format
      // Convert path-style to virtual hosted style: 
      // From: https://s3.region.amazonaws.com/bucket/key
      // To:   https://bucket.s3.region.amazonaws.com/key
      if (url.hostname === 's3.us-east-2.amazonaws.com' && pathWithoutQuery.includes('/')) {
        const parts = pathWithoutQuery.split('/');
        if (parts.length >= 2) {
          const bucket = parts[1];
          const key = parts.slice(2).join('/');
          variations.push(`https://${bucket}.s3.us-east-2.amazonaws.com/${key}`);
        }
      }
      
      // Variation 3: Try CloudFront URL if applicable
      if (config.CLOUDFRONT_URL && 
          (url.hostname.includes('s3.') || url.hostname.includes('.s3.'))) {
        // Extract the key which is everything after the bucket name in the path
        let key = '';
        if (url.hostname === 's3.us-east-2.amazonaws.com') {
          // Path-style URL
          const parts = pathWithoutQuery.split('/');
          if (parts.length >= 2) {
            key = parts.slice(2).join('/');
          }
        } else {
          // Virtual-hosted style URL
          key = pathWithoutQuery.replace(/^\/+/, '');
        }
        
        if (key) {
          variations.push(`${config.CLOUDFRONT_URL}/${key}`);
        }
      }
      
      // Try each variation
      for (const variation of variations) {
        if (variation === originalUri) continue; // Skip the original URL
        
        console.log(`[S3Handler] Trying URL variation: ${variation}`);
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
      console.warn(`[S3Handler] Error creating URL variations:`, error);
    }
    
    // All variations failed, return failure
    return {
      success: false,
      uri: '',
      error: 'All S3 URL variations failed'
    };
  }
  
  /**
   * Normalize an S3 URL to improve chances of success
   */
  private normalizeS3Url(uri: string): string {
    try {
      // If it's not an S3 URL, return as is
      if (!uri.includes('s3.') && !uri.includes('.s3.')) {
        return uri;
      }
      
      // Parse the URL
      const url = new URL(uri);
      
      // Ensure proper encoding of special characters in the path
      const encodedPath = url.pathname
        .split('/')
        .map(segment => {
          // Don't encode slashes, but encode special characters in each path segment
          return segment ? encodeURIComponent(segment).replace(/%2F/g, '/') : '';
        })
        .join('/');
      
      // Construct the normalized URL
      return `${url.origin}${encodedPath}${url.search}`;
    } catch (error) {
      console.error(`[S3Handler] Error normalizing S3 URL: ${uri}`, error);
      return uri; // Return original if normalization fails
    }
  }
  
  /**
   * Convert an S3 URL to a CloudFront URL if possible
   */
  public convertToCloudFrontUrl(s3Url: string): string | null {
    try {
      if (!config.CLOUDFRONT_URL) {
        return null;
      }
      
      // Parse the URL
      const url = new URL(s3Url);
      
      // Check if it's an S3 URL
      if (!url.hostname.includes('s3.') && !url.hostname.includes('.s3.')) {
        return null;
      }
      
      // Extract the key
      let key = '';
      if (url.hostname === 's3.us-east-2.amazonaws.com') {
        // Path-style URL
        const parts = url.pathname.split('/');
        if (parts.length >= 2) {
          key = parts.slice(2).join('/');
        }
      } else if (url.hostname.includes('.s3.')) {
        // Virtual-hosted style URL
        key = url.pathname.replace(/^\/+/, '');
      }
      
      if (!key) {
        return null;
      }
      
      // Construct CloudFront URL
      return `${config.CLOUDFRONT_URL}/${key}`;
    } catch (error) {
      console.error(`[S3Handler] Error converting to CloudFront URL: ${s3Url}`, error);
      return null;
    }
  }
}

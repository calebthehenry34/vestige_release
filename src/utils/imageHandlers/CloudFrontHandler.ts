/**
 * CloudFrontHandler.ts
 *
 * Specialized handler for CloudFront URLs with improved error handling and fallback
 * strategies specific to CloudFront's quirks.
 */

import * as FileSystem from 'expo-file-system';
import { BaseImageHandler, ImageHandlerOptions } from './BaseImageHandler';
import { DownloadResult } from '../EnhancedImageService';
import config from '../../config/config';

// Debug flag - set to false to disable logs
const DEBUG = false;

// Helper function for logging
const logDebug = (message: string, ...args: any[]) => {
  if (DEBUG) {
    console.log(message, ...args);
  }
};

export class CloudFrontHandler extends BaseImageHandler {
  // CloudFront URLs can sometimes be more problematic, so use more retries
  protected override MAX_RETRIES = 2;

  /**
   * Handle an image download request for CloudFront URLs
   */
  public async handleImage(
    uri: string,
    options: ImageHandlerOptions = {}
  ): Promise<DownloadResult> {
    logDebug(`[CloudFrontHandler] Handling CloudFront image: ${uri}`);

    try {
      // Try to fix common CloudFront URL issues first
      const optimizedUri = this.optimizeCloudFrontUrl(uri);
      // Use a dedicated temp path for CloudFront images
      const tempFilePath = this.getTempFilePath(optimizedUri);
      // First attempt with optimized URL
      logDebug(`[CloudFrontHandler] Trying optimized URL: ${optimizedUri}`);
      const result = await this.downloadWithRetries(
        optimizedUri,
        tempFilePath,
        {
          progressCallback: options.progressCallback,
        }
      );
      if (result.success) {
        return result;
      }
      // If optimized URL fails, try different variations
      return await this.tryUrlVariations(uri, options);
    } catch (error) {
      logDebug(
        `[CloudFrontHandler] Error handling CloudFront image: ${uri}`,
        error
      );
      return {
        success: false,
        uri: '',
        error,
      };
    }
  }
  /**
   * Try various variations of a CloudFront URL to maximize chances of success
   */
  private async tryUrlVariations(
    originalUri: string,
    options: ImageHandlerOptions = {}
  ): Promise<DownloadResult> {
    const variations: string[] = [];

    try {
      // Check if this is the problematic image pattern (af8d7.jpeg)
      const isProblemImage = originalUri.includes('af8d7.jpeg');
      if (isProblemImage) {
        logDebug(
          `[CloudFrontHandler] Detected problematic image pattern: ${originalUri}`
        );
      }

      // Parse the URL to extract components
      const url = new URL(originalUri);
      const pathWithoutQuery = url.pathname;
      const filename = pathWithoutQuery.split('/').pop() || '';

      // Variation 1: No query parameters
      variations.push(`${url.origin}${pathWithoutQuery}`);

      // Variation 2: With only essential CloudFront parameters
      variations.push(
        `${url.origin}${pathWithoutQuery}?quality=auto&format=auto`
      );

      // Variation 3: Direct S3 URLs with different region patterns
      if (config.S3_BUCKET) {
        const s3Path = pathWithoutQuery.replace(/^\/+/, ''); // Remove leading slashes

        // Try different S3 region endpoints (us-east-2, us-east-1, etc.)
        const s3Regions = ['us-east-2', 'us-east-1', 'us-west-1', 'us-west-2'];
        for (const region of s3Regions) {
          const s3Url = `https://${config.S3_BUCKET}.s3.${region}.amazonaws.com/${s3Path}`;
          variations.push(s3Url);
        }

        // Also try the legacy S3 URL format
        variations.push(
          `https://s3.amazonaws.com/${config.S3_BUCKET}/${s3Path}`
        );
      }

      // Variation 4: Path with encoded slashes handled differently
      if (pathWithoutQuery.includes('%2F')) {
        const decodedPath = decodeURIComponent(pathWithoutQuery);
        variations.push(`${url.origin}${decodedPath}`);
      }

      // Variation 5: Try CloudFront domain if configured
      // Safe check since CLOUDFRONT_DOMAIN might not exist in config
      const cloudfrontDomain = (config as any).CLOUDFRONT_DOMAIN;
      if (cloudfrontDomain && !url.hostname.includes(cloudfrontDomain)) {
        variations.push(`https://${cloudfrontDomain}${pathWithoutQuery}`);
      }

      // Special handling for known problematic image patterns
      if (isProblemImage) {
        // Add even more aggressive variations for this specific pattern
        // Try with forced image processing parameters
        variations.push(
          `${url.origin}${pathWithoutQuery}?format=jpeg&quality=85&width=1200`
        );

        // Try public CDN URL if available (safe access)
        const publicCdnUrl = (config as any).PUBLIC_CDN_URL;
        if (publicCdnUrl) {
          // Get s3Path (which we need to define first)
          const s3Path = pathWithoutQuery.replace(/^\/+/, ''); // Remove leading slashes
          variations.push(`${publicCdnUrl}/${s3Path}`);
        }
      }

      // Try each variation
      for (const variation of variations) {
        if (variation === originalUri) continue; // Skip the original URL
        logDebug(`[CloudFrontHandler] Trying URL variation: ${variation}`);
        const tempFilePath = this.getTempFilePath(variation);

        const result = await this.downloadWithRetries(variation, tempFilePath, {
          progressCallback: options.progressCallback,
          // Use fewer retries for variations to avoid waiting too long
          maxRetries: 2,
        });

        if (result.success) {
          return result;
        }
      }
    } catch (error) {
      logDebug(`[CloudFrontHandler] Error creating URL variations:`, error);
    }

    // All variations failed, return failure
    return {
      success: false,
      uri: '',
      error: 'All CloudFront URL variations failed',
    };
  }

  /**
   * Optimize a CloudFront URL to ensure highest possible image quality
   */
  private optimizeCloudFrontUrl(uri: string): string {
    try {
      // If it's not a CloudFront URL or S3 URL, return as is
      if (!uri.includes('cloudfront.net') && !uri.includes('amazonaws.com')) {
        return uri;
      }

      // Parse the URL
      const url = new URL(uri);
      const originalParams = new URLSearchParams(url.search);

      // Create a new URLSearchParams to rebuild parameters
      const params = new URLSearchParams();

      // IMPORTANT: Preserve ALL original query parameters first
      // This is critical for authentication with S3 presigned URLs
      for (const [key, value] of originalParams.entries()) {
        params.set(key, value);
      }

      // CRITICAL: AWS Presigned URL auth params
      const criticalS3Params = [
        'X-Amz-Algorithm',
        'X-Amz-Credential',
        'X-Amz-Date',
        'X-Amz-Expires',
        'X-Amz-Signature',
        'X-Amz-SignedHeaders',
        'X-Amz-Security-Token',
        'AWSAccessKeyId',
        'Signature',
        'Expires',
      ];

      // Log presence of critical auth params for debugging
      if (criticalS3Params.some((key) => originalParams.has(key))) {
        logDebug(
          '[CloudFrontHandler] S3 presigned URL detected with auth params'
        );
      }

      // Now add optimization parameters ONLY if auth params aren't present
      // If S3 auth params exist, adding optimization params could break the auth
      const hasS3AuthParams = criticalS3Params.some(
        (key) => originalParams.has(key) || params.has(key)
      );

      if (!hasS3AuthParams) {
        // Only add optimization parameters for CloudFront URLs without auth
        if (!params.has('quality')) {
          params.set('quality', '100');
        }

        if (!params.has('format')) {
          params.set('format', 'original');
        }

        // Don't override existing cache control headers
        if (!params.has('cache-control')) {
          params.set('cache-control', 'public,max-age=31536000,immutable');
        }
      }

      // Reconstruct the URL with optimized parameters while preserving ALL original params
      return `${url.origin}${url.pathname}?${params.toString()}`;
    } catch (error) {
      logDebug(
        `[CloudFrontHandler] Error optimizing CloudFront URL: ${uri}`,
        error
      );
      return uri; // Return original URL if optimization fails
    }
  }

  /**
   * Convert a CloudFront URL to an S3 URL
   */
  public convertToS3Url(cloudFrontUrl: string): string | null {
    try {
      if (!cloudFrontUrl.includes('cloudfront.net') || !config.S3_BUCKET) {
        return null;
      }

      const url = new URL(cloudFrontUrl);
      const path = url.pathname.replace(/^\/+/, ''); // Remove leading slashes

      return `https://${config.S3_BUCKET}.s3.us-east-2.amazonaws.com/${path}`;
    } catch (error) {
      logDebug(
        `[CloudFrontHandler] Error converting to S3 URL: ${cloudFrontUrl}`,
        error
      );
      return null;
    }
  }

  /**
   * Add authentication headers to download options
   */
  protected override async downloadWithRetries(
    uri: string,
    destinationUri: string,
    options: {
      maxRetries?: number;
      retryDelayBase?: number;
      progressCallback?: (progress: number) => void;
    } = {}
  ): Promise<DownloadResult> {
    try {
      // Handle CloudFront and S3 specific auth here
      const headers: Record<string, string> = {};

      // Standard headers that help with CloudFront/S3 auth
      headers['Origin'] = 'https://vestigeapp.com';
      headers['Referer'] = 'https://vestigeapp.com/';
      headers['Accept'] = '*/*';
      headers['Accept-Encoding'] = 'gzip, deflate, br';
      headers['User-Agent'] = 'vestigeapp/1.0';

      // Additional headers for S3 URLs
      if (uri.includes('s3.') || uri.includes('amazonaws.com')) {
        headers['X-Requested-With'] = 'XMLHttpRequest';

        // Parse URL to check for auth params
        try {
          const url = new URL(uri);
          const hasAwsParams = Array.from(url.searchParams.keys()).some(
            (key) =>
              key.startsWith('X-Amz-') ||
              ['AWSAccessKeyId', 'Signature', 'Expires'].includes(key)
          );

          if (hasAwsParams) {
            logDebug(
              '[CloudFrontHandler] Using presigned URL with auth params'
            );
          }
        } catch (e) {
          // Ignore URL parsing errors
        }
      }

      logDebug(`[CloudFrontHandler] Using headers for download:`, headers);

      // Override FileSystem.createDownloadResumable to include our custom headers
      const downloadResumable = FileSystem.createDownloadResumable(
        uri,
        destinationUri,
        { headers },
        (progress) => {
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

      // Handle retries including for some 403 errors that might be temporary
      const maxRetries = options.maxRetries ?? this.MAX_RETRIES;
      const retryDelayBase = options.retryDelayBase ?? this.BASE_RETRY_DELAY;
      let lastError: any = null;

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          if (attempt > 1) {
            // Calculate delay with exponential backoff
            const delay = Math.min(
              retryDelayBase * Math.pow(2, attempt - 1),
              this.MAX_RETRY_DELAY
            );
            logDebug(`[CloudFrontHandler] Retry ${attempt} after ${delay}ms`);
            await this.wait(delay);
          }

          logDebug(
            `[CloudFrontHandler] Download attempt ${attempt}/${maxRetries} for: ${uri}`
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

          logDebug(`[CloudFrontHandler] Successfully downloaded: ${uri}`);
          return {
            success: true,
            uri: destinationUri,
          };
        } catch (error) {
          lastError = error;
          logDebug(
            `[CloudFrontHandler] Download attempt ${attempt} failed:`,
            error
          );

          // Check for specific errors that should not be retried
          const errorMsg = String(error);

          // For CloudFront/S3, some 403 errors might be temporary due to eventual consistency
          // Only abort on clear "access denied" messages or 404 not found
          if (
            (errorMsg.includes('403') && errorMsg.includes('access denied')) ||
            errorMsg.includes('not found') ||
            errorMsg.includes('404')
          ) {
            logDebug(
              '[CloudFrontHandler] Permanent error detected, not retrying'
            );
            break; // Exit retry loop for permanent errors
          }

          // Continue retrying for other errors, including some 403s that might be temporary
        }
      }

      return {
        success: false,
        uri: '',
        error: lastError,
      };
    } catch (error) {
      logDebug(
        `[CloudFrontHandler] Error in downloadWithRetries: ${uri}`,
        error
      );
      return {
        success: false,
        uri: '',
        error,
      };
    }
  }
}

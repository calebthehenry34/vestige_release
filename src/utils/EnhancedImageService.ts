/**
 * EnhancedImageService.ts
 * 
 * A comprehensive image loading service that addresses various failures in image loading:
 * - Path resolution issues
 * - Circuit breaker problems
 * - CloudFront URL handling
 * - Insufficient fallback mechanisms
 * 
 * This service provides:
 * - Robust path resolution and URL normalization
 * - Type-specific image handlers
 * - Smart fallback chains
 * - Adaptive circuit breaking
 * - Enhanced caching
 * - Comprehensive telemetry
 */

import * as FileSystem from 'expo-file-system';
import { Platform, Image } from 'react-native';
// Remove direct AsyncStorage import
// import AsyncStorage from '@react-native-async-storage/async-storage';
import { storage as crossPlatformStorage } from './crossPlatformStorage'; // Import our wrapper
import config, { getImageUrl } from '../config/config';
import { AdaptiveCircuitBreaker } from './AdaptiveCircuitBreaker';
import { ProfileImageHandler } from './imageHandlers/ProfileImageHandler';
import { CloudFrontHandler } from './imageHandlers/CloudFrontHandler';
import { S3Handler } from './imageHandlers/S3Handler';
import { GeneralHandler } from './imageHandlers/GeneralHandler';
import { ImageCacheManager } from './ImageCacheManager';

// Constants
const MAX_RETRIES = 4;
const TELEMETRY_CACHE_KEY = 'enhanced_image_service_telemetry';
const DEFAULT_DIMENSIONS = { width: 300, height: 300 };
const CACHE_EXPIRY = 7 * 24 * 60 * 60 * 1000; // 7 days

// Image types for specialized handling
export enum ImageType {
  PROFILE = 'profile',
  POST = 'post',
  CLOUDFRONT = 'cloudfront',
  S3 = 's3',
  GENERAL = 'general'
}

// Priority levels for different types of images
export enum ImagePriority {
  HIGH = 'high',     // Profile pictures, avatars
  MEDIUM = 'medium', // Explore page images
  LOW = 'low'       // Other images
}

// Download result type
export interface DownloadResult {
  success: boolean;
  uri: string;
  error?: any;
  fromCache?: boolean;
}

// Telemetry data structure
interface Telemetry {
  totalAttempts: number;
  successCount: number;
  failureCount: number;
  byType: Record<string, {
    attempts: number;
    success: number;
    failure: number;
    avgTime: number;
  }>;
  lastResetTime: number;
}

/**
 * EnhancedImageService - Main service for handling all image loading operations
 */
export class EnhancedImageService {
  private static instance: EnhancedImageService;
  private initialized: boolean = false;
  private initPromise: Promise<void> | null = null;
  
  // Specialized handlers for different image types
  private profileHandler: ProfileImageHandler;
  private cloudFrontHandler: CloudFrontHandler;
  private s3Handler: S3Handler;
  private generalHandler: GeneralHandler;
  
  // Circuit breaker for handling failed endpoints
  private circuitBreaker: AdaptiveCircuitBreaker;
  
  // Cache manager
  private cacheManager: ImageCacheManager;
  
  // Telemetry
  private telemetry: Telemetry = {
    totalAttempts: 0,
    successCount: 0,
    failureCount: 0,
    byType: {},
    lastResetTime: Date.now(),
  };

  // Queue for background downloads
  private downloadQueue: { uri: string, priority: ImagePriority, type: ImageType }[] = [];
  private isProcessingQueue = false;

  // Private constructor (singleton pattern)
  private constructor() {
    // Initialize specialized handlers
    this.profileHandler = new ProfileImageHandler();
    this.cloudFrontHandler = new CloudFrontHandler();
    this.s3Handler = new S3Handler();
    this.generalHandler = new GeneralHandler();
    
    // Initialize circuit breaker
    this.circuitBreaker = new AdaptiveCircuitBreaker();
    
    // Initialize cache manager
    this.cacheManager = new ImageCacheManager();
    
    // Start initialization
    this.initPromise = this.initialize();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): EnhancedImageService {
    if (!EnhancedImageService.instance) {
      EnhancedImageService.instance = new EnhancedImageService();
    }
    return EnhancedImageService.instance;
  }

  /**
   * Initialize the service
   */
  private async initialize(): Promise<void> {
    try {
      // Load telemetry data
      await this.loadTelemetry();
      
      // Initialize circuit breaker
      await this.circuitBreaker.initialize();
      
      // Initialize cache manager
      await this.cacheManager.initialize();
      
      // Register specialized handlers with the circuit breaker
      this.circuitBreaker.registerHandler(ImageType.PROFILE, this.profileHandler);
      this.circuitBreaker.registerHandler(ImageType.CLOUDFRONT, this.cloudFrontHandler);
      this.circuitBreaker.registerHandler(ImageType.S3, this.s3Handler);
      this.circuitBreaker.registerHandler(ImageType.GENERAL, this.generalHandler);
      
      this.initialized = true;
      console.log('[EnhancedImageService] Successfully initialized');
    } catch (error) {
      console.error('[EnhancedImageService] Initialization error:', error);
      // Even with an error, mark as initialized to allow operations
      this.initialized = true;
    }
  }

  /**
   * Ensure the service is initialized
   */
  private async ensureInitialized(): Promise<void> {
    if (!this.initialized && this.initPromise) {
      await this.initPromise;
    }
  }

  /**
   * Load telemetry data from storage
   */
  private async loadTelemetry(): Promise<void> {
    try {
      // Use crossPlatformStorage instead of direct AsyncStorage
      const data = await crossPlatformStorage.getItem(TELEMETRY_CACHE_KEY);
      if (data) {
        this.telemetry = JSON.parse(data);
      }
    } catch (error) {
      console.error('[EnhancedImageService] Failed to load telemetry:', error);
      // Continue with default telemetry
    }
  }

  /**
   * Save telemetry data to storage
   */
  private async saveTelemetry(): Promise<void> {
    try {
      // Use crossPlatformStorage instead of direct AsyncStorage
      await crossPlatformStorage.setItem(TELEMETRY_CACHE_KEY, JSON.stringify(this.telemetry));
    } catch (error) {
      console.error('[EnhancedImageService] Failed to save telemetry:', error);
    }
  }

  /**
   * Update telemetry with download result
   */
  private updateTelemetry(type: ImageType, success: boolean, startTime: number): void {
    this.telemetry.totalAttempts++;
    
    if (success) {
      this.telemetry.successCount++;
    } else {
      this.telemetry.failureCount++;
    }
    
    const typeStat = this.telemetry.byType[type] || {
      attempts: 0,
      success: 0,
      failure: 0,
      avgTime: 0
    };
    
    typeStat.attempts++;
    if (success) {
      typeStat.success++;
    } else {
      typeStat.failure++;
    }
    
    // Update average time
    const elapsed = Date.now() - startTime;
    typeStat.avgTime = ((typeStat.avgTime * (typeStat.attempts - 1)) + elapsed) / typeStat.attempts;
    
    this.telemetry.byType[type] = typeStat;
    
    // Save telemetry in the background
    this.saveTelemetry().catch(console.error);
  }

  /**
   * Determine image type from URI
   */
  private determineImageType(uri: string | null | undefined): ImageType {
    if (!uri) return ImageType.GENERAL;
    
    // Check if it's a profile image
    if (uri.includes('/profiles/') || uri.includes('/profile-pictures/')) {
      return ImageType.PROFILE;
    }
    
    // Check if it's a CloudFront URL
    if (uri.includes('cloudfront.net')) {
      return ImageType.CLOUDFRONT;
    }
    
    // Check if it's an S3 URL
    if (uri.includes('s3.') && uri.includes('amazonaws.com')) {
      return ImageType.S3;
    }
    
    return ImageType.GENERAL;
  }

  /**
   * Normalize a path or URL to ensure consistent handling
   */
  private normalizePath(path: string | null | undefined): string {
    if (!path) return '';
    
    // If it's already a complete URL, return it
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    
    // If it's a file URI, return as is
    if (path.startsWith('file://') || 
        path.startsWith('assets-library://') || 
        path.startsWith('content://') ||
        path.startsWith('data:')) {
      return path;
    }
    
    // Remove leading slash for relative paths
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    
    // Handle different types of resource paths
    if (cleanPath.startsWith('profiles/')) {
      // Profile images need special handling
      return getImageUrl(cleanPath);
    }
    
    // For other relative paths, use the general image URL generator
    return getImageUrl(cleanPath);
  }

  /**
   * Create a unique cached filename for a URI
   */
  private getCachedFilename(uri: string): string {
    // Create a unique but reproducible filename
    const hash = Array.from(uri)
      .reduce((hash, char) => ((hash << 5) - hash) + char.charCodeAt(0), 0)
      .toString(36)
      .replace('-', 'm');
    
    const ext = uri.split('.').pop()?.split('?')[0] || 'jpg';
    return `enhanced_${hash}.${ext}`;
  }

  /**
   * Main method to load an image with all enhancements
   */
  public async loadImage(
    uri: string | null | undefined,
    options: {
      priority?: ImagePriority,
      forceReload?: boolean,
      progressCallback?: (progress: number) => void
    } = {}
  ): Promise<DownloadResult> {
    try {
      await this.ensureInitialized();
      
      if (!uri) {
        return {
          success: false,
          uri: '',
          error: 'No URI provided'
        };
      }
      
      const startTime = Date.now();
      const normalizedUri = this.normalizePath(uri);
      const imageType = this.determineImageType(normalizedUri);
      const priority = options.priority || ImagePriority.LOW;
      
      console.log(`[EnhancedImageService] Loading image: ${normalizedUri}`, {
        type: imageType,
        priority
      });
      
      // Check if circuit is open for this type
      if (this.circuitBreaker.isCircuitOpen(imageType, normalizedUri)) {
        console.log(`[EnhancedImageService] Circuit open for ${imageType}, using fallback`);
        
        // Try fallback mechanism based on type
        let result: DownloadResult;
        
        switch (imageType) {
          case ImageType.PROFILE:
            result = await this.generalHandler.handleImage(normalizedUri, options);
            break;
          case ImageType.CLOUDFRONT:
            result = await this.s3Handler.handleImage(normalizedUri.replace(
              'https://d39l3zp79tl0pd.cloudfront.net',
              'https://vestige.s3.us-east-2.amazonaws.com'
            ), options);
            break;
          case ImageType.S3:
            result = await this.generalHandler.handleImage(normalizedUri, options);
            break;
          default:
            result = {
              success: false,
              uri: normalizedUri,
              error: 'Circuit open and no fallback available'
            };
        }
        
        this.updateTelemetry(imageType, result.success, startTime);
        return result;
      }
      
      // Check cache first unless forceReload is true
      if (!options.forceReload) {
        const cachedImage = await this.cacheManager.getCachedImage(normalizedUri);
        if (cachedImage) {
          console.log(`[EnhancedImageService] Cache hit for ${normalizedUri}`);
          this.updateTelemetry(imageType, true, startTime);
          return {
            success: true,
            uri: cachedImage,
            fromCache: true
          };
        }
      }
      
      // Handle image based on its type
      let result: DownloadResult;
      
      switch (imageType) {
        case ImageType.PROFILE:
          result = await this.profileHandler.handleImage(normalizedUri, options);
          break;
        case ImageType.CLOUDFRONT:
          result = await this.cloudFrontHandler.handleImage(normalizedUri, options);
          break;
        case ImageType.S3:
          result = await this.s3Handler.handleImage(normalizedUri, options);
          break;
        default:
          result = await this.generalHandler.handleImage(normalizedUri, options);
      }
      
      // Update circuit breaker and telemetry
      this.circuitBreaker.recordResult(imageType, normalizedUri, result.success);
      this.updateTelemetry(imageType, result.success, startTime);
      
      // If successful, cache the result
      if (result.success) {
        this.cacheManager.cacheImage(normalizedUri, result.uri);
      } else if (!options.forceReload) {
        // On failure, try to get a cached version no matter how old (last resort)
        const cachedImage = await this.cacheManager.getCachedImage(normalizedUri, true);
        if (cachedImage) {
          console.log(`[EnhancedImageService] Using expired cache for ${normalizedUri}`);
          return {
            success: true,
            uri: cachedImage,
            fromCache: true
          };
        }
      }
      
      return result;
    } catch (error) {
      console.error(`[EnhancedImageService] Error loading image: ${uri}`, error);
      return {
        success: false,
        uri: '',
        error
      };
    }
  }

  /**
   * Queue an image for background download
   */
  public queueImage(
    uri: string | null | undefined, 
    priority: ImagePriority = ImagePriority.LOW
  ): void {
    if (!uri) return;
    
    const normalizedUri = this.normalizePath(uri);
    const imageType = this.determineImageType(normalizedUri);
    
    // Check cache first
    this.cacheManager.hasCachedImage(normalizedUri)
      .then(hasCache => {
        if (!hasCache) {
          this.downloadQueue.push({
            uri: normalizedUri,
            priority,
            type: imageType
          });
          
          // Start queue processing if not already running
          if (!this.isProcessingQueue) {
            this.processQueue();
          }
        }
      })
      .catch(error => {
        console.error(`[EnhancedImageService] Error checking cache for ${uri}`, error);
      });
  }

  /**
   * Process the download queue
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessingQueue || this.downloadQueue.length === 0) return;
    
    this.isProcessingQueue = true;
    
    try {
      // Sort by priority
      this.downloadQueue.sort((a, b) => {
        if (a.priority === b.priority) return 0;
        return a.priority === ImagePriority.HIGH ? -1 : 1;
      });
      
      // Process queue with concurrency limit
      const concurrencyLimit = 3;
      while (this.downloadQueue.length > 0) {
        const batch = this.downloadQueue.splice(0, concurrencyLimit);
        
        await Promise.all(
          batch.map(item => 
            this.loadImage(item.uri, { priority: item.priority })
              .catch(error => {
                console.error(`[EnhancedImageService] Queue processing error: ${item.uri}`, error);
              })
          )
        );
        
        // Small delay between batches to prevent overloading
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    } finally {
      this.isProcessingQueue = false;
    }
  }

  /**
   * Prefetch multiple images
   */
  public async prefetchImages(
    uris: (string | null | undefined)[],
    priority: ImagePriority = ImagePriority.LOW
  ): Promise<void> {
    await this.ensureInitialized();
    
    // Filter out empty URIs
    const validUris = uris.filter(uri => !!uri) as string[];
    
    if (priority === ImagePriority.HIGH) {
      // For high priority, load immediately with concurrency limit
      const concurrencyLimit = 3;
      const batches = [];
      
      for (let i = 0; i < validUris.length; i += concurrencyLimit) {
        batches.push(validUris.slice(i, i + concurrencyLimit));
      }
      
      for (const batch of batches) {
        await Promise.all(
          batch.map(uri => 
            this.loadImage(uri, { priority })
              .catch(error => {
                console.error(`[EnhancedImageService] Prefetch error: ${uri}`, error);
              })
          )
        );
      }
    } else {
      // For medium/low priority, just queue them
      validUris.forEach(uri => this.queueImage(uri, priority));
    }
  }

  /**
   * Load image dimensions
   */
  public async getImageDimensions(
    uri: string | null | undefined
  ): Promise<{ width: number; height: number }> {
    try {
      await this.ensureInitialized();
      
      if (!uri) {
        return DEFAULT_DIMENSIONS;
      }
      
      // First try to load the image (including from cache)
      const result = await this.loadImage(uri);
      
      if (!result.success) {
        return DEFAULT_DIMENSIONS;
      }
      
      // Get dimensions
      return new Promise<{ width: number; height: number }>((resolve) => {
        Image.getSize(
          result.uri,
          (width, height) => {
            resolve({ width, height });
          },
          () => {
            resolve(DEFAULT_DIMENSIONS);
          }
        );
      });
    } catch (error) {
      console.error(`[EnhancedImageService] Error getting image dimensions: ${uri}`, error);
      return DEFAULT_DIMENSIONS;
    }
  }

  /**
   * Get telemetry data
   */
  public getTelemetry(): Telemetry {
    return { ...this.telemetry };
  }

  /**
   * Reset telemetry data
   */
  public resetTelemetry(): void {
    this.telemetry = {
      totalAttempts: 0,
      successCount: 0,
      failureCount: 0,
      byType: {},
      lastResetTime: Date.now(),
    };
    
    this.saveTelemetry().catch(console.error);
  }

  /**
   * Clean the cache
   */
  public async cleanCache(): Promise<void> {
    await this.cacheManager.cleanCache();
  }
}

// Export singleton instance
export const enhancedImageService = EnhancedImageService.getInstance();

// Export convenience methods
export const loadImage = async (
  uri: string | null | undefined,
  options: {
    priority?: ImagePriority,
    forceReload?: boolean,
    progressCallback?: (progress: number) => void
  } = {}
): Promise<string> => {
  const result = await enhancedImageService.loadImage(uri, options);
  return result.success ? result.uri : '';
};

export const prefetchImages = async (
  uris: (string | null | undefined)[],
  priority: ImagePriority = ImagePriority.LOW
): Promise<void> => {
  return enhancedImageService.prefetchImages(uris, priority);
};

export const prefetchProfileImages = async (
  uris: (string | null | undefined)[]
): Promise<void> => {
  return enhancedImageService.prefetchImages(uris, ImagePriority.HIGH);
};

export const getImageDimensions = async (
  uri: string | null | undefined
): Promise<{ width: number; height: number }> => {
  return enhancedImageService.getImageDimensions(uri);
};

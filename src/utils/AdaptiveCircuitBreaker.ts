/**
 * AdaptiveCircuitBreaker.ts
 * 
 * A smart circuit breaker pattern implementation that adapts to failure patterns
 * and provides more flexible circuit breaking behavior.
 * 
 * Features:
 * - Dynamic thresholds based on failure patterns
 * - Pattern-specific circuit breaking 
 * - Partial open states (half-open)
 * - Self-healing capabilities
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ImageType } from './EnhancedImageService';

// Circuit breaker configuration
const CONFIG = {
  // Default failure threshold
  FAILURE_THRESHOLD: 5,
  // Success threshold to close circuit
  SUCCESS_THRESHOLD: 3,
  // Base reset time (milliseconds)
  BASE_RESET_TIME: 60000, // 1 minute
  // Maximum reset time (milliseconds)
  MAX_RESET_TIME: 3600000, // 1 hour
  // Storage key for circuit breaker state
  STORAGE_KEY: 'adaptive_circuit_breaker_state',
  // Expiry time for circuit breaker records (milliseconds)
  RECORD_EXPIRY: 24 * 60 * 60 * 1000, // 24 hours
};

// Circuit breaker states
type CircuitState = 'CLOSED' | 'HALF_OPEN' | 'OPEN';

// Record for a specific endpoint/pattern
interface CircuitRecord {
  state: CircuitState;
  failureCount: number;
  successCount: number;
  lastFailureTime: number;
  lastSuccessTime: number;
  resetTime: number;
  patternKey: string;
  uriPattern: string;
  history: {
    timestamp: number;
    success: boolean;
  }[];
}

// State of all circuit breakers
interface CircuitBreakerState {
  records: Record<string, CircuitRecord>;
  lastUpdated: number;
}

// Interface for image handlers
export interface ImageHandler {
  handleImage(uri: string, options?: any): Promise<any>;
}

/**
 * Adaptive Circuit Breaker Implementation
 */
export class AdaptiveCircuitBreaker {
  private state: CircuitBreakerState = {
    records: {},
    lastUpdated: Date.now(),
  };
  
  private handlers: Map<ImageType, ImageHandler> = new Map();
  private initialized: boolean = false;

  /**
   * Initialize circuit breaker
   */
  public async initialize(): Promise<void> {
    try {
      // Load state from storage
      const stored = await AsyncStorage.getItem(CONFIG.STORAGE_KEY);
      if (stored) {
        this.state = JSON.parse(stored);
      }
      
      // Clean up expired records
      this.cleanupExpiredRecords();
      
      this.initialized = true;
    } catch (error) {
      console.error('[AdaptiveCircuitBreaker] Initialization error:', error);
      // Initialize with defaults on error
      this.state = {
        records: {},
        lastUpdated: Date.now(),
      };
      this.initialized = true;
    }
  }

  /**
   * Register a handler for a specific image type
   */
  public registerHandler(type: ImageType, handler: ImageHandler): void {
    this.handlers.set(type, handler);
  }

  /**
   * Clean up expired circuit breaker records
   */
  private cleanupExpiredRecords(): void {
    const now = Date.now();
    const newRecords: Record<string, CircuitRecord> = {};
    
    for (const [key, record] of Object.entries(this.state.records)) {
      // Keep records that haven't expired yet
      if (now - Math.max(record.lastFailureTime, record.lastSuccessTime) < CONFIG.RECORD_EXPIRY) {
        // Reset long-open circuits to half-open
        if (record.state === 'OPEN' && 
            now - record.lastFailureTime > record.resetTime) {
          record.state = 'HALF_OPEN';
          record.successCount = 0;
        }
        
        newRecords[key] = record;
      }
    }
    
    this.state.records = newRecords;
    this.state.lastUpdated = now;
  }

  /**
   * Generate a key for a URI and type
   */
  private getKey(type: ImageType, uri: string): string {
    // Get domain from URL or use the type
    let domain = String(type);
    
    try {
      if (uri.startsWith('http')) {
        const url = new URL(uri);
        domain = url.hostname;
      } else if (uri.includes('/')) {
        // For paths, use the first segment
        domain = uri.split('/')[0];
      }
    } catch (e) {
      // If URL parsing fails, just use the type
    }
    
    return `${String(type)}:${domain}`;
  }

  /**
   * Get or create a circuit record
   */
  private getOrCreateRecord(type: ImageType, uri: string): CircuitRecord {
    const key = this.getKey(type, uri);
    let record = this.state.records[key];
    
    if (!record) {
      // Create a new record with default values
      record = {
        state: 'CLOSED',
        failureCount: 0,
        successCount: 0,
        lastFailureTime: 0,
        lastSuccessTime: 0,
        resetTime: CONFIG.BASE_RESET_TIME,
        patternKey: key,
        uriPattern: this.extractPattern(uri),
        history: [],
      };
      
      this.state.records[key] = record;
    }
    
    return record;
  }

  /**
   * Extract a pattern from a URI for better tracking
   */
  private extractPattern(uri: string): string {
    try {
      if (uri.startsWith('http')) {
        const url = new URL(uri);
        // Keep domain and first part of path
        const pathParts = url.pathname.split('/').filter(p => p);
        const firstPath = pathParts.length > 0 ? `/${pathParts[0]}` : '';
        return `${url.protocol}//${url.hostname}${firstPath}`;
      }
    } catch (e) {
      // Fallback for non-URLs or parsing errors
    }
    
    // For non-URLs, just use the first part of the path
    const parts = uri.split('/').filter(p => p);
    return parts.length > 0 ? parts[0] : uri;
  }

  /**
   * Save the current state to storage
   */
  private async saveState(): Promise<void> {
    try {
      this.state.lastUpdated = Date.now();
      await AsyncStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this.state));
    } catch (error) {
      console.error('[AdaptiveCircuitBreaker] Error saving state:', error);
    }
  }

  /**
   * Check if a circuit is open for a given type and URI
   */
  public isCircuitOpen(type: ImageType, uri: string): boolean {
    const key = this.getKey(type, uri);
    const record = this.state.records[key];
    
    if (!record) {
      return false; // No record means circuit is closed
    }
    
    // Open circuit check
    if (record.state === 'OPEN') {
      const now = Date.now();
      
      // Check if it's time to try again
      if (now - record.lastFailureTime > record.resetTime) {
        // Transition to half-open
        record.state = 'HALF_OPEN';
        record.successCount = 0;
        this.saveState().catch(console.error);
        return false; // Allow the request
      }
      
      return true; // Circuit is open, block the request
    }
    
    return false; // Circuit is closed or half-open
  }

  /**
   * Record a result for a circuit
   */
  public recordResult(type: ImageType, uri: string, success: boolean): void {
    const record = this.getOrCreateRecord(type, uri);
    const now = Date.now();
    
    // Add to history (max 10 entries)
    record.history.push({ timestamp: now, success });
    if (record.history.length > 10) {
      record.history.shift();
    }
    
    // Calculate success rate from history
    const recentSuccess = record.history.filter(h => h.success).length;
    const successRate = record.history.length > 0 ? recentSuccess / record.history.length : 0;
    
    if (success) {
      record.lastSuccessTime = now;
      
      // Handle success based on current state
      switch (record.state) {
        case 'CLOSED':
          // Reset failure count on success
          record.failureCount = Math.max(0, record.failureCount - 1);
          break;
          
        case 'HALF_OPEN':
          // Increment success count
          record.successCount++;
          
          // If enough consecutive successes, close the circuit
          if (record.successCount >= CONFIG.SUCCESS_THRESHOLD) {
            record.state = 'CLOSED';
            record.failureCount = 0;
            record.resetTime = CONFIG.BASE_RESET_TIME; // Reset the backoff
            console.log(`[AdaptiveCircuitBreaker] Circuit closed for ${record.patternKey}`);
          }
          break;
      }
    } else {
      // Handle failure
      record.lastFailureTime = now;
      record.failureCount++;
      
      // Adaptive threshold based on success rate
      const adaptiveThreshold = Math.max(
        2, // Minimum threshold
        Math.floor(CONFIG.FAILURE_THRESHOLD * (1 + successRate))
      );
      
      if (record.state !== 'OPEN' && record.failureCount >= adaptiveThreshold) {
        record.state = 'OPEN';
        
        // Use exponential backoff for reset time
        record.resetTime = Math.min(
          record.resetTime * 2,
          CONFIG.MAX_RESET_TIME
        );
        
        console.log(
          `[AdaptiveCircuitBreaker] Circuit opened for ${record.patternKey}. ` +
          `Reset in ${record.resetTime / 1000}s. Success rate: ${(successRate * 100).toFixed(1)}%`
        );
      }
    }
    
    // Save state in the background
    this.saveState().catch(console.error);
  }

  /**
   * Reset all circuit breakers
   */
  public resetAllCircuits(): void {
    this.state.records = {};
    this.state.lastUpdated = Date.now();
    this.saveState().catch(console.error);
  }

  /**
   * Get circuit breaker statistics
   */
  public getStats(): {
    totalCircuits: number;
    openCircuits: number;
    halfOpenCircuits: number;
    closedCircuits: number;
    byType: Record<string, {
      total: number;
      open: number;
      halfOpen: number;
      closed: number;
    }>;
  } {
    const stats = {
      totalCircuits: Object.keys(this.state.records).length,
      openCircuits: 0,
      halfOpenCircuits: 0,
      closedCircuits: 0,
      byType: {} as Record<string, {
        total: number;
        open: number;
        halfOpen: number;
        closed: number;
      }>,
    };
    
    for (const record of Object.values(this.state.records)) {
      // Count by state
      switch (record.state) {
        case 'OPEN': 
          stats.openCircuits++; 
          break;
        case 'HALF_OPEN': 
          stats.halfOpenCircuits++; 
          break;
        case 'CLOSED': 
          stats.closedCircuits++; 
          break;
      }
      
      // Group by pattern - carefully handle potential undefined
      const parts = record.patternKey.split(':');
      const typeKey = parts.length > 0 ? parts[0] : 'unknown';
      
      // Ensure the type key exists in our stats object
      if (!stats.byType[typeKey]) {
        stats.byType[typeKey] = {
          total: 0,
          open: 0,
          halfOpen: 0,
          closed: 0,
        };
      }
      
      // Now safely increment counters
      stats.byType[typeKey].total++;
      
      if (record.state === 'OPEN') {
        stats.byType[typeKey].open++;
      } else if (record.state === 'HALF_OPEN') {
        stats.byType[typeKey].halfOpen++;
      } else if (record.state === 'CLOSED') {
        stats.byType[typeKey].closed++;
      }
    }
    
    return stats;
  }
}

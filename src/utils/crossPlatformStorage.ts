import { Platform } from 'react-native';
// Dynamically require AsyncStorage only when not on web
// import AsyncStorage from '@react-native-async-storage/async-storage'; 

/**
 * Cross-platform storage utility that works in React Native and Web environments
 * This addresses the "getValueWithKeyAsync is not a function" error
 * by providing a consistent API regardless of platform
 */
class CrossPlatformStorage {
  // For compatibility with AsyncStorage
  static getValueWithKeyAsync = async (key: string, subKey: string): Promise<any> => {
    console.log(`[CrossPlatformStorage.static] Getting value with key: ${key}.${subKey}`);
    try {
      const store = new CrossPlatformStorage();
      return await store.getValueWithKeyAsync(key, subKey);
    } catch (error) {
      console.error(`[CrossPlatformStorage.static] Error in getValueWithKeyAsync:`, error);
      return null;
    }
  }

  /**
   * Get an item from storage
   * @param key - The key to retrieve
   * @returns A promise that resolves with the value or null if not found
   */
  async getItem(key: string): Promise<string | null> {
    try {
      // Check for web platform AND existence of localStorage
      if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
        return localStorage.getItem(key);
      }
      // Fallback to AsyncStorage for native or environments without localStorage
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      return await AsyncStorage.getItem(key);
    } catch (error) {
      console.error(`[CrossPlatformStorage] Error getting item ${key}:`, error);
      return null;
    }
  }

  /**
   * Set an item in storage
   * @param key - The key to store
   * @param value - The value to store
   * @returns A promise that resolves when the item is stored
   */
  async setItem(key: string, value: string): Promise<void> {
    try {
      // Check for web platform AND existence of localStorage
      if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
        return;
      }
      // Fallback to AsyncStorage for native or environments without localStorage
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(key, value);
    } catch (error) {
      console.error(`[CrossPlatformStorage] Error setting item ${key}:`, error);
    }
  }

  /**
   * Remove an item from storage
   * @param key - The key to remove
   * @returns A promise that resolves when the item is removed
   */
  async removeItem(key: string): Promise<void> {
    try {
      // Check for web platform AND existence of localStorage
      if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
        return;
      }
      // Fallback to AsyncStorage for native or environments without localStorage
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error(`[CrossPlatformStorage] Error removing item ${key}:`, error);
    }
  }

  /**
   * Get a value from a stored object using a key path
   * Addresses the specific "getValueWithKeyAsync" error
   * @param storeKey - The primary storage key
   * @param objectKey - The key within the stored JSON object
   * @returns A promise that resolves with the value or null
   */
  async getValueWithKeyAsync(storeKey: string, objectKey: string): Promise<any> {
    try {
      const storedData = await this.getItem(storeKey);
      if (!storedData) return null;
      
      const parsedData = JSON.parse(storedData);
      return parsedData[objectKey] ?? null;
    } catch (error) {
      console.error(`[CrossPlatformStorage] Error getting value with key ${storeKey}.${objectKey}:`, error);
      return null;
    }
  }

  /**
   * Set a value in a stored object using a key path
   * @param storeKey - The primary storage key
   * @param objectKey - The key within the stored JSON object
   * @param value - The value to set
   * @returns A promise that resolves when the value is set
   */
  async setValueWithKeyAsync(storeKey: string, objectKey: string, value: any): Promise<void> {
    try {
      // First get existing data if any
      const storedData = await this.getItem(storeKey);
      const parsedData = storedData ? JSON.parse(storedData) : {};
      
      // Update the value
      parsedData[objectKey] = value;
      
      // Store the updated object
      await this.setItem(storeKey, JSON.stringify(parsedData));
    } catch (error) {
      console.error(`[CrossPlatformStorage] Error setting value with key ${storeKey}.${objectKey}:`, error);
    }
  }

  /**
   * Get all keys known to the app.
   * NOTE: On web (localStorage), this only returns keys set by this app.
   * @returns A promise that resolves with an array of keys
   */
  async getAllKeys(): Promise<string[]> {
    try {
      if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
        // localStorage doesn't have a built-in getAllKeys for *all* origins,
        // so we return keys known to this specific instance/domain.
        return Object.keys(localStorage);
      }
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      return await AsyncStorage.getAllKeys();
    } catch (error) {
      console.error(`[CrossPlatformStorage] Error getting all keys:`, error);
      return [];
    }
  }

  /**
   * Fetches multiple key-value pairs for the given array of keys.
   * @param keys Array of keys to fetch.
   * @returns A promise that resolves with an array of [key, value] pairs or null on error
   */
  async multiGet(keys: string[]): Promise<[string, string | null][] | null> {
     try {
       if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
         return keys.map(key => [key, localStorage.getItem(key)]);
       }
       const AsyncStorage = require('@react-native-async-storage/async-storage').default;
       // AsyncStorage.multiGet returns [string, string | null][]
       return await AsyncStorage.multiGet(keys);
     } catch (error) {
       console.error(`[CrossPlatformStorage] Error in multiGet:`, error);
       return null; // Indicate error
     }
   }

  /**
   * Removes multiple key-value pairs for the given array of keys.
   * @param keys Array of keys to remove.
   * @returns A promise that resolves when the items are removed
   */
  async multiRemove(keys: string[]): Promise<void> {
    try {
      if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
        keys.forEach(key => localStorage.removeItem(key));
        return;
      }
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.multiRemove(keys);
    } catch (error) {
      console.error(`[CrossPlatformStorage] Error in multiRemove:`, error);
    }
  }


  /**
   * Check if the storage is supported in the current environment
   * @returns Whether storage is available
   */
  isAvailable(): boolean {
    if (Platform.OS === 'web') {
      try {
        const testKey = '__storage_test__';
        localStorage.setItem(testKey, testKey);
        localStorage.removeItem(testKey);
        return true;
      } catch (e) {
        return false;
      }
    }
    return true; // AsyncStorage is always available in React Native
  }
}

// Export a singleton instance
export const storage = new CrossPlatformStorage();

// Default export removed to simplify module structure and potentially resolve initialization issues.
// Consumers (supabaseClient, authService) should use the named 'storage' export.

import AsyncStorage from '@react-native-async-storage/async-storage';
import encryptionService from '../services/EncryptionService';

/**
 * Prefix for keys that contain encrypted values
 * Used to identify which values need decryption
 */
const SECURE_KEY_PREFIX = 'secure_';

/**
 * Check if a key is meant to be stored securely
 */
function isSecureKey(key: string): boolean {
  return key.startsWith(SECURE_KEY_PREFIX);
}

/**
 * Convert a regular key to a secure key
 */
function toSecureKey(key: string): string {
  return key.startsWith(SECURE_KEY_PREFIX) ? key : `${SECURE_KEY_PREFIX}${key}`;
}

/**
 * Securely store a string value
 * Encrypts the value before storage
 */
export async function setSecureItem(key: string, value: string): Promise<void> {
  const secureKey = toSecureKey(key);
  
  try {
    // Encrypt the value
    const encryptedValue = await encryptionService.encrypt(value);
    
    // Store in AsyncStorage
    await AsyncStorage.setItem(secureKey, encryptedValue);
  } catch (error) {
    console.error(`Failed to securely store item: ${key}`, error);
    throw error;
  }
}

/**
 * Retrieve and decrypt a secure value
 * Returns null if the key doesn't exist
 */
export async function getSecureItem(key: string): Promise<string | null> {
  const secureKey = toSecureKey(key);
  
  try {
    // Get from AsyncStorage
    const encryptedValue = await AsyncStorage.getItem(secureKey);
    if (!encryptedValue) return null;
    
    // Decrypt the value
    return await encryptionService.decrypt(encryptedValue);
  } catch (error) {
    console.error(`Failed to retrieve secure item: ${key}`, error);
    // Return null instead of throwing to match AsyncStorage behavior
    return null;
  }
}

/**
 * Set a JSON object securely
 * Stringifies and encrypts the object
 */
export async function setSecureObject<T>(key: string, value: T): Promise<void> {
  try {
    // Convert to JSON string
    const jsonString = JSON.stringify(value);
    
    // Store encrypted
    await setSecureItem(key, jsonString);
  } catch (error) {
    console.error(`Failed to store secure object: ${key}`, error);
    throw error;
  }
}

/**
 * Get and parse a JSON object that was stored securely
 */
export async function getSecureObject<T>(key: string): Promise<T | null> {
  try {
    // Get the secure item
    const jsonString = await getSecureItem(key);
    if (!jsonString) return null;
    
    // Parse JSON
    return JSON.parse(jsonString) as T;
  } catch (error) {
    console.error(`Failed to retrieve or parse secure object: ${key}`, error);
    return null;
  }
}

/**
 * Remove a secure item from storage
 */
export async function removeSecureItem(key: string): Promise<void> {
  const secureKey = toSecureKey(key);
  return AsyncStorage.removeItem(secureKey);
}

/**
 * Get all secure keys in storage
 */
export async function getAllSecureKeys(): Promise<string[]> {
  const allKeys = await AsyncStorage.getAllKeys();
  return allKeys.filter(isSecureKey);
}

/**
 * Clear all secure items from storage
 */
export async function clearSecureStorage(): Promise<void> {
  const secureKeys = await getAllSecureKeys();
  return AsyncStorage.multiRemove(secureKeys);
}

/**
 * Get multiple secure items at once
 */
export async function multiGetSecureItems(keys: string[]): Promise<Array<[string, string | null]>> {
  const secureKeys = keys.map(toSecureKey);
  const results = await AsyncStorage.multiGet(secureKeys);
  
  // Decrypt each value
  const decryptedResults: Array<[string, string | null]> = [];
  
  for (const [secureKey, encryptedValue] of results) {
    const originalKey = secureKey.replace(SECURE_KEY_PREFIX, '');
    
    if (!encryptedValue) {
      decryptedResults.push([originalKey, null]);
      continue;
    }
    
    try {
      const decryptedValue = await encryptionService.decrypt(encryptedValue);
      decryptedResults.push([originalKey, decryptedValue]);
    } catch (error) {
      console.error(`Failed to decrypt item: ${originalKey}`, error);
      decryptedResults.push([originalKey, null]);
    }
  }
  
  return decryptedResults;
}

/**
 * Set multiple secure items at once
 */
export async function multiSetSecureItems(keyValuePairs: Array<[string, string]>): Promise<void> {
  const secureKeyValuePairs: Array<[string, string]> = [];
  
  for (const [key, value] of keyValuePairs) {
    const secureKey = toSecureKey(key);
    const encryptedValue = await encryptionService.encrypt(value);
    secureKeyValuePairs.push([secureKey, encryptedValue]);
  }
  
  return AsyncStorage.multiSet(secureKeyValuePairs);
}

// Export a simple API that mirrors AsyncStorage
export default {
  setItem: setSecureItem,
  getItem: getSecureItem,
  removeItem: removeSecureItem,
  getAllKeys: getAllSecureKeys,
  clear: clearSecureStorage,
  multiGet: multiGetSecureItems,
  multiSet: multiSetSecureItems,
  // Add object helpers
  setObject: setSecureObject,
  getObject: getSecureObject,
};

import * as CryptoJS from 'crypto-js';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

/**
 * Service for handling AES-256 encryption and decryption
 * with a focus on memory security and safe handling of sensitive data
 */
class EncryptionService {
  private static instance: EncryptionService;
  private encryptionKey: string | null = null;
  private readonly KEY_STORAGE_ID = 'vestige_encryption_key';
  private readonly IV_LENGTH = 16; // 16 bytes = 128 bits for AES
  
  private constructor() {}
  
  /**
   * Get the singleton instance
   */
  static getInstance(): EncryptionService {
    if (!EncryptionService.instance) {
      EncryptionService.instance = new EncryptionService();
    }
    return EncryptionService.instance;
  }
  
  /**
   * Initialize the encryption service
   * Loads or generates an encryption key
   */
  async initialize(): Promise<void> {
    // Try to load existing key
    this.encryptionKey = await this.loadKey();
    
    // Generate a new key if none exists
    if (!this.encryptionKey) {
      this.encryptionKey = await this.generateKey();
      await this.saveKey(this.encryptionKey);
    }
  }
  
  /**
   * Generate a secure random key for AES-256
   * @returns A hex string representing 32 bytes (256 bits)
   */
  private async generateKey(): Promise<string> {
    const randomBytes = await Crypto.getRandomBytesAsync(32); // 32 bytes = 256 bits
    return Array.from(new Uint8Array(randomBytes))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
  
  /**
   * Generate a random initialization vector
   * @returns A hex string representing 16 bytes (128 bits)
   */
  private async generateIV(): Promise<string> {
    const randomBytes = await Crypto.getRandomBytesAsync(this.IV_LENGTH);
    return Array.from(new Uint8Array(randomBytes))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
  
  /**
   * Save the encryption key to secure storage
   */
  private async saveKey(key: string): Promise<void> {
    await SecureStore.setItemAsync(this.KEY_STORAGE_ID, key);
  }
  
  /**
   * Load the encryption key from secure storage
   */
  private async loadKey(): Promise<string | null> {
    return await SecureStore.getItemAsync(this.KEY_STORAGE_ID);
  }
  
  /**
   * Encrypt data using AES-256-CBC with a random IV
   * @param data The string data to encrypt
   * @returns The encrypted data as a string (IV + ciphertext)
   */
  async encrypt(data: string): Promise<string> {
    if (!this.encryptionKey) await this.initialize();
    
    // Generate a new random IV for each encryption
    const iv = await this.generateIV();
    const ivWordArray = CryptoJS.enc.Hex.parse(iv);
    
    // Encrypt the data
    const encrypted = CryptoJS.AES.encrypt(
      data, 
      CryptoJS.enc.Hex.parse(this.encryptionKey!),
      { 
        iv: ivWordArray,
        padding: CryptoJS.pad.Pkcs7,
        mode: CryptoJS.mode.CBC
      }
    );
    
    // Combine IV and ciphertext, so we can extract the IV during decryption
    return iv + encrypted.toString();
  }
  
  /**
   * Decrypt AES-256 encrypted data
   * @param encryptedData The encrypted data (IV + ciphertext)
   * @returns The decrypted string
   */
  async decrypt(encryptedData: string): Promise<string> {
    if (!this.encryptionKey) await this.initialize();
    
    try {
      // Extract the IV (first 32 hex chars = 16 bytes)
      const iv = encryptedData.substring(0, 32);
      const ciphertext = encryptedData.substring(32);
      
      // Decrypt the data
      const decrypted = CryptoJS.AES.decrypt(
        ciphertext,
        CryptoJS.enc.Hex.parse(this.encryptionKey!),
        {
          iv: CryptoJS.enc.Hex.parse(iv),
          padding: CryptoJS.pad.Pkcs7,
          mode: CryptoJS.mode.CBC
        }
      );
      
      return decrypted.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      console.error('Decryption failed:', error);
      throw new Error('Failed to decrypt data');
    }
  }
  
  /**
   * Encrypt an object by converting to JSON first
   * @param obj Any JSON-serializable object
   * @returns The encrypted string
   */
  async encryptObject<T>(obj: T): Promise<string> {
    const jsonString = JSON.stringify(obj);
    return this.encrypt(jsonString);
  }
  
  /**
   * Decrypt a string to an object
   * @param encryptedData The encrypted string
   * @returns The decrypted object
   */
  async decryptObject<T>(encryptedData: string): Promise<T> {
    const jsonString = await this.decrypt(encryptedData);
    return JSON.parse(jsonString) as T;
  }
  
  /**
   * Encrypt with memory cleanup to securely handle the plaintext
   * @param data The string to encrypt
   * @returns The encrypted string
   */
  async encryptWithCleanup(data: string): Promise<string> {
    let dataRef = { value: data };
    let resultRef = { value: null as string | null };
    
    try {
      resultRef.value = await this.encrypt(dataRef.value);
      return resultRef.value;
    } finally {
      // Clear the original data from memory
      this.clearSensitiveData(dataRef);
    }
  }
  
  /**
   * Clear sensitive data from memory
   * Best-effort approach within JavaScript limitations
   * @param varRef Object reference containing the value to clear
   */
  clearSensitiveData(varRef: { value?: any }): void {
    if (!varRef.value) return;
    
    // Overwrite with zeros if it's a string
    if (typeof varRef.value === 'string') {
      const length = varRef.value.length;
      varRef.value = '\0'.repeat(length);
    } 
    // Handle typed arrays directly
    else if (varRef.value instanceof Uint8Array) {
      varRef.value.fill(0);
    }
    // Handle Array objects
    else if (Array.isArray(varRef.value)) {
      for (let i = 0; i < varRef.value.length; i++) {
        this.clearSensitiveData({ value: varRef.value[i] });
        varRef.value[i] = null;
      }
    }
    // Handle objects recursively
    else if (typeof varRef.value === 'object' && varRef.value !== null) {
      Object.keys(varRef.value).forEach(key => {
        this.clearSensitiveData({ value: varRef.value[key] });
        delete varRef.value[key];
      });
    }
    
    // Finally set to null to help garbage collection
    varRef.value = null;
  }
  
  /**
   * Change the encryption key
   * Will re-encrypt any provided data with the new key
   * @param dataToMigrate Optional object mapping storage keys to data that needs re-encryption
   * @returns Migrated data if dataToMigrate was provided, otherwise void
   */
  async rotateEncryptionKey(dataToMigrate?: Record<string, string>): Promise<Record<string, string> | void> {
    // Generate a new key
    const newKey = await this.generateKey();
    const oldKey = this.encryptionKey;
    
    // Temporarily use the new key
    this.encryptionKey = newKey;
    
    // Re-encrypt data if provided
    if (dataToMigrate && oldKey) {
      // Switch back to old key to decrypt
      this.encryptionKey = oldKey;
      
      // Decrypt all data
      const decryptedData: Record<string, string> = {};
      for (const [key, value] of Object.entries(dataToMigrate)) {
        try {
          decryptedData[key] = await this.decrypt(value);
        } catch (e) {
          console.error(`Failed to decrypt item: ${key}`, e);
        }
      }
      
      // Switch to new key to encrypt
      this.encryptionKey = newKey;
      
      // Re-encrypt all data
      const migratedData: Record<string, string> = {};
      for (const [key, value] of Object.entries(decryptedData)) {
        try {
          migratedData[key] = await this.encrypt(value);
        } catch (e) {
          console.error(`Failed to re-encrypt item: ${key}`, e);
        }
        
        // Clear the decrypted data
        this.clearSensitiveData({ value: decryptedData[key] });
      }
      
      // Clear the entire object
      this.clearSensitiveData({ value: decryptedData });
      
      // Return migrated data
      return migratedData;
    }
    
    // Save the new key
    await this.saveKey(newKey);
  }
}

export default EncryptionService.getInstance();

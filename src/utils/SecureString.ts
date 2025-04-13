import encryptionService from '../services/EncryptionService';

/**
 * A class to securely handle sensitive string data with memory cleanup
 * Provides methods to safely use and dispose of sensitive strings
 */
export class SecureString {
  private value: string;
  private isCleared: boolean = false;

  /**
   * Create a SecureString instance
   * @param value The sensitive string to wrap
   */
  constructor(value: string) {
    this.value = value;
  }
  
  /**
   * Get the wrapped value (only if not cleared)
   * @returns The original string value
   * @throws Error if the string has been cleared
   */
  getValue(): string {
    if (this.isCleared) {
      throw new Error('Attempted to access cleared SecureString');
    }
    return this.value;
  }
  
  /**
   * Clear the string from memory
   * This is a best-effort approach due to JavaScript limitations
   */
  clear(): void {
    if (!this.isCleared) {
      // Overwrite the internal string with zeros
      const zeros = '\0'.repeat(this.value.length);
      this.value = zeros;
      this.isCleared = true;
    }
  }
  
  /**
   * Use the string once and then clear it
   * @param callback Function that uses the string value
   * @returns The result of the callback
   */
  useOnce<T>(callback: (value: string) => T): T {
    try {
      return callback(this.getValue());
    } finally {
      this.clear();
    }
  }
  
  /**
   * Use the string asynchronously and then clear it
   * @param callback Async function that uses the string value
   * @returns Promise resolving to the result of the callback
   */
  async useOnceAsync<T>(callback: (value: string) => Promise<T>): Promise<T> {
    try {
      return await callback(this.getValue());
    } finally {
      this.clear();
    }
  }
  
  /**
   * Encrypt the secure string and clear the original
   * @returns Promise resolving to the encrypted string
   */
  async encrypt(): Promise<string> {
    return this.useOnceAsync(async (value) => {
      return await encryptionService.encrypt(value);
    });
  }
  
  /**
   * Factory method to create from sensitive data
   * @param value The sensitive string
   * @returns A new SecureString instance
   */
  static fromSensitive(value: string): SecureString {
    return new SecureString(value);
  }
  
  /**
   * Create a SecureString from an encrypted string
   * @param encryptedValue The encrypted string
   * @returns Promise resolving to a new SecureString
   */
  static async fromEncrypted(encryptedValue: string): Promise<SecureString> {
    const decrypted = await encryptionService.decrypt(encryptedValue);
    return new SecureString(decrypted);
  }
  
  /**
   * Compare two SecureStrings securely (without exposing values)
   * @param other Another SecureString to compare with
   * @returns True if the values match
   */
  equals(other: SecureString): boolean {
    if (this.isCleared || other.isCleared) {
      return false;
    }
    
    // Constant-time comparison to prevent timing attacks
    const a = this.value;
    const b = other.value;
    
    if (a.length !== b.length) {
      return false;
    }
    
    let result = 0;
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    
    return result === 0;
  }
}

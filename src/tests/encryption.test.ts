import encryptionService from '../services/EncryptionService';
import { SecureString } from '../utils/SecureString';
import SecureStorage from '../utils/SecureStorage';

/**
 * This file contains tests to verify AES-256 encryption functionality.
 * Run these tests to ensure the encryption implementation is working correctly.
 * 
 * In a real application, you would use a testing framework like Jest,
 * but this simple test can be run directly with Node.js.
 */

/**
 * Simple testing utility to validate test cases
 */
class TestRunner {
  private passed = 0;
  private failed = 0;
  private testCases: Array<{name: string, fn: () => Promise<boolean>}> = [];
  
  addTest(name: string, fn: () => Promise<boolean>) {
    this.testCases.push({ name, fn });
  }
  
  async runTests() {
    console.log('\n===== AES-256 Encryption Tests =====\n');
    
    for (const test of this.testCases) {
      try {
        console.log(`Running test: ${test.name}`);
        const result = await test.fn();
        if (result) {
          console.log(`✅ PASSED: ${test.name}\n`);
          this.passed++;
        } else {
          console.log(`❌ FAILED: ${test.name}\n`);
          this.failed++;
        }
      } catch (error) {
        console.error(`❌ ERROR in test "${test.name}":`, error);
        this.failed++;
      }
    }
    
    console.log('===== Test Results =====');
    console.log(`Total: ${this.testCases.length}`);
    console.log(`Passed: ${this.passed}`);
    console.log(`Failed: ${this.failed}`);
    console.log('=========================');
    
    return this.failed === 0;
  }
}

/**
 * Run the encryption tests
 */
async function runEncryptionTests() {
  const tester = new TestRunner();
  
  // Initialize EncryptionService
  await encryptionService.initialize();
  
  // Test 1: Basic encryption and decryption
  tester.addTest('Basic encryption/decryption', async () => {
    const originalText = 'This is a test of AES-256 encryption!';
    const encrypted = await encryptionService.encrypt(originalText);
    const decrypted = await encryptionService.decrypt(encrypted);
    
    console.log(`Original: ${originalText}`);
    console.log(`Encrypted: ${encrypted}`);
    console.log(`Decrypted: ${decrypted}`);
    
    return originalText === decrypted;
  });
  
  // Test 2: Object encryption and decryption
  tester.addTest('Object encryption/decryption', async () => {
    const originalObject = {
      userId: 12345,
      roles: ['admin', 'user'],
      permissions: {
        read: true,
        write: true,
        delete: false
      },
      timestamp: new Date().toISOString()
    };
    
    const encrypted = await encryptionService.encryptObject(originalObject);
    const decrypted = await encryptionService.decryptObject(encrypted);
    
    console.log('Original Object:', originalObject);
    console.log('Decrypted Object:', decrypted);
    
    // Compare stringified versions for deep equality
    return JSON.stringify(originalObject) === JSON.stringify(decrypted);
  });
  
  // Test 3: Secure String class
  tester.addTest('SecureString functionality', async () => {
    const sensitiveData = 'my-super-secret-password-123!';
    const secureString = SecureString.fromSensitive(sensitiveData);
    
    // Test getValue
    const value = secureString.getValue();
    if (value !== sensitiveData) {
      console.log('getValue failed');
      return false;
    }
    
    // Test useOnce
    const firstThreeChars = secureString.useOnce(str => str.substring(0, 3));
    if (firstThreeChars !== sensitiveData.substring(0, 3)) {
      console.log('useOnce failed');
      return false;
    }
    
    // Verify string is cleared after useOnce
    try {
      secureString.getValue();
      console.log('String should be cleared after useOnce');
      return false;
    } catch (e) {
      // Expected error when accessing cleared string
      console.log('Correctly threw error when accessing cleared string');
    }
    
    return true;
  });
  
  // Test 4: Memory cleanup
  tester.addTest('Memory cleanup', async () => {
    // Create an object with sensitive data
    const sensitiveObject = {
      password: 'top-secret-123',
      apiKey: 'abcdef123456',
      innerObject: {
        token: 'jwt-token-here'
      }
    };
    
    // Wrap in object with value property for clearSensitiveData
    const wrapper = { value: sensitiveObject };
    
    // Clear the data
    encryptionService.clearSensitiveData(wrapper);
    
    // Verify all properties are cleared
    if (wrapper.value !== null) {
      console.log('Object was not set to null');
      return false;
    }
    
    return true;
  });
  
  // Test 5: SecureStorage
  tester.addTest('SecureStorage', async () => {
    const key = 'test_secure_key';
    const value = 'test_secure_value_123';
    
    // Store a value securely
    await SecureStorage.setItem(key, value);
    
    // Retrieve the value
    const retrieved = await SecureStorage.getItem(key);
    
    // Clean up
    await SecureStorage.removeItem(key);
    
    // Verify value was correctly stored and retrieved
    return retrieved === value;
  });
  
  // Test 6: Different data types
  tester.addTest('Encrypt different data types', async () => {
    // Test with a long string
    const longString = 'a'.repeat(10000);
    const encryptedLong = await encryptionService.encrypt(longString);
    const decryptedLong = await encryptionService.decrypt(encryptedLong);
    
    if (longString !== decryptedLong) {
      console.log('Long string test failed');
      return false;
    }
    
    // Test with special characters
    const specialChars = '!@#$%^&*()_+{}|:"<>?`~[]\\;\',./©®™℠♠♣♥♦¿¡åçéñøü';
    const encryptedSpecial = await encryptionService.encrypt(specialChars);
    const decryptedSpecial = await encryptionService.decrypt(encryptedSpecial);
    
    if (specialChars !== decryptedSpecial) {
      console.log('Special characters test failed');
      return false;
    }
    
    // Test with emoji
    const emoji = '😀🙌🏻👋🎉👨‍👩‍👧‍👦🌍🌈';
    const encryptedEmoji = await encryptionService.encrypt(emoji);
    const decryptedEmoji = await encryptionService.decrypt(encryptedEmoji);
    
    if (emoji !== decryptedEmoji) {
      console.log('Emoji test failed');
      return false;
    }
    
    return true;
  });
  
  return tester.runTests();
}

// When this file is run directly (e.g., with Node.js)
if (typeof require !== 'undefined' && require.main === module) {
  runEncryptionTests().then(success => {
    if (!success) {
      process.exit(1);
    }
  });
}

export { runEncryptionTests };

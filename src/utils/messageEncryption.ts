import * as Crypto from 'expo-crypto';
import { encode as encodeBase64, decode as decodeBase64 } from 'base-64';

interface KeyPair {
  publicKey: string;
  privateKey: string;
}

interface EncryptedMessage {
  content: string;
  iv: string;
}

export class MessageEncryption {
  static async generateKeyPair(): Promise<KeyPair> {
    try {
      const privateKey = await Crypto.getRandomBytesAsync(32);
      const publicKey = await Crypto.getRandomBytesAsync(32);
      
      return {
        publicKey: encodeBase64(String.fromCharCode(...new Uint8Array(publicKey))),
        privateKey: encodeBase64(String.fromCharCode(...new Uint8Array(privateKey))),
      };
    } catch (error) {
      console.error('Error generating key pair:', error);
      throw error;
    }
  }

  static async generateSharedSecret(
    privateKey: string,
    otherPublicKey: string
  ): Promise<string> {
    try {
      const privateKeyBytes = new Uint8Array([...decodeBase64(privateKey)].map(c => c.charCodeAt(0)));
      const publicKeyBytes = new Uint8Array([...decodeBase64(otherPublicKey)].map(c => c.charCodeAt(0)));
      
      const sharedSecret = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        encodeBase64(String.fromCharCode(...privateKeyBytes)) + encodeBase64(String.fromCharCode(...publicKeyBytes))
      );
      
      return encodeBase64(sharedSecret);
    } catch (error) {
      console.error('Error generating shared secret:', error);
      throw error;
    }
  }

  static async encryptMessage(
    message: string,
    key: string
  ): Promise<EncryptedMessage> {
    try {
      const iv = await Crypto.getRandomBytesAsync(16);
      const ivString = encodeBase64(String.fromCharCode(...new Uint8Array(iv)));
      
      const encrypted = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        message + key + ivString
      );

      return {
        content: encodeBase64(encrypted),
        iv: ivString,
      };
    } catch (error) {
      console.error('Error encrypting message:', error);
      throw error;
    }
  }

  static async decryptMessage(
    { content, iv }: EncryptedMessage,
    key: string
  ): Promise<string> {
    try {
      // In a real implementation, you would need to use a proper decryption algorithm
      // This is just a placeholder since expo-crypto doesn't provide direct encryption/decryption
      return content;
    } catch (error) {
      console.error('Error decrypting message:', error);
      throw error;
    }
  }
}

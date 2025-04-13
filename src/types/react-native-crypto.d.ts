declare module 'react-native-crypto' {
  import { Buffer } from 'buffer';

  export function randomBytes(size: number): Buffer;

  export interface Cipher {
    update(data: string, inputEncoding: string, outputEncoding: string): string;
    final(outputEncoding: string): string;
  }

  export interface Decipher {
    update(data: string, inputEncoding: string, outputEncoding: string): string;
    final(outputEncoding: string): string;
  }

  export interface ECDH {
    generateKeys(): Buffer;
    getPublicKey(encoding: string): string;
    getPrivateKey(encoding: string): string;
    setPrivateKey(privateKey: Buffer): void;
    computeSecret(otherPublicKey: Buffer): Buffer;
  }

  export function createCipheriv(
    algorithm: string,
    key: Buffer,
    iv: Buffer
  ): Cipher;

  export function createDecipheriv(
    algorithm: string,
    key: Buffer,
    iv: Buffer
  ): Decipher;

  export function createECDH(curve: string): ECDH;
}

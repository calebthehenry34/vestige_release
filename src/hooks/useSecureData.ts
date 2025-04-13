import { useEffect, useRef, useState, useCallback } from 'react';
import encryptionService from '../services/EncryptionService';
import { SecureString } from '../utils/SecureString';

/**
 * Hook for managing sensitive data in React components
 * Automatically cleans up data when component unmounts
 */
export function useSecureData<T>(initialValue: T | null = null): {
  data: T | null;
  setData: (newValue: T | null) => void;
  clearData: () => void;
  isCleared: boolean;
} {
  const dataRef = useRef<T | null>(initialValue);
  const [isCleared, setIsCleared] = useState(false);
  
  /**
   * Clear the sensitive data from memory
   */
  const clearData = useCallback(() => {
    if (dataRef.current) {
      // Handle SecureString instances directly
      if (dataRef.current instanceof SecureString) {
        (dataRef.current as SecureString).clear();
      } 
      // Handle other data by wrapping it for clearSensitiveData
      else {
        encryptionService.clearSensitiveData({ value: dataRef.current });
      }
      
      // Set to null after clearing
      dataRef.current = null;
      setIsCleared(true);
    }
  }, []);
  
  /**
   * Update the data reference
   */
  const setData = useCallback((newValue: T | null) => {
    dataRef.current = newValue;
    setIsCleared(false);
  }, []);
  
  // Clear sensitive data when component unmounts
  useEffect(() => {
    // Return cleanup function
    return () => {
      clearData();
    };
  }, [clearData]);
  
  return {
    get data() { return dataRef.current; },
    setData,
    clearData,
    isCleared
  };
}

/**
 * Hook specifically for managing SecureString data
 * Provides typed methods for working with SecureString
 */
export function useSecureString(initialValue?: string): {
  secureString: SecureString | null;
  setString: (value: string) => void;
  clearString: () => void;
  isCleared: boolean;
  useOnce: <T>(callback: (value: string) => T) => T | null;
} {
  const initialSecureString = initialValue 
    ? SecureString.fromSensitive(initialValue) 
    : null;
    
  const { 
    data: secureString, 
    setData, 
    clearData, 
    isCleared 
  } = useSecureData<SecureString>(initialSecureString);
  
  /**
   * Set a new string value (creates a new SecureString)
   */
  const setString = useCallback((value: string) => {
    setData(SecureString.fromSensitive(value));
  }, [setData]);
  
  /**
   * Use the string once with a callback, then optionally clear it
   */
  const useOnce = useCallback(<T>(callback: (value: string) => T, autoClear = false): T | null => {
    if (!secureString) return null;
    
    try {
      return secureString.useOnce(callback);
    } finally {
      if (autoClear) {
        clearData();
      }
    }
  }, [secureString, clearData]);
  
  return {
    secureString,
    setString,
    clearString: clearData,
    isCleared,
    useOnce
  };
}

/**
 * Hook for applying timeouts to automatically clear sensitive data
 */
export function useSecureTimeout(clearCallback: () => void, timeoutMs = 300000): void {
  useEffect(() => {
    const timer = setTimeout(() => {
      clearCallback();
    }, timeoutMs);
    
    return () => clearTimeout(timer);
  }, [clearCallback, timeoutMs]);
}

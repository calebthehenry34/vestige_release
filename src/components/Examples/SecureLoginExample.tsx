import React, { useState, useEffect } from 'react';
import { View, TextInput, Button, Text, StyleSheet, Platform, AppState, AppStateStatus } from 'react-native';
import { useSecureString, useSecureData, useSecureTimeout } from '../../hooks/useSecureData';
import { SecureString } from '../../utils/SecureString';
import encryptionService from '../../services/EncryptionService';
import SecureStorage from '../../utils/SecureStorage';

/**
 * Example component demonstrating secure handling of sensitive data
 * This shows how to use the encryption utilities in a login form scenario
 */
const SecureLoginExample = () => {
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [inactiveTime, setInactiveTime] = useState(0);
  
  // Use secure hooks for password and token
  const { 
    secureString: password,
    setString: setPassword,
    clearString: clearPassword,
    isCleared: isPasswordCleared 
  } = useSecureString();
  
  const {
    data: authToken,
    setData: setAuthToken,
    clearData: clearAuthToken
  } = useSecureData<SecureString>();
  
  // Set up app state monitoring for background state
  useEffect(() => {
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    
    // Clean up listener
    return () => {
      subscription.remove();
    };
  }, []);
  
  // Clear sensitive data when app goes to background
  const handleAppStateChange = (nextAppState: AppStateStatus) => {
    if (nextAppState === 'background' || nextAppState === 'inactive') {
      console.log('App going to background, clearing sensitive data');
      clearPassword();
      clearAuthToken();
      setStatusMessage('Session ended due to app moving to background');
    }
  };
  
  // Set up auto-timeout for 5 minutes (300000ms)
  useSecureTimeout(() => {
    clearPassword();
    clearAuthToken();
    setStatusMessage('Session timed out due to inactivity');
  }, 300000);
  
  // Simulate a login API call
  const handleLogin = async () => {
    if (!password) {
      setStatusMessage('Please enter password');
      return;
    }
    
    try {
      setStatusMessage('Logging in...');
      
      // Simulate API call - use password securely with useOnceAsync
      // In a real app, this would be an actual API call
      const response = await simulateApiLogin(username, password);
      
      // Store the auth token securely
      const secureToken = SecureString.fromSensitive(response.token);
      setAuthToken(secureToken);
      
      // Store the token in SecureStorage for persistent sessions
      await SecureStorage.setItem('auth_token', response.token);
      
      setStatusMessage('Logged in successfully!');
      
      // Clear password from memory after successful login
      clearPassword();
    } catch (error) {
      setStatusMessage(`Login failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };
  
  // Simulate logging out
  const handleLogout = async () => {
    try {
      if (authToken) {
        // Use the token safely with useOnce
        if (authToken instanceof SecureString) {
          authToken.useOnce(token => {
            // In real app: call logout API with token
            console.log(`Logging out with token: ${token.substring(0, 3)}...`);
          });
        }
        
        // Clear token from SecureStorage
        await SecureStorage.removeItem('auth_token');
      }
      
      // Clear sensitive data from memory
      clearAuthToken();
      clearPassword();
      setStatusMessage('Logged out successfully');
    } catch (error) {
      setStatusMessage(`Logout failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };
  
  // Load saved token on component mount
  useEffect(() => {
    const loadSavedToken = async () => {
      try {
        const savedToken = await SecureStorage.getItem('auth_token');
        if (savedToken) {
          const secureToken = SecureString.fromSensitive(savedToken);
          setAuthToken(secureToken);
          setStatusMessage('Restored previous session');
        }
      } catch (error) {
        console.error('Failed to load saved token:', error);
      }
    };
    
    loadSavedToken();
  }, []);
  
  // Password input change handler
  const handlePasswordChange = (text: string) => {
    setPassword(text);
  };
  
  // Simulate API login
  const simulateApiLogin = async (username: string, passwordSecureString: SecureString): Promise<{ token: string }> => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Use the secure string safely
    return passwordSecureString.useOnceAsync(async (passwordValue) => {
      // In a real app, you'd send these credentials to your API
      // NEVER log sensitive data in production! This is only for demonstration
      console.log(`Simulating login API call for: ${username}`);
      
      // Simple validation
      if (!username || !passwordValue) {
        throw new Error('Username and password are required');
      }
      
      if (username === 'test' && passwordValue === 'password123') {
        // Generate a fake token
        return { token: `${username}_${Date.now()}_${Math.random().toString(36).substring(2, 15)}` };
      } else {
        throw new Error('Invalid credentials');
      }
    });
  };
  
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Secure Login Example</Text>
      <Text style={styles.subtitle}>Using AES-256 Encryption</Text>
      
      {/* Login Form */}
      <View style={styles.formContainer}>
        <TextInput
          style={styles.input}
          placeholder="Username"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />
        
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password ? password.getValue() : ''}
          onChangeText={handlePasswordChange}
          secureTextEntry={!showPassword}
        />
        
        <Button
          title={showPassword ? "Hide Password" : "Show Password"}
          onPress={() => setShowPassword(!showPassword)}
        />
        
        <View style={styles.buttonRow}>
          <Button
            title="Login"
            onPress={handleLogin}
            disabled={!username || !password}
          />
          
          <Button
            title="Logout"
            onPress={handleLogout}
            disabled={!authToken}
          />
        </View>
      </View>
      
      {/* Status Display */}
      <View style={styles.statusContainer}>
        <Text style={styles.statusLabel}>Status:</Text>
        <Text style={styles.statusMessage}>{statusMessage}</Text>
        
        <Text style={styles.statusLabel}>Session:</Text>
        <Text style={styles.statusMessage}>
          {authToken ? "Active" : "Not logged in"}
        </Text>
        
        <Text style={styles.statusLabel}>Password in Memory:</Text>
        <Text style={styles.statusMessage}>
          {isPasswordCleared ? "Cleared" : password ? "Present (Secured)" : "Empty"}
        </Text>
      </View>
      
      {/* Additional Debug Info (Development Only) */}
      {__DEV__ && (
        <View style={styles.debugSection}>
          <Text style={styles.debugTitle}>Debug Info (DEV ONLY)</Text>
          <Text style={styles.debugText}>
            Memory management is happening behind the scenes to securely handle your credentials.
            In a real app, this debug section would not exist.
          </Text>
          <Text style={styles.debugText}>
            Token structure: {authToken instanceof SecureString ? 
              authToken.useOnce(token => `${token.substring(0, 3)}...${token.substring(token.length - 3)}`) : 
              "None"}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 24,
    opacity: 0.7,
  },
  formContainer: {
    marginBottom: 24,
  },
  input: {
    height: 48,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 4,
    marginBottom: 16,
    paddingHorizontal: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  statusContainer: {
    marginTop: 32,
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  statusLabel: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statusMessage: {
    marginBottom: 16,
  },
  debugSection: {
    marginTop: 32,
    padding: 16,
    backgroundColor: '#ffe8e8',
    borderRadius: 8,
  },
  debugTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#d32f2f',
  },
  debugText: {
    fontSize: 12,
    marginBottom: 8,
    color: '#555',
  },
});

export default SecureLoginExample;

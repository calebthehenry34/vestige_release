import { useEffect, useCallback, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiUrl, getSocketUrl } from '../config/config';
import { Notification } from '../types/notification';
import { useAuth } from '../context/AuthContext';

interface TypingStatus {
  recipientId: string;
  senderId: string;
  isTyping: boolean;
}

interface EncryptionStatus {
  recipientId: string;
  senderId: string;
  status: string;
}

interface Message {
  recipientId: string;
  senderId: string;
  message: {
    content: string;
    iv: string;
  };
}

const useSocket = () => {
  const socketRef = useRef<Socket | null>(null);
  const { isAuthenticated } = useAuth();

  const maxReconnectAttempts = 10;
  const reconnectDelay = 2000; // 2 seconds
  const reconnectAttempts = useRef(0);
  const reconnectTimer = useRef<NodeJS.Timeout | null>(null);

  // Socket status for debugging
  const [socketStatus, setSocketStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');
  
  // Enhanced socket initialization with retry logic
  useEffect(() => {
    let isMounted = true;
    
    const clearReconnectTimer = () => {
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current);
        reconnectTimer.current = null;
      }
    };
    
    const initSocket = async () => {
      // Don't initialize socket if not authenticated
      if (!isAuthenticated) {
        console.log('🔌 Not authenticated, skipping socket connection');
        setSocketStatus('disconnected');
        
        // Clean up existing socket if exists
        if (socketRef.current) {
          socketRef.current.disconnect();
          socketRef.current = null;
        }
        clearReconnectTimer();
        return;
      }
      
      // Skip if already connected
      if (socketRef.current?.connected) {
        console.log('🔌 Socket already connected');
        setSocketStatus('connected');
        return;
      }
      
      try {
        setSocketStatus('connecting');
        console.log('🔌 Initializing socket connection...');
        
        const token = await AsyncStorage.getItem('token');
        const userId = await AsyncStorage.getItem('userId');
        
        // Only proceed if we're still mounted and authenticated
        if (!isMounted || !isAuthenticated) return;
        
        // Close existing socket if needed
        if (socketRef.current) {
          socketRef.current.close();
          socketRef.current = null;
        }
        
        // Create new socket with more robust options
        // Use the dedicated socket URL function instead of API URL
        // This resolves the invalid namespace error
        const socketUrl = getSocketUrl();
        console.log('🔌 Connecting to socket at:', socketUrl);
        
        socketRef.current = io(socketUrl, {
          transports: ['websocket'],
          reconnection: true,
          reconnectionAttempts: 10,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          timeout: 20000,
          autoConnect: true,
          forceNew: true, // Force a new connection to avoid namespace issues
          auth: {
            token,
          },
        });
        
        // Set up connection event handlers
        if (socketRef.current) {
          // Connection successful
          socketRef.current.on('connect', () => {
            console.log('🔌 Socket connected successfully');
            setSocketStatus('connected');
            reconnectAttempts.current = 0; // Reset reconnect counter
            
            // Join notification room once connected
            if (userId && isAuthenticated) {
              console.log(`🔔 Joining notification room for user ${userId}`);
              socketRef.current?.emit('join_notifications', userId);
            }
          });
          
          // Connection error
          socketRef.current.on('connect_error', (error) => {
            console.error('🔌 Socket connection error:', error);
            setSocketStatus('disconnected');
            
            // Try to reconnect with backoff
            if (reconnectAttempts.current < maxReconnectAttempts && isAuthenticated) {
              reconnectAttempts.current += 1;
              const delay = reconnectDelay * Math.min(reconnectAttempts.current, 5);
              
              console.log(`🔄 Reconnecting in ${delay}ms (attempt ${reconnectAttempts.current}/${maxReconnectAttempts})`);
              
              clearReconnectTimer();
              reconnectTimer.current = setTimeout(() => {
                if (isMounted && isAuthenticated) {
                  initSocket();
                }
              }, delay);
            }
          });
          
          // Disconnect event
          socketRef.current.on('disconnect', (reason) => {
            console.log(`🔌 Socket disconnected: ${reason}`);
            setSocketStatus('disconnected');
            
            // Auto-reconnect for certain disconnect reasons
            if (
              reason === 'transport close' || 
              reason === 'ping timeout' || 
              reason === 'transport error'
            ) {
              if (reconnectAttempts.current < maxReconnectAttempts && isAuthenticated) {
                reconnectAttempts.current += 1;
                const delay = reconnectDelay * Math.min(reconnectAttempts.current, 5);
                
                console.log(`🔄 Reconnecting in ${delay}ms (attempt ${reconnectAttempts.current}/${maxReconnectAttempts})`);
                
                clearReconnectTimer();
                reconnectTimer.current = setTimeout(() => {
                  if (isMounted && isAuthenticated) {
                    initSocket();
                  }
                }, delay);
              }
            }
          });
        }
      } catch (error) {
        if (isAuthenticated) {  // Only log if still authenticated
          console.error('🔌 Error initializing socket:', error);
          setSocketStatus('disconnected');
        }
      }
    };

    initSocket();

    // Set up regular ping to keep connection alive (helpful for mobile)
    const pingInterval = setInterval(() => {
      if (socketRef.current?.connected && isAuthenticated) {
        // Send a lightweight ping to keep connection active
        socketRef.current.emit('ping');
      }
    }, 30000); // Every 30 seconds

    return () => {
      isMounted = false;
      clearInterval(pingInterval);
      clearReconnectTimer();
      
      if (socketRef.current) {
        console.log('🔌 Cleaning up socket connection');
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [isAuthenticated]);  // Re-initialize when auth state changes

  const sendMessage = useCallback((message: Message) => {
    if (socketRef.current && isAuthenticated) {
      socketRef.current.emit('message', message);
    }
  }, [isAuthenticated]);

  const onReceiveMessage = useCallback((callback: (data: Message) => void) => {
    if (socketRef.current && isAuthenticated) {
      socketRef.current.on('message', callback);
    }
    return () => {
      if (socketRef.current) {
        socketRef.current.off('message', callback);
      }
    };
  }, [isAuthenticated]);

  const updateTypingStatus = useCallback((status: TypingStatus) => {
    if (socketRef.current && isAuthenticated) {
      socketRef.current.emit('typing', status);
    }
  }, [isAuthenticated]);

  const onTypingStatus = useCallback((callback: (data: TypingStatus) => void) => {
    if (socketRef.current && isAuthenticated) {
      socketRef.current.on('typing', callback);
    }
    return () => {
      if (socketRef.current) {
        socketRef.current.off('typing', callback);
      }
    };
  }, [isAuthenticated]);

  const updateEncryptionStatus = useCallback((status: EncryptionStatus) => {
    if (socketRef.current && isAuthenticated) {
      socketRef.current.emit('encryption_status', status);
    }
  }, [isAuthenticated]);

  const onEncryptionStatus = useCallback((callback: (data: EncryptionStatus) => void) => {
    if (socketRef.current && isAuthenticated) {
      socketRef.current.on('encryption_status', callback);
    }
    return () => {
      if (socketRef.current) {
        socketRef.current.off('encryption_status', callback);
      }
    };
  }, [isAuthenticated]);

  const onNotification = useCallback((callback: (notification: Notification) => void) => {
    if (socketRef.current && isAuthenticated) {
      console.log('🔌 Setting up notification listener');
      
      // Set up notification listener with explicit real-time handling
      socketRef.current.on('notification', (data: Notification) => {
        console.log('🔔 Real-time notification received:', data, 'Socket ID:', socketRef.current?.id);
        
        // Process immediately with no delay
        callback(data);
      });
    }
    
    return () => {
      if (socketRef.current) {
        console.log('Removing notification listener');
        socketRef.current.off('notification', callback);
      }
    };
  }, [isAuthenticated]);

  return {
    sendMessage,
    onReceiveMessage,
    updateTypingStatus,
    onTypingStatus,
    updateEncryptionStatus,
    onEncryptionStatus,
    onNotification,
  };
};

export default useSocket;

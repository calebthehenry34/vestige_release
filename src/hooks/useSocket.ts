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

interface ConnectionState {
  status: 'connecting' | 'connected' | 'disconnected' | 'error';
  lastError?: string;
  reconnectAttempts: number;
  lastPingTime?: number;
  connectionQuality: 'good' | 'poor' | 'unknown';
}

const useSocket = () => {
  const socketRef = useRef<Socket | null>(null);
  const { isAuthenticated } = useAuth();

  const maxReconnectAttempts = 10;
  const reconnectDelay = 2000; // 2 seconds
  const reconnectAttempts = useRef(0);
  const reconnectTimer = useRef<NodeJS.Timeout | null>(null);
  const connectionTimeout = useRef<NodeJS.Timeout | null>(null);
  const pingTimeout = useRef<NodeJS.Timeout | null>(null);
  const lastPingTime = useRef<number>(0);
  const authRetryCount = useRef(0);
  const maxAuthRetries = 3;

  // Enhanced connection state management
  const [connectionState, setConnectionState] = useState<ConnectionState>({
    status: 'disconnected',
    reconnectAttempts: 0,
    connectionQuality: 'unknown',
  });

  const clearTimers = useCallback(() => {
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current);
      reconnectTimer.current = null;
    }
    if (connectionTimeout.current) {
      clearTimeout(connectionTimeout.current);
      connectionTimeout.current = null;
    }
    if (pingTimeout.current) {
      clearTimeout(pingTimeout.current);
      pingTimeout.current = null;
    }
  }, []);

  const updateConnectionState = useCallback(
    (updates: Partial<ConnectionState>) => {
      setConnectionState((prev) => ({ ...prev, ...updates }));
    },
    []
  );

  const getAuthData = useCallback(async (): Promise<{
    token: string;
    userId: string;
  } | null> => {
    try {
      const token = await AsyncStorage.getItem('access_token');
      const userId = await AsyncStorage.getItem('userId');

      console.log('tokenuserId', token, userId);

      if (!token || !userId) {
        console.warn('🔑 Missing authentication data:', {
          hasToken: !!token,
          hasUserId: !!userId,
        });
        return null;
      }

      return { token, userId };
    } catch (error) {
      console.error('🔑 Error retrieving auth data:', error);
      return null;
    }
  }, []);

  const startPingMonitoring = useCallback(() => {
    const sendPing = () => {
      if (socketRef.current?.connected) {
        lastPingTime.current = Date.now();
        socketRef.current.emit('ping');
      }
    };

    // Send initial ping
    sendPing();

    // Set up regular ping interval
    pingTimeout.current = setInterval(sendPing, 30000);
  }, []);

  // Forward declare the functions that reference each other
  const handleConnectionError = useCallback(
    (error: Error, isReconnect: boolean = false): void => {
      console.error(
        `🔌 Socket ${isReconnect ? 'reconnection' : 'connection'} error:`,
        error
      );
      updateConnectionState({
        status: 'error',
        lastError: error.message,
        reconnectAttempts: reconnectAttempts.current,
      });

      if (error.message === 'Missing authentication data') {
        if (authRetryCount.current < maxAuthRetries) {
          authRetryCount.current += 1;
          const delay = 1000 * authRetryCount.current; // Progressive delay
          console.log(
            `🔄 Retrying auth data retrieval in ${delay}ms (attempt ${authRetryCount.current}/${maxAuthRetries})`
          );

          clearTimers();
          reconnectTimer.current = setTimeout(() => {
            if (isAuthenticated) {
              initSocket();
            }
          }, delay);
          return;
        }
      }

      if (reconnectAttempts.current < maxReconnectAttempts && isAuthenticated) {
        reconnectAttempts.current += 1;
        const delay = reconnectDelay * Math.min(reconnectAttempts.current, 5);

        console.log(
          `🔄 Reconnecting in ${delay}ms (attempt ${reconnectAttempts.current}/${maxReconnectAttempts})`
        );

        clearTimers();
        reconnectTimer.current = setTimeout(() => {
          if (isAuthenticated) {
            initSocket();
          }
        }, delay);
      }
    },
    [isAuthenticated, clearTimers, updateConnectionState]
  );

  const initSocket = useCallback(async (): Promise<void> => {
    if (!isAuthenticated) {
      console.log('🔌 Not authenticated, skipping socket connection');
      updateConnectionState({ status: 'disconnected' });

      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      clearTimers();
      return;
    }

    if (socketRef.current?.connected) {
      console.log('🔌 Socket already connected');
      updateConnectionState({ status: 'connected' });
      return;
    }

    try {
      updateConnectionState({ status: 'connecting' });
      console.log('🔌 Initializing socket connection...');

      const authData = await getAuthData();

      if (!authData) {
        throw new Error('Missing authentication data');
      }

      const { token, userId } = authData;

      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }

      const socketUrl = getSocketUrl();
      console.log('🔌 Connecting to socket at:', socketUrl);

      // Set connection timeout
      connectionTimeout.current = setTimeout(() => {
        if (socketRef.current && !socketRef.current.connected) {
          handleConnectionError(new Error('Connection timeout'));
        }
      }, 10000);

      socketRef.current = io(socketUrl, {
        transports: ['websocket'],
        reconnection: false, // We'll handle reconnection manually
        timeout: 20000,
        autoConnect: true,
        forceNew: true,
        auth: { token },
        query: { userId },
      });

      if (socketRef.current) {
        socketRef.current.on('connect', () => {
          console.log('🔌 Socket connected successfully');
          clearTimers();
          reconnectAttempts.current = 0;
          authRetryCount.current = 0; // Reset auth retry counter on successful connection
          lastPingTime.current = Date.now();

          updateConnectionState({
            status: 'connected',
            reconnectAttempts: 0,
            connectionQuality: 'good',
          });

          if (userId) {
            console.log(`🔔 Joining notification room for user ${userId}`);
            socketRef.current?.emit('join_notifications', userId);
          }

          // Start ping monitoring
          startPingMonitoring();
        });

        socketRef.current.on('connect_error', (error) => {
          handleConnectionError(error);
        });

        socketRef.current.on('disconnect', (reason) => {
          console.log(`🔌 Socket disconnected: ${reason}`);
          updateConnectionState({ status: 'disconnected' });
          clearTimers();

          if (
            ['transport close', 'ping timeout', 'transport error'].includes(
              reason
            )
          ) {
            handleConnectionError(new Error(`Disconnected: ${reason}`), true);
          }
        });

        socketRef.current.on('error', (error) => {
          handleConnectionError(error);
        });

        // Add ping monitoring
        socketRef.current.on('pong', () => {
          const latency = Date.now() - lastPingTime.current;
          lastPingTime.current = Date.now();

          // Update connection quality based on latency
          const quality = latency < 100 ? 'good' : 'poor';
          updateConnectionState({ connectionQuality: quality });
        });
      }
    } catch (error) {
      handleConnectionError(
        error instanceof Error ? error : new Error('Unknown error')
      );
    }
  }, [
    isAuthenticated,
    handleConnectionError,
    clearTimers,
    getAuthData,
    startPingMonitoring,
    updateConnectionState,
  ]);

  useEffect(() => {
    initSocket();

    return () => {
      clearTimers();
      if (socketRef.current) {
        console.log('🔌 Cleaning up socket connection');
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [isAuthenticated, initSocket, clearTimers]);

  const sendMessage = useCallback(
    (message: Message) => {
      if (socketRef.current && isAuthenticated) {
        socketRef.current.emit('message', message);
      }
    },
    [isAuthenticated]
  );

  const onReceiveMessage = useCallback(
    (callback: (data: Message) => void) => {
      if (socketRef.current && isAuthenticated) {
        socketRef.current.on('message', callback);
      }
      return () => {
        if (socketRef.current) {
          socketRef.current.off('message', callback);
        }
      };
    },
    [isAuthenticated]
  );

  const updateTypingStatus = useCallback(
    (status: TypingStatus) => {
      if (socketRef.current && isAuthenticated) {
        socketRef.current.emit('typing', status);
      }
    },
    [isAuthenticated]
  );

  const onTypingStatus = useCallback(
    (callback: (data: TypingStatus) => void) => {
      if (socketRef.current && isAuthenticated) {
        socketRef.current.on('typing', callback);
      }
      return () => {
        if (socketRef.current) {
          socketRef.current.off('typing', callback);
        }
      };
    },
    [isAuthenticated]
  );

  const updateEncryptionStatus = useCallback(
    (status: EncryptionStatus) => {
      if (socketRef.current && isAuthenticated) {
        socketRef.current.emit('encryption_status', status);
      }
    },
    [isAuthenticated]
  );

  const onEncryptionStatus = useCallback(
    (callback: (data: EncryptionStatus) => void) => {
      if (socketRef.current && isAuthenticated) {
        socketRef.current.on('encryption_status', callback);
      }
      return () => {
        if (socketRef.current) {
          socketRef.current.off('encryption_status', callback);
        }
      };
    },
    [isAuthenticated]
  );

  const onNotification = useCallback(
    (callback: (notification: Notification) => void) => {
      if (socketRef.current && isAuthenticated) {
        console.log('🔌 Setting up notification listener');

        // Set up notification listener with explicit real-time handling
        socketRef.current.on('notification', (data: Notification) => {
          console.log(
            '🔔 Real-time notification received:',
            data,
            'Socket ID:',
            socketRef.current?.id
          );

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
    },
    [isAuthenticated]
  );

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

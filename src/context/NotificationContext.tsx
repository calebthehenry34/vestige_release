import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import NotificationService from '../services/notificationService';
import useSocket from '../hooks/useSocket';
import { Notification, FormattedNotification } from '../types/notification';
import { useAuth } from './AuthContext';
import * as Haptics from 'expo-haptics';
import { AppState, Platform } from 'react-native';

interface NotificationContextType {
  hasUnreadNotifications: boolean;
  unreadCount: number;
  currentNotification: FormattedNotification | null;
  markAllAsRead: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  clearCurrentNotification: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

interface NotificationProviderProps {
  children: ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [currentNotification, setCurrentNotification] = useState<FormattedNotification | null>(null);
  const { onNotification } = useSocket();
  const { isAuthenticated } = useAuth();
  const appState = useRef(AppState.currentState);
  const notificationQueue = useRef<FormattedNotification[]>([]);
  const processingNotification = useRef<boolean>(false);
  
  // Simplified notification processing to ensure reliable delivery
  const processNextNotification = useCallback(() => {
    // Guard clause: return early if already processing or no notifications
    if (processingNotification.current || notificationQueue.current.length === 0) {
      return;
    }
    
    processingNotification.current = true;
    console.log(`🔄 Processing notification queue. Items: ${notificationQueue.current.length}`);
    
    // Get the next notification from the queue
    const nextNotification = notificationQueue.current.shift();
    if (!nextNotification) {
      processingNotification.current = false;
      return;
    }
    
    console.log('⚡ Displaying notification:', nextNotification.message);
    
    // Always trigger haptic feedback for notifications
    if (Platform.OS === 'ios') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        .catch(err => console.log('Haptic feedback failed:', err));
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
        .catch(err => console.log('Haptic feedback failed:', err));
    }
    
    // Simplified approach - directly set the notification
    setCurrentNotification(nextNotification);
    
    // Release processing lock after a short delay
    setTimeout(() => {
      processingNotification.current = false;
      
      // Check if there are more notifications to process
      if (notificationQueue.current.length > 0) {
        console.log(`🔄 Queue has ${notificationQueue.current.length} more notifications`);
        processNextNotification();
      }
    }, 300);
  }, []);
  
  // More reliable notification queueing
  const queueNotification = useCallback((notification: FormattedNotification) => {
    console.log('🔔 Queueing new notification:', notification.message, notification);
    
    // Add to queue
    notificationQueue.current.push(notification);
    
    // Start processing immediately
    setTimeout(() => {
      processNextNotification();
    }, 0);
  }, [processNextNotification]);

  const checkUnreadNotifications = async () => {
    if (!isAuthenticated) {
      return; // Skip API calls if not authenticated
    }
    
    try {
      const count = await NotificationService.getUnreadCount();
      setUnreadCount(count);
      setHasUnreadNotifications(count > 0);
    } catch (error) {
      // Only log error if still authenticated (prevents post-logout errors)
      if (isAuthenticated) {
        console.error('Error checking unread notifications:', error);
      }
    }
  };

  const markAllAsRead = async () => {
    if (!isAuthenticated) {
      return; // Skip API calls if not authenticated
    }
    
    try {
      await NotificationService.markAllAsRead();
      setHasUnreadNotifications(false);
      setUnreadCount(0);
    } catch (error) {
      // Only log error if still authenticated
      if (isAuthenticated) {
        console.error('Error marking all notifications as read:', error);
      }
    }
  };

  const refreshNotifications = async () => {
    if (isAuthenticated) {
      await checkUnreadNotifications();
    }
  };

  // Track app foreground/background transitions to ensure notifications work in all states
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        console.log('App has come to the foreground!');
        // Refresh notifications when app comes to foreground
        refreshNotifications();
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [isAuthenticated]);

  // Check for unread notifications when component mounts or auth state changes
  useEffect(() => {
    if (isAuthenticated) {
      checkUnreadNotifications();
    } else {
      // Reset state when logged out
      setUnreadCount(0);
      setHasUnreadNotifications(false);
      setCurrentNotification(null);
      notificationQueue.current = [];
    }
  }, [isAuthenticated]);

  // Format notification for display
  const formatNotification = useCallback((notification: Notification): FormattedNotification => {
    const username = notification.sender?.username || 'Someone';
    let message = '';
    
    switch (notification.type) {
      case 'follow':
        message = `${username} started following you`;
        break;
      case 'like':
        message = `${username} liked your post`;
        break;
      case 'comment':
        message = `${username} commented on your post`;
        break;
      case 'reply':
        message = `${username} replied to your comment`;
        break;
      case 'commentLike':
        message = `${username} liked your comment`;
        break;
      case 'tag':
        message = `${username} tagged you in a post`;
        break;
      default:
        message = 'You have a new notification';
    }
    
    return {
      ...notification,
      message,
      timeAgo: 'Just now'
    };
  }, []);

  const clearCurrentNotification = useCallback(() => {
    console.log('🧹 Clearing current notification');
    setCurrentNotification(null);
    
    // Process next notification after a short delay to allow animation to complete
    setTimeout(() => {
      processNextNotification();
    }, 50);
  }, [processNextNotification]);

  // More robust notification listener that ensures notifications are processed properly
  useEffect(() => {
    if (!isAuthenticated) {
      console.log('🔒 Not authenticated, not setting up notification listener');
      return;
    }
    
    // Enhanced notification handler with improved error handling
    const handleNewNotification = (notification: Notification) => {
      console.log('📲 SOCKET NOTIFICATION RECEIVED:', notification);
      
      if (!notification || notification.read) {
        console.log('⏭️ Notification is read or invalid, skipping...');
        return;
      }
      
      try {
        // Immediate haptic feedback
        if (Platform.OS === 'ios') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
            .catch(err => console.log('Initial haptic feedback failed:', err));
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
            .catch(err => console.log('Initial haptic feedback failed:', err));
        }
        
        // Update notification counters
        setHasUnreadNotifications(true);
        setUnreadCount(prev => prev + 1);
        
        // Create formatted notification
        const formattedNotification = formatNotification(notification);
        console.log('📬 Formatted notification ready:', formattedNotification.message);
        
        // Directly queue the notification for display
        queueNotification(formattedNotification);
      } catch (error) {
        console.error('❌ Error processing notification:', error);
      }
    };
    
    console.log('🔌 Setting up real-time notification listener');
    const unsubscribe = onNotification(handleNewNotification);
    
    return () => {
      console.log('🔌 Removing notification listener');
      unsubscribe();
    };
  }, [isAuthenticated, onNotification, formatNotification, queueNotification]);

  const value = {
    hasUnreadNotifications,
    unreadCount,
    currentNotification,
    markAllAsRead,
    refreshNotifications,
    clearCurrentNotification,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export default NotificationContext;

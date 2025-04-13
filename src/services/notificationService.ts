import { api } from './AxiosService';
import { Notification, NotificationType } from '../types/notification';

// Backend notification types might have different names than frontend types
const notificationTypeMapping: Record<string, string> = {
  'comment': 'comment',
  'reply': 'reply',
  'like': 'like',
  'commentLike': 'comment_like',
  'follow': 'follow',
  'followRequest': 'follow_request',
  'followApproved': 'follow_approved',
  'tag': 'mention',
  'new_comment': 'comment' // Map new_comment to comment for backend
};

/**
 * Service for interacting with notifications
 */
class NotificationService {
  /**
   * Get all notifications for the current user
   */
  static async getNotifications(): Promise<Notification[]> {
    try {
      const response = await api.get('notifications');
      return response.data;
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw error;
    }
  }

  /**
   * Mark a notification as read
   * @param notificationId - ID of the notification to mark as read
   */
  static async markAsRead(notificationId: string): Promise<Notification> {
    try {
      const response = await api.patch(`notifications/${notificationId}/read`);
      return response.data;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read
   */
  static async markAllAsRead(): Promise<{ message: string }> {
    try {
      const response = await api.patch('notifications/read-all');
      return response.data;
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  }

  /**
   * Get unread notification count
   */
  static async getUnreadCount(): Promise<number> {
    try {
      const response = await api.get('notifications/unread-count');
      return response.data.count;
    } catch (error) {
      console.error('Error fetching unread notification count:', error);
      throw error;
    }
  }

  /**
   * Delete a notification
   * @param notificationId - ID of the notification to delete
   */
  static async deleteNotification(notificationId: string): Promise<{ message: string }> {
    try {
      const response = await api.delete(`notifications/${notificationId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  }

  /**
   * Send a notification
   * @param type - Type of notification
   * @param recipientId - ID of the user to receive the notification
   * @param data - Additional data related to the notification
   */
  static async sendNotification(
    type: NotificationType,
    recipientId: string,
    data: { 
      postId?: string; 
      commentId?: string; 
    }
  ): Promise<Notification> {
    try {
      // Map frontend notification type to backend type
      const backendType = notificationTypeMapping[type] || type;
      
      // Construct the notification data with required recipientId field
      const notificationData = {
        type: backendType,
        recipientId: recipientId, // Important: backend requires recipientId field
        post: data.postId, // Use field names expected by the backend
        comment: data.commentId // Use comment instead of commentId for backend
      };

      console.log('[NotificationService] Sending notification:', notificationData);
      
      const response = await api.post('notifications', notificationData);
      return response.data;
    } catch (error) {
      console.error('Error sending notification:', error);
      throw error;
    }
  }
}

export default NotificationService;

import { User } from './user';

/**
 * Notification types supported by the system
 */
export type NotificationType = 'comment' | 'reply' | 'like' | 'commentLike' | 'follow' | 'tag' | 'followRequest' | 'followApproved';

/**
 * Media variant with different format URLs
 */
interface MediaVariant {
  urls?: {
    jpeg?: string;
    webp?: string;
    video?: string;
  };
}

/**
 * Media variants for different sizes
 */
interface MediaVariants {
  original?: MediaVariant;
  medium?: MediaVariant;
  thumbnail?: MediaVariant;
}

/**
 * Media item structure for posts
 */
interface MediaItem {
  type?: 'image' | 'video';
  width?: number;
  height?: number;
  variants?: MediaVariants;
}

/**
 * Post content structure
 */
interface PostContent {
  type?: string;
  mediaType?: 'image' | 'video' | 'youtube';
  thumbnailUri?: string;
  coverImage?: MediaItem;
  body?: string;
  format?: string;
}

/**
 * Represents post data in a notification
 */
export interface NotificationPostData {
  mediaType?: 'text' | 'image' | 'video';
  thumbnail?: string;
  title?: string;
  postId?: string;
  // Additional fields needed for thumbnail extraction
  mediaItems?: MediaItem[];
  content?: PostContent;
}

/**
 * Represents a notification in the system
 */
export interface Notification {
  _id: string;
  recipient: string;
  sender?: User; // Make sender optional to fix TypeScript errors
  senderId?: string; // ID of the sender if the full User object isn't populated
  type: NotificationType;
  post?: string;
  comment?: string;
  commentData?: {
    _id: string;
    text: string;
  };
  postData?: NotificationPostData;
  read: boolean;
  createdAt: string;
}

/**
 * Notification with formatted display text
 */
export interface FormattedNotification extends Notification {
  message: string;
  timeAgo: string;
  postThumbnail?: string; // Optional thumbnail URL for post-related notifications
  postType?: 'text' | 'media' | 'video'; // Type of post for rendering appropriate icon
}

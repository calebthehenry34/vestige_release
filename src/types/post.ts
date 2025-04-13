export interface MediaVariant {
  urls: {
    jpeg?: string;
    webp?: string;
    video?: string;
  };
}

export type AspectRatio = '16:9' | '9:16' | '4:5' | '7:12';

export interface MediaItem {
  type: 'image' | 'video';
  width: number;
  height: number;
  aspectRatio: AspectRatio;
  variants: {
    original: MediaVariant;
    medium: MediaVariant;
    thumbnail: MediaVariant;
    
  };
  // Legacy video support
  videoUrl?: string;
  // Legacy URL support
  url?: string;
  // Crop position information - used to maintain vertical alignment for portrait images
  cropPosition?: number; // Value between -1 (top aligned) and 1 (bottom aligned)
  translateY?: number; // Backward compatibility with existing data
}

export type SimplifiedUser = {
  _id: string;
  username: string;
  profilePicture?: string | null;
};

export interface Comment {
  _id: string;
  content: string;
  user: SimplifiedUser;
  likes: SimplifiedUser[];
  replies?: Comment[];
  createdAt: string;
  isOptimistic?: boolean;
  emoji?: string;
  parentCommentId?: string; // Explicitly add parentCommentId to identify replies
}

export interface PostContentBase {
  location?: string;
}

export interface TextPost extends PostContentBase {
  type: 'text';
  title: string;
  body: string;
  format?: 'plain' | 'longform';
  formatting?: Array<{
    type: 'bold' | 'italic' | 'list' | 'quote';
    start: number;
    end: number;
  }>;
  coverImage?: MediaItem;
}

export interface MediaPost extends PostContentBase {
  type: 'media';
  mediaItems: MediaItem[];
  mediaType: 'image' | 'video' | 'microblog' | 'youtube';
  media?: MediaItem;
  youtubeVideoId?: string;
  title?: string;  // Optional title for video posts
}

export interface TextFormatting {
  type: 'bold' | 'italic' | 'underline' | 'link';
  start: number;
  end: number;
  url?: string; // For link type
}

export interface MicroblogPost extends PostContentBase {
  type: 'microblog';
  title: string;
  body: string;
  coverImage: MediaItem;
  formatting?: TextFormatting[];
}

export interface MicroblogPreviewPost extends PostContentBase {
  type: 'microblog_preview';
  title: string;
  body: string;
  coverImage: MediaItem;
  previewImage?: MediaItem; // The generated preview image that combines all elements
  formatting?: TextFormatting[];
}

export interface VideoPost extends PostContentBase {
  type: 'video';
  title: string;
  videoUrl: string;
  thumbnailUri: string;
}

// New interface for Shared Video Posts
export interface SharedVideoPost extends PostContentBase {
  type: 'sharedVideo';
  videoUrl: string;
  thumbnailUrl: string; // Use thumbnailUrl for consistency with backend model
  caption?: string; // Optional caption
}

// Define a basic interface for Six posts
export interface SixPost extends PostContentBase {
  type: 'six';
  // Add properties specific to Six posts here if needed
  mediaItems: MediaItem[]; // Assuming Sixes have media items like MediaPost
}

export type PostContent = TextPost | MediaPost | MicroblogPost | MicroblogPreviewPost | VideoPost | SharedVideoPost | SixPost; // Add SixPost

export function isVideoPost(post: PostContent): post is VideoPost {
  return post.type === 'video';
}

export function isSixPost(post: PostContent): post is SixPost {
  return post.type === 'six';
}

export function isTextPost(post: PostContent): post is TextPost {
  return post.type === 'text';
}

export function isMediaPost(post: PostContent): post is MediaPost {
  return post.type === 'media';
}

export function isMicroblogPost(post: PostContent): post is MicroblogPost {
  return post.type === 'microblog';
}

export function isMicroblogPreviewPost(post: PostContent): post is MicroblogPreviewPost {
  return post.type === 'microblog_preview';
}

export function isSharedVideoPost(post: PostContent): post is SharedVideoPost {
  return post.type === 'sharedVideo';
}

export interface Post {
  _id: string;
  user: SimplifiedUser;
  content?: PostContent;
  caption?: string;
  location?: string;
  likes: SimplifiedUser[];
  likesCount: number;
  comments: Comment[];
  commentsCount: number;
  liked?: boolean;
  bookmarked?: boolean;
  saved?: boolean;
  createdAt: string;
  updatedAt: string;
  // Legacy format fields (and new 'six' type)
  mediaType?: 'image' | 'video' | 'text' | 'microblog' | 'microblog_preview' | 'six' | 'sharedVideo'; // Added 'six'
  mediaItems?: MediaItem[];
  title?: string;
  body?: string;
  hashtags?: string[]; // Add optional hashtags array
}

export type ExtendedPost = Post & {
  likes: SimplifiedUser[];
  comments: Comment[];
};

export interface Notification {
  type: string;
  commentId: string;
  userId: string;
  emoji?: string;
}

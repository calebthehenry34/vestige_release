import { Post, MediaItem, SimplifiedUser, Comment, isVideoPost } from './post'; // Import isVideoPost

export interface Six {
  _id: string;
  user: SimplifiedUser;
  videoUrl: string;
  thumbnailUrl: string;
  title?: string;
  createdAt: string;
  views?: number; // viewCount renamed to views
  isViewed: boolean;
  likes: SimplifiedUser[];
  likesCount: number;
  comments: Comment[]; // Using the Comment type from post
  commentsCount: number;
  liked: boolean;
  duration: number; // ~6 seconds
}

// For compatibility with the post API and components
export const sixToPost = (six: Six): Post => {
  return {
    ...six,
    _id: six._id,
    content: {
      type: 'video',
      videoUrl: six.videoUrl,
      thumbnailUri: six.thumbnailUrl,
      title: six.title || ''
    },
    updatedAt: six.createdAt,
    mediaType: 'video'
  } as Post;
};

// For converting posts with video content back to sixes
export const postToSix = (post: Post): Six | null => {
  // 1. Check primary conditions: mediaType 'six' and valid user
  if (post.mediaType !== 'six' || !post.user) {
    console.warn(`[postToSix] Post ${post._id} rejected: Invalid mediaType (${post.mediaType}) or missing user.`);
    return null;
  }

  // 2. Check content structure (should be VideoPost type)
  if (!post.content || !isVideoPost(post.content)) {
     console.warn(`[postToSix] Post ${post._id} rejected: Invalid content structure for Six (type: ${post.content?.type})`);
     return null;
  }

  // 3. Extract required fields from the validated VideoPost content
  const videoUrl = post.content.videoUrl;
  const thumbnailUrl = post.content.thumbnailUri;
  const title = post.content.title; // Title is optional but might exist

  // 4. Ensure essential URLs are present
  if (!videoUrl || !thumbnailUrl) {
    console.warn(`[postToSix] Post ${post._id} rejected: Missing videoUrl or thumbnailUrl.`);
    return null;
  }

  // 5. Construct the Six object
  return {
    _id: post._id,
    user: post.user, // Already validated user exists
    videoUrl,
    thumbnailUrl,
    title: title || '', // Use title if present, otherwise empty string
    createdAt: post.createdAt,
    views: 0, // TODO: Get from backend if available
    isViewed: false, // TODO: Get from backend if available
    likes: post.likes || [],
    likesCount: post.likesCount || 0,
    comments: post.comments || [],
    commentsCount: post.commentsCount || 0,
    liked: post.liked || false,
    duration: 6 // TODO: Get actual duration from backend if available
  };
};

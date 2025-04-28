import React, { useEffect, useState, useCallback } from 'react';
import { useTheme } from '../context/ThemeContext';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  RefreshControl, 
  TouchableOpacity, 
  SafeAreaView,
  Alert,
  Image,
  Pressable,
  BackHandler,
  StatusBar,
  Platform
} from 'react-native';
import { showConfirmationDialog } from '../components/Common/ConfirmationDialog';
import SwipeableNotification from '../components/Activity/SwipeableNotification';
import WaveRefreshAnimation from '../components/Common/WaveRefreshAnimation';
import { ActivitySkeletonList } from '../components/Activity/ActivitySkeletonLoader';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { TabScreenProps } from '../types/navigation';
import NotificationService from '../services/notificationService';
import { Notification, FormattedNotification } from '../types/notification';
import { formatDistanceToNow } from 'date-fns';
import ProfileAvatar from '../components/Common/ProfileAvatar';
import useSocket from '../hooks/useSocket';
import { getDefaultAvatar } from '../utils/imageUtils';
import { getImageUrl } from '../config/config';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/AxiosService';
import FollowRequestService from '../services/followRequestService';
import subscriptionService from '../services/subscriptionService';

type Props = TabScreenProps<'Activity'>;

// Import the SkeletonLoader component
import SkeletonLoader from '../components/Common/SkeletonLoader';

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#000',
  },
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2c2c2c'
  },
  headerTitle: {
    fontFamily: 'Roobert-Medium',
    fontWeight: '600',
    fontSize: 20,
    color: '#fff'
  },
  manageText: {
    fontFamily: 'Roobert-Regular',
    color: '#3498db',
    fontSize: 14
  },
  dropdownMenu: {
    position: 'absolute',
    top: 50, 
    right: 16,
    backgroundColor: '#262626',
    borderRadius: 8,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    zIndex: 1000,
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  dropdownItemText: {
    fontFamily: 'Roobert',
    color: '#fff',
    fontSize: 14,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center'
  },
  listContent: {
    flexGrow: 1,
    padding: 8
  },
  notificationItem: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1c1c1c',
    alignItems: 'center'
  },
  unreadNotification: {
    backgroundColor: 'rgba(52, 152, 219, 0.1)'
  },
  notificationContent: {
    flex: 1,
    marginLeft: 12
  },
  notificationText: {
    fontFamily: 'Roobert',
    fontSize: 14,
    color: '#fff'
  },
  username: {
    fontFamily: 'Roobert-Bold',
    color: '#fff'
  },
  timeAgo: {
    fontFamily: 'Roobert',
    fontSize: 12,
    color: '#888',
    marginTop: 4
  },
  // Avatar styles
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden'
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 10,
  },
  // Notification badge styles
  avatarWithBadge: {
    width: 50,
    height: 50,
    position: 'relative',
  },
  notificationTypeBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  // Thumbnail styles
  thumbnailContainer: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden'
  },
  thumbnailPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center'
  },
  thumbnail: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#333'
  },
  textPostIcon: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#444',
    justifyContent: 'center',
    alignItems: 'center'
  },
  // Payment banner styles
  paymentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF4444',
    padding: 12,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    borderRadius: 8
  },
  paymentBannerContent: {
    flex: 1,
    marginHorizontal: 10
  },
  paymentBannerTitle: {
    fontSize: 15,
    fontFamily: 'Roobert-Medium',
    color: '#FFFFFF',
    marginBottom: 2
  },
  paymentBannerText: {
    fontSize: 12,
    fontFamily: 'Roobert-Regular',
    color: '#FFFFFF',
    opacity: 0.9
  }
});

// Enhanced avatar component with better error handling and retry mechanism
const UserAvatar = ({ profilePicture, size = 50, userId }: { profilePicture?: string; size?: number; userId?: string }) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const { isDarkMode } = useTheme();
  const MAX_RETRIES = 3;

  // Use ProfileAvatar component if available, otherwise fall back to direct implementation
  if (profilePicture === undefined && !userId) {
    return (
      <View style={[
        styles.avatarContainer, 
        { 
          width: size, 
          height: size, 
          borderRadius: size / 2,
          backgroundColor: isDarkMode ? '#333' : '#e0e0e0' 
        }
      ]}>
        <MaterialCommunityIcons 
          name="account" 
          size={size * 0.6} 
          color={isDarkMode ? "#FFFFFF" : "#666666"} 
        />
      </View>
    );
  }

  // If we have a userId but no profile picture, we can construct a URL directly
  // This handles cases where the sender object might not have profilePicture but has _id
  if (!profilePicture && userId) {
    profilePicture = `users/${userId}/profile.jpg`;
  }

  useEffect(() => {
    // Reset states when profilePicture changes
    setHasError(false);
    setIsLoading(true);
    setRetryCount(0);
  }, [profilePicture]);

  // Let's not show the default avatar too quickly for profile images
  // We'll show a loading skeleton first and retry a couple of times
  if (!profilePicture && hasError) {
    return (
      <View style={[
        styles.avatarContainer, 
        { 
          width: size, 
          height: size, 
          borderRadius: size / 2,
          backgroundColor: isDarkMode ? '#333' : '#e0e0e0' 
        }
      ]}>
        <MaterialCommunityIcons 
          name="account" 
          size={size * 0.6} 
          color={isDarkMode ? "#FFFFFF" : "#666666"} 
        />
      </View>
    );
  }

  // If we have a profile picture but hit max retries with error, try one more approach
  if (profilePicture && hasError && retryCount >= MAX_RETRIES) {
    // Try to use a different approach by constructing a fallback URL
    // This handles cases where the path is slightly different than expected
    let fallbackUrl;
    
    // Try to extract user ID from path if we don't have it already
    const extractedUserId = userId || (profilePicture.includes('/') ? profilePicture.split('/').slice(-2)[0] : '');
    
    if (extractedUserId) {
      fallbackUrl = getImageUrl(`users/${extractedUserId}/profile.jpg`);
    } else {
      // If we couldn't extract a userId, show default avatar
      return (
        <View style={[
          styles.avatarContainer, 
          { 
            width: size, 
            height: size, 
            borderRadius: size / 2,
            backgroundColor: isDarkMode ? '#333' : '#e0e0e0' 
          }
        ]}>
          <MaterialCommunityIcons 
            name="account" 
            size={size * 0.6} 
            color={isDarkMode ? "#FFFFFF" : "#666666"} 
          />
        </View>
      );
    }
    
    return (
      <View style={{ width: size, height: size }}>
        <Image
          source={{ uri: fallbackUrl }}
          style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
          onError={() => {
            // If this also fails, we'll show the default avatar next time
            setHasError(true);
          }}
          onLoad={() => setIsLoading(false)}
        />
        {isLoading && (
          <SkeletonLoader 
            width={size} 
            height={size} 
            borderRadius={size / 2} 
            style={{ position: 'absolute' }} 
          />
        )}
      </View>
    );
  }

  // Normal case - we have a profile picture URL to try
  // Get the full URL for the profile picture
  let imageUrl = profilePicture || '';
  if (imageUrl && !imageUrl.startsWith('http')) {
    imageUrl = getImageUrl(imageUrl);
  }

  // Add cache busting parameter if we're retrying
  if (retryCount > 0 && imageUrl) {
    imageUrl = `${imageUrl}${imageUrl.includes('?') ? '&' : '?'}retry=${retryCount}&t=${Date.now()}`;
  }

  return (
    <View style={{ width: size, height: size }}>
      {isLoading && (
        <SkeletonLoader 
          width={size} 
          height={size} 
          borderRadius={size / 2} 
          style={{ position: 'absolute' }} 
        />
      )}
      <Image
        source={{ uri: imageUrl }}
        style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
        onError={() => {
          console.log(`Error loading avatar: ${imageUrl}`);
          // Try again if under max retries
          if (retryCount < MAX_RETRIES) {
            console.log(`Retrying avatar load (${retryCount + 1}/${MAX_RETRIES}): ${imageUrl}`);
            setRetryCount(prev => prev + 1);
          } else {
            setHasError(true);
          }
        }}
        onLoad={() => setIsLoading(false)}
      />
    </View>
  );
};

// Simple thumbnail component that only shows the actual post thumbnail
const PostThumbnail = ({ item }: { item: FormattedNotification }) => {
  const [isLoading, setIsLoading] = useState(true);
  const { isDarkMode } = useTheme();

  // Debug log the notification data
  console.log('PostThumbnail received:', {
    postId: item.post,
    postData: item.postData,
    mediaType: item.postData?.mediaType,
    mediaItems: item.postData?.mediaItems,
  });

  // Get thumbnail URL from mediaItems
  const getThumbnailUrl = () => {
    // First try mediaItems
    if (item.postData?.mediaItems?.length) {
      const firstItem = item.postData.mediaItems[0];
      if (firstItem?.variants?.thumbnail?.urls?.jpeg) {
        console.log('Using thumbnail from mediaItems');
        return firstItem.variants.thumbnail.urls.jpeg;
      }
      if (firstItem?.variants?.medium?.urls?.jpeg) {
        console.log('Using medium from mediaItems');
        return firstItem.variants.medium.urls.jpeg;
      }
    }

    // Try content coverImage
    const coverImage = item.postData?.content?.coverImage;
    if (coverImage?.variants?.thumbnail?.urls?.jpeg) {
      console.log('Using thumbnail from coverImage');
      return coverImage.variants.thumbnail.urls.jpeg;
    }
    if (coverImage?.variants?.medium?.urls?.jpeg) {
      console.log('Using medium from coverImage');
      return coverImage.variants.medium.urls.jpeg;
    }

    // Try direct thumbnail
    if (item.postData?.thumbnail) {
      console.log('Using direct thumbnail');
      return item.postData.thumbnail;
    }

    // Try constructing URL from postId
    if (item.post) {
      console.log('Using constructed URL from postId');
      return getImageUrl(`posts/${item.post}/thumbnail.jpg`);
    }

    return null;
  };

  const thumbnailUrl = getThumbnailUrl();
  if (!thumbnailUrl) {
    console.log('No thumbnail URL found');
    return null;
  }

  return (
    <View style={styles.thumbnailContainer}>
      {isLoading && (
        <SkeletonLoader 
          width={50} 
          height={50} 
          borderRadius={8} 
          style={{ position: 'absolute' }}
        />
      )}
      <Image
        source={{ uri: thumbnailUrl }}
        style={styles.thumbnail}
        onLoad={() => setIsLoading(false)}
      />
    </View>
  );
};

// Simple text post icon component
const TextPostIcon = () => {
  const { isDarkMode } = useTheme();
  return (
    <View style={[styles.textPostIcon, { backgroundColor: isDarkMode ? '#444' : '#e0e0e0' }]}>
      <MaterialCommunityIcons name="text-box-outline" size={24} color={isDarkMode ? "#FFFFFF" : "#333333"} />
    </View>
  );
};

const NotificationContent = ({ 
  item 
}: { 
  item: FormattedNotification; 
}): React.ReactElement => {
  const { isDarkMode } = useTheme();
  
  // Helper function to render post thumbnail
  const renderPostThumbnail = () => {
    return <PostThumbnail item={item} />;
  };
  
  // Render the left image (avatar or post thumbnail) based on notification type
  const renderLeftImage = () => {
    const { isDarkMode } = useTheme();
    
    // Default icon size
    const iconSize = 24;
    
    // Handle different notification types with appropriate visuals
    switch (item.type) {
      // User-focused notifications show the user's avatar
      case 'follow':
        return (
          <View style={styles.avatarWithBadge}>
            {item.sender && (
              <UserAvatar 
                profilePicture={item.sender.profilePicture} 
                userId={item.sender._id}
                size={50} 
              />
            )}
            <View style={[
              styles.notificationTypeBadge, 
              { backgroundColor: '#0d0d0d' } // Green for follows
            ]}>
              <MaterialCommunityIcons name="account-plus" size={12} color="#FFFFFF" />
            </View>
          </View>
        );
        
      case 'followRequest':
        return (
          <View style={styles.avatarWithBadge}>
            {item.sender && (
              <UserAvatar 
                profilePicture={item.sender.profilePicture} 
                userId={item.sender._id}
                size={50} 
              />
            )}
            <View style={[
              styles.notificationTypeBadge, 
              { backgroundColor: '#FF9800' } // Orange for requests
            ]}>
              <MaterialCommunityIcons name="account-clock" size={12} color="#FFFFFF" />
            </View>
          </View>
        );
        
      case 'followApproved':
        return (
          <View style={styles.avatarWithBadge}>
            {item.sender && (
              <UserAvatar 
                profilePicture={item.sender.profilePicture}
                userId={item.sender._id}
                size={50} 
              />
            )}
            <View style={[
              styles.notificationTypeBadge, 
              { backgroundColor: '#2196F3' } // Blue for approvals
            ]}>
              <MaterialCommunityIcons name="check-circle" size={12} color="#FFFFFF" />
            </View>
          </View>
        );
      
      // Post-related notifications - prioritize showing post thumbnail
      case 'like':
        // For likes, show post thumbnail or sender avatar for text posts
        return (
          <View style={styles.avatarWithBadge}>
            {item.postData?.mediaType === 'text' ? (
              <UserAvatar 
                profilePicture={item.sender?.profilePicture}
                userId={item.sender?._id}
                size={50}
              />
            ) : (
              renderPostThumbnail()
            )}
            <View style={[
              styles.notificationTypeBadge,
              { backgroundColor: '#0d0d0d' }
            ]}>
              <MaterialCommunityIcons name="heart" size={10} color="#FFFFFF" />
            </View>
          </View>
        );
        break;
        
      case 'comment':
        // For comments, show post thumbnail or sender avatar for text posts
        return (
          <View style={styles.avatarWithBadge}>
            {item.postData?.mediaType === 'text' ? (
              <UserAvatar 
                profilePicture={item.sender?.profilePicture}
                userId={item.sender?._id}
                size={50}
              />
            ) : (
              renderPostThumbnail()
            )}
            <View style={[
              styles.notificationTypeBadge,
              { backgroundColor: '#0d0d0d' }
            ]}>
              <MaterialCommunityIcons name="comment" size={10} color="#FFFFFF" />
            </View>
          </View>
        );
        break;
        
      case 'reply':
        // For replies, show post thumbnail or sender avatar for text posts
        return (
          <View style={styles.avatarWithBadge}>
            {item.postData?.mediaType === 'text' ? (
              <UserAvatar 
                profilePicture={item.sender?.profilePicture}
                userId={item.sender?._id}
                size={50}
              />
            ) : (
              renderPostThumbnail()
            )}
            <View style={[
              styles.notificationTypeBadge,
              { backgroundColor: '#0d0d0d' }
            ]}>
              <MaterialCommunityIcons name="reply" size={10} color="#FFFFFF" />
            </View>
          </View>
        );
        break;
        
      case 'commentLike':
        // For comment likes, show post thumbnail or sender avatar for text posts
        return (
          <View style={styles.avatarWithBadge}>
            {item.postData?.mediaType === 'text' ? (
              <UserAvatar 
                profilePicture={item.sender?.profilePicture}
                userId={item.sender?._id}
                size={50}
              />
            ) : (
              renderPostThumbnail()
            )}
            <View style={[
              styles.notificationTypeBadge,
              { backgroundColor: '#0d0d0d' }
            ]}>
              <MaterialCommunityIcons name="comment-text-outline" size={10} color="#FFFFFF" />
            </View>
          </View>
        );
        break;
        
      case 'tag':
        // For tags, show post thumbnail or sender avatar for text posts
        return (
          <View style={styles.avatarWithBadge}>
            {item.postData?.mediaType === 'text' ? (
              <UserAvatar 
                profilePicture={item.sender?.profilePicture}
                userId={item.sender?._id}
                size={50}
              />
            ) : (
              renderPostThumbnail()
            )}
            <View style={[
              styles.notificationTypeBadge,
              { backgroundColor: '#607D8B' }
            ]}>
              <MaterialCommunityIcons name="at" size={12} color="#FFFFFF" />
            </View>
          </View>
        );
        break;
        
      // Default for any other notification types
      default:
        return item.sender ? (
          <UserAvatar 
            profilePicture={item.sender.profilePicture}
            userId={item.sender._id}
            size={50} 
          />
        ) : (
          <UserAvatar profilePicture={undefined} />
        );
    }
    
    // Fallback if none of the above cases returned a value
    return (
      <View style={styles.avatarWithBadge}>
        <UserAvatar profilePicture={undefined} size={50} />
      </View>
    );
  };

  return (
    <View 
      style={[
        styles.notificationItem, 
        { 
          backgroundColor: isDarkMode ? '#000000' : '#ffffff',
          borderBottomColor: isDarkMode ? '#1c1c1c' : '#e0e0e0' 
        },
        !item.read && {
          backgroundColor: isDarkMode ? 'rgba(52, 152, 219, 0.1)' : 'rgba(52, 152, 219, 0.05)'
        }
      ]}
    >
      {renderLeftImage()}
      <View style={styles.notificationContent}>
        <Text style={[styles.notificationText, { color: isDarkMode ? '#fff' : '#000' }]}>
          <Text style={[styles.username, { color: isDarkMode ? '#fff' : '#000' }]}>{item.sender?.username}</Text>
          {' '}{item.message}
        </Text>
        <Text style={[styles.timeAgo, { color: isDarkMode ? '#888' : '#666' }]}>{item.timeAgo}</Text>
      </View>
    </View>
  );
};

/**
 * Formats a notification for display
 */
const formatNotification = (notification: Notification): FormattedNotification => {
  // Avoid excessive logging in production, limit to essential data
  console.log('FORMATTING NOTIFICATION:', { 
    id: notification._id,
    type: notification.type,
    post: notification.post,
    hasPostData: !!notification.postData,
  });
  
  let message = '';
  let postType: 'text' | 'media' | 'video' | undefined;
  let postThumbnail: string | undefined;
    
  // Check for thumbnail in different sources, prioritizing the most specific
  try {
    // Check directly provided thumbnail from server
    if (notification.postData?.thumbnail) {
      console.log('  - Using thumbnail from postData');
      postThumbnail = notification.postData.thumbnail;
      
      // If the URL is not absolute, convert it to a full URL
      if (postThumbnail && !postThumbnail.startsWith('http')) {
        postThumbnail = getImageUrl(postThumbnail);
      }
    } 
    // Try to get from media items if available
    else if (notification.postData?.mediaItems && notification.postData.mediaItems.length > 0) {
      // Try to get thumbnail from media items variants
      const firstItem = notification.postData.mediaItems[0];
      if (firstItem && firstItem.variants?.thumbnail?.urls?.jpeg) {
        postThumbnail = firstItem.variants.thumbnail.urls.jpeg;
        console.log('  - Using thumbnail variant from mediaItems');
        
        // If the URL is not absolute, convert it to a full URL
        if (postThumbnail && !postThumbnail.startsWith('http')) {
          postThumbnail = getImageUrl(postThumbnail);
        }
      } else if (firstItem && firstItem.variants?.medium?.urls?.jpeg) {
        postThumbnail = firstItem.variants.medium.urls.jpeg;
        console.log('  - Using medium variant from mediaItems');
        
        // If the URL is not absolute, convert it to a full URL
        if (postThumbnail && !postThumbnail.startsWith('http')) {
          postThumbnail = getImageUrl(postThumbnail);
        }
      }
    } 
    // Fallback to post ID if we have it
    else if (notification.post) {
      // Fallback to standard CloudFront path
      postThumbnail = getImageUrl(`posts/${notification.post}/thumbnail.jpg`);
      console.log('  - Using default CloudFront path for thumbnail');
    }
  } catch (error) {
    console.error('Error determining thumbnail:', error);
    // If we encounter any errors, ensure we still have a default path if post ID exists
    if (notification.post && !postThumbnail) {
      postThumbnail = getImageUrl(`posts/${notification.post}/thumbnail.jpg`);
    }
  }
  
  // Determine if this is a post with media
  const isMediaPost = notification.postData?.mediaType === 'image' || 
                     notification.postData?.mediaType === 'video' ||
                    (notification.postData?.content?.type === 'media');
  
  console.log('  - POST TYPE:', isMediaPost ? 'MEDIA' : 'TEXT');
  console.log('  - THUMBNAIL:', postThumbnail);
  
  // Set message based on notification type
  switch (notification.type) {
    case 'follow':
      message = 'started following you';
      break;
      
    case 'followRequest':
      message = 'requested to follow you';
      break;
      
    case 'followApproved':
      message = 'approved your follow request';
      break;
      
    case 'like':
      message = 'liked your post';
      postType = isMediaPost ? 
                (notification.postData?.mediaType === 'video' ? 'video' : 'media') : 
                'text';
      break;
      
    case 'comment':
      message = 'commented on your post';
      postType = isMediaPost ? 
                (notification.postData?.mediaType === 'video' ? 'video' : 'media') : 
                'text';
      break;
      
    case 'reply':
      message = 'replied to your comment';
      postType = isMediaPost ? 
                (notification.postData?.mediaType === 'video' ? 'video' : 'media') : 
                'text';
      break;
      
    case 'commentLike':
      message = 'liked your comment';
      postType = isMediaPost ? 
                (notification.postData?.mediaType === 'video' ? 'video' : 'media') : 
                'text';
      break;
      
    case 'tag':
      message = 'mentioned you in a post';
      postType = isMediaPost ? 
                (notification.postData?.mediaType === 'video' ? 'video' : 'media') : 
                'text';
      break;
      
    default:
      message = 'interacted with your content';
  }
  
  // For all post-related notifications, ensure we have the post type
  if (['like', 'comment', 'reply', 'tag'].includes(notification.type) && !postType) {
    // Default to text if we don't have specific media type info
    postType = 'text';
  }
  
  return {
    ...notification,
    message,
    timeAgo: formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true }),
    postType,
    postThumbnail
  };
  };
  
  const ActivityScreen = ({ navigation }: Props) => {
    const [notifications, setNotifications] = useState<FormattedNotification[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [paymentPastDue, setPaymentPastDue] = useState(false);
    const [dropdownVisible, setDropdownVisible] = useState(false);
    const { onNotification } = useSocket();
  const { isAuthenticated, user } = useAuth();
  const { theme, isDarkMode } = useTheme();
  
    // Modified function to avoid unnecessary API calls
    const checkPostExists = async (postId: string): Promise<boolean> => {
      if (!postId) return false;
      
      // Skip actual API call to prevent 404 errors in logs
      // The post screen can handle showing errors for non-existent posts
      return true;
    };
    
    // Filter out notifications with deleted posts
    const filterValidNotifications = async (notifications: FormattedNotification[]): Promise<FormattedNotification[]> => {
      // Create array of promises for checking post existence
      const validationPromises = notifications.map(async (notification) => {
        // Skip validation for non-post related notifications
        if (!['like', 'comment', 'reply', 'commentLike', 'tag'].includes(notification.type)) {
          return { notification, isValid: true };
        }
        
        // Check if the post exists
        const postId = notification.post || notification.postData?.postId;
        if (!postId) {
          return { notification, isValid: false };
        }
        
        const exists = await checkPostExists(postId);
        return { notification, isValid: exists };
      });
      
      // Wait for all validation checks to complete
      const validationResults = await Promise.all(validationPromises);
      
      // Filter out notifications with deleted posts
      return validationResults
        .filter(result => result.isValid)
        .map(result => result.notification);
    };
  
    // Update the unread count
    const updateUnreadCount = useCallback(async () => {
      if (!isAuthenticated) return;
      
      try {
        const count = await NotificationService.getUnreadCount();
        console.log('Fetched unread count:', count);
        // Only update UI if there's actually a change
        if (count !== unreadCount) {
          setUnreadCount(count);
        }
      } catch (error) {
        console.error('Failed to fetch unread count:', error);
      }
    }, [isAuthenticated, unreadCount]);
  
    const fetchNotifications = async () => {
      // Skip API calls if not authenticated
      if (!isAuthenticated) {
        setLoading(false);
        setRefreshing(false);
        setNotifications([]);
        return;
      }
      
      try {
        setLoading(true);
        const data = await NotificationService.getNotifications();
        
        // Format all notifications first
        const formattedNotifications = data.map(formatNotification);
        
        // Then filter out notifications with deleted posts
        const validNotifications = await filterValidNotifications(formattedNotifications);
        
        setNotifications(validNotifications);
        
        // Update unread count
        updateUnreadCount();
      } catch (error) {
        // Only log errors if still authenticated
        if (isAuthenticated) {
          console.error('Failed to fetch notifications:', error);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    };
  
    // Listen for real-time notifications
    useEffect(() => {
      const unsubscribe = onNotification(async (newNotification) => {
        // Format notification
        const formattedNotification = formatNotification(newNotification);
        
        // For post-related notifications, verify post exists before adding
        if (['like', 'comment', 'reply', 'commentLike', 'tag'].includes(formattedNotification.type)) {
          const postId = formattedNotification.post || formattedNotification.postData?.postId;
          if (postId) {
            const exists = await checkPostExists(postId);
            if (!exists) {
              console.log('Ignoring notification for deleted post:', postId);
              return; // Skip this notification
            }
          }
        }
        
        // Add validated notification to the list
        setNotifications(prev => [formattedNotification, ...prev]);
        
        // Update unread count
        updateUnreadCount();
      });
      
      return unsubscribe;
    }, [onNotification, updateUnreadCount]);
  
    // Hide status bar when screen comes into focus
    useFocusEffect(
      useCallback(() => {
        StatusBar.setHidden(true);
        
        return () => {
          StatusBar.setHidden(false);
        };
      }, [])
    );

    // Fetch notifications when screen comes into focus or auth state changes
    useFocusEffect(
      useCallback(() => {
        if (isAuthenticated) {
          fetchNotifications();
        } else {
          // Reset state when logged out
          setNotifications([]);
          setLoading(false);
          setRefreshing(false);
          setUnreadCount(0);
        }
      }, [isAuthenticated])
    );
  
    const handleRefresh = () => {
      if (isAuthenticated) {
        setRefreshing(true);
        fetchNotifications();
      }
    };
  
    const handleDeleteNotification = async (notificationId: string) => {
      if (!isAuthenticated) return;
      
      try {
        // Remove from UI immediately for better responsiveness
        const deletedNotification = notifications.find(n => n._id === notificationId);
        setNotifications(prev => prev.filter(n => n._id !== notificationId));
        
        // If the deleted notification was unread, update unread count
        if (deletedNotification && !deletedNotification.read) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }
        
        // Call API to delete notification
        await NotificationService.deleteNotification(notificationId);
        
        // Refresh unread count from server to ensure accuracy
        updateUnreadCount();
      } catch (error) {
        console.error('Error deleting notification:', error);
        
        // If deletion fails, refresh to restore state
        fetchNotifications();
      }
    };
  
    const handleFollowRequestAction = async (notification: FormattedNotification, approve: boolean) => {
      if (!isAuthenticated) return;
      
      try {
        // Find the follow request ID from the notification
        const requestId = (notification as any).requestId;
        
        if (!requestId) {
          console.error('Follow request ID not found in notification');
          return;
        }
        
        if (approve) {
          // Approve the follow request
          await FollowRequestService.approveRequest(requestId);
        } else {
          // Reject the follow request
          await FollowRequestService.rejectRequest(requestId);
        }
        
        // Remove the notification from the list
        setNotifications(prev => prev.filter(n => n._id !== notification._id));
        
      } catch (error) {
        console.error('Error handling follow request:', error);
      }
    };
  
    const handleNotificationPress = async (notification: FormattedNotification) => {
      if (!isAuthenticated) return;
      
      try {
        // Mark as read if not already read
        if (!notification.read) {
          await NotificationService.markAsRead(notification._id);
          
          // Update the local state
          setNotifications(prev => 
            prev.map(n => 
              n._id === notification._id ? { ...n, read: true } : n
            )
          );
        }
        
        // For post notifications, verify post still exists before navigating
        if (['like', 'comment', 'reply', 'commentLike', 'tag'].includes(notification.type)) {
          const postId = notification.post || notification.postData?.postId;
          if (postId) {
            const exists = await checkPostExists(postId);
            if (!exists) {
              // Post was deleted, alert user and remove the notification
              Alert.alert(
                'Post Unavailable',
                'This post has been deleted or is no longer available.',
                [
                  { 
                    text: 'OK',
                    onPress: () => {
                      // Remove this notification from the list
                      setNotifications(prev => prev.filter(n => n._id !== notification._id));
                      // Simply mark the notification as read since delete functionality isn't available
                      // This effectively hides it in most views
                      NotificationService.markAsRead(notification._id).catch((error: Error) => {
                        console.error('Failed to mark notification as read:', error);
                      });
                      
                      // For a more thorough solution, we could directly call the API to delete
                      try {
                        api.delete(`notifications/${notification._id}`).catch(err => {
                          console.log('API delete fallback failed:', err);
                        });
                      } catch (err) {
                        // Ignore errors, this is just a best-effort cleanup
                      }
                    }
                  }
                ]
              );
              return;
            }
          }
        }
        
        // Navigate based on notification type
        switch (notification.type) {
          case 'follow':
          case 'followApproved':
            // For follows, navigate to the sender's profile
            try {
              if (notification.sender?._id) {
                // Navigate to the sender's profile - ensure we specify the follower's userId
                console.log('Navigating to follower profile with ID:', notification.sender._id);
                (navigation as any).navigate('Profile', { 
                  userId: notification.sender._id,
                  username: notification.sender.username 
                });
              } else if (notification.senderId) {
                // Use senderId as fallback if the sender object isn't fully populated
                console.log('Navigating to follower profile with senderId:', notification.senderId);
                (navigation as any).navigate('Profile', { 
                  userId: notification.senderId 
                });
              } else {
                throw new Error('Sender information missing');
              }
            } catch (error) {
              console.error('Error navigating to profile:', error);
              // Fallback error handling
              Alert.alert(
                'Navigation Error',
                'Unable to view this profile. Please try again later.',
                [{ text: 'OK' }]
              );
            }
            break;
            
          case 'followRequest':
            // For follow requests, show a dialog to approve or reject
            if (notification.sender && notification.sender.username) {
              Alert.alert(
                'Follow Request',
                `${notification.sender.username} wants to follow you`,
                [
                  {
                    text: 'Ignore',
                    style: 'cancel'
                  },
                  {
                    text: 'Reject',
                    onPress: () => handleFollowRequestAction(notification, false)
                  },
                  {
                    text: 'Approve',
                    onPress: () => handleFollowRequestAction(notification, true)
                  }
                ]
              );
            }
            break;
            
          case 'like':
          case 'comment':
          case 'tag':
            // For post-related notifications, navigate to the post
            if (notification.post) {
              (navigation as any).navigate('Post', { postId: notification.post });
            } else if (notification.postData?.postId) {
              (navigation as any).navigate('Post', { postId: notification.postData.postId });
            }
            break;
            
          case 'reply':
          case 'commentLike':
            // For comment-related notifications, navigate to the post with focus on the comment
            if (notification.post) {
              (navigation as any).navigate('Post', { 
                postId: notification.post,
                commentId: notification.comment
              });
            }
            break;
            
          default:
            console.log('Unknown notification type:', notification.type);
        }
      } catch (error) {
        console.error('Error handling notification:', error);
      }
    };
  
    const handleMarkAllAsRead = async () => {
      if (!isAuthenticated) return;
      
      try {
        await NotificationService.markAllAsRead();
        // Update all notifications to read in local state
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      } catch (error) {
        // Only log errors if still authenticated
        if (isAuthenticated) {
          console.error('Error marking all notifications as read:', error);
        }
      }
    };
  
    // Check for past-due subscription payments
    const checkSubscriptionStatus = useCallback(async () => {
      if (!isAuthenticated) return;
      
      try {
        const subscription = await subscriptionService.getCurrentSubscription();
        
        // Check if the subscription is past due
        if (subscription && subscription.status === 'past_due') {
          setPaymentPastDue(true);
        } else {
          setPaymentPastDue(false);
        }
      } catch (error) {
        console.error('Failed to check subscription status:', error);
      }
    }, [isAuthenticated]);
    
    // Check subscription status when screen comes into focus
    useFocusEffect(
      useCallback(() => {
        if (isAuthenticated) {
          checkSubscriptionStatus();
        }
      }, [isAuthenticated, checkSubscriptionStatus])
    );
  
  const handlePaymentIssue = () => {
    // Navigate to the subscription screen
    (navigation as any).navigate('Settings', {
      screen: 'Subscription',
    });
  };

  // Function to delete all notifications
  const handleDeleteAll = () => {
    if (!isAuthenticated) return;
    
    try {
      // Use the reusable confirmation dialog
      showConfirmationDialog({
        title: 'Delete All Notifications',
        message: 'Are you sure you want to delete all notifications? This cannot be undone.',
        confirmText: 'Delete All',
        confirmStyle: 'destructive',
        onCancel: () => {
          // Simply close the dropdown
          setDropdownVisible(false);
        },
        onConfirm: async () => {
          // Store IDs before clearing local state
          const notificationIds = notifications.map(n => n._id);
          
          // Clear local state first for immediate UI feedback
          setNotifications([]);
          setUnreadCount(0);
          
          // Delete each notification individually
          // Need to implement our own "delete all" since service doesn't have this method
          for (const id of notificationIds) {
            try {
              await NotificationService.deleteNotification(id);
            } catch (error) {
              console.error(`Error deleting notification ${id}:`, error);
            }
          }
          
          // Hide dropdown
          setDropdownVisible(false);
        }
      });
    } catch (error) {
      console.error('Error deleting all notifications:', error);
      // Reload notifications if there was an error
      fetchNotifications();
    }
  };
  
  // Close dropdown when touching outside
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (dropdownVisible) {
        setDropdownVisible(false);
        return true; // Prevent default back action
      }
      return false; // Allow default back action
    });
    
    return () => backHandler.remove();
  }, [dropdownVisible]);
    
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: isDarkMode ? '#000' : '#fff' }]}>
        <View style={[styles.header, { 
          borderBottomColor: isDarkMode ? '#2c2c2c' : '#e0e0e0'
        }]}>
          <Text style={[styles.headerTitle, { color: isDarkMode ? '#fff' : '#000' }]}>Activity</Text>
          
          {/* Manage button with long press functionality */}
          {notifications.length > 0 && (
            <>
              <TouchableOpacity 
                onPress={() => setDropdownVisible(!dropdownVisible)} 
                onLongPress={() => setDropdownVisible(true)}
                delayLongPress={300}
              >
                <Text style={styles.manageText}>Manage</Text>
              </TouchableOpacity>
              
              {/* Dropdown menu */}
              {dropdownVisible && (
                <View style={styles.dropdownMenu}>
                  {notifications.some(n => !n.read) && (
                    <TouchableOpacity 
                      style={styles.dropdownItem} 
                      onPress={() => {
                        handleMarkAllAsRead();
                        setDropdownVisible(false);
                      }}
                    >
                      <Text style={styles.dropdownItemText}>Mark all as read</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity 
                    style={[styles.dropdownItem, { borderBottomWidth: 0 }]} 
                    onPress={handleDeleteAll}
                  >
                    <Text style={[styles.dropdownItemText, { color: '#ff4d4d' }]}>Delete All</Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
        </View>
        
        {/* Payment past due notification banner */}
        {paymentPastDue && (
          <Pressable 
            style={styles.paymentBanner}
            onPress={handlePaymentIssue}
          >
            <MaterialCommunityIcons name="alert-circle" size={22} color="#FFFFFF" />
            <View style={styles.paymentBannerContent}>
              <Text style={styles.paymentBannerTitle}>Payment Past Due</Text>
              <Text style={styles.paymentBannerText}>
                Please update your payment method to continue your subscription.
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color="#FFFFFF" />
          </Pressable>
        )}
        
        {loading && !refreshing ? (
          <View style={[styles.loadingContainer, { backgroundColor: isDarkMode ? '#000' : '#fff' }]}>
            <ActivitySkeletonList />
          </View>
        ) : notifications.length === 0 ? (
          <View style={[styles.emptyContainer, { backgroundColor: isDarkMode ? '#000' : '#fff' }]}>
            <Text style={[styles.emptyText, { color: isDarkMode ? '#888' : '#666' }]}>No notifications yet</Text>
          </View>
        ) : (
          <FlatList
            data={notifications}
            renderItem={({ item }) => (
              <SwipeableNotification 
                item={item} 
                onPress={handleNotificationPress}
                onDelete={handleDeleteNotification}
                renderContent={(item) => <NotificationContent item={item} />}
              />
            )}
            keyExtractor={item => item._id}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={['#3498db']}
              />
            }
            contentContainerStyle={styles.listContent}
          />
        )}
      </SafeAreaView>
    );
  };
  
  export default ActivityScreen;

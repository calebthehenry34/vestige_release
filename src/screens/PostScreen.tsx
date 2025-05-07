import React, { useState, useEffect, useRef, useCallback } from 'react';
import ParsedText from 'react-native-parsed-text';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PostSkeletonLoader from '../components/Post/PostSkeletonLoader';
import { processComments } from '../utils/commentUtils';
import {
  Dimensions,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Share,
  Alert,
  ScrollView,
  TextInput,
  Animated,
  Platform, // Import Platform
  Keyboard,
  NativeSyntheticEvent,
  NativeScrollEvent,
  KeyboardAvoidingView,
} from 'react-native';
import { Image } from 'expo-image';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import SocialMediaPlayer from '../components/Post/SocialMediaPlayer';
import { extractSocialMediaContent } from '../utils/socialMediaUtils';
import { router, useLocalSearchParams } from 'expo-router'; // Import useRouter
import {
  Post,
  Comment,
  SimplifiedUser,
  isMediaPost,
  isVideoPost,
  isSharedVideoPost,
} from '../types/post'; // Import type guards
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
// Video Imports
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import WebView from 'react-native-webview';
import { getApiUrl } from '../config/config';
import postService from '../services/postService';
import userService from '../services/userService';
import { getMediaUrl, getImagePositioningStyle } from '../utils/imageUtils';
import ProfileAvatar from '../components/Common/ProfileAvatar';
import PostComments from '../components/Post/PostComments';
import EditCaptionModal from '../components/Post/EditCaptionModal';
// Removed duplicate Video import
import PopUpModal from '../components/Common/PopUpModal';
import LikesListModal from '../components/Post/LikesListModal';
import { format } from 'date-fns';
import EmojiKeyboard from 'rn-emoji-keyboard';
import * as Haptics from 'expo-haptics';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface Props {
  // route: RouteProp<MainStackParamList, 'Post'> & {
  //   params: {
  //     postId: string;
  //     onDelete?: (postId: string) => void;
  //   };
  // };
  // navigation: MainStackNavigationProp<'Post'>;
}

// Use the imported processComments function from utils

const PostScreen: React.FC<Props> = ({}) => {
  const params = useLocalSearchParams();
  const postId = params?.postId as string;

  const [post, setPost] = useState<
    | (Post & {
        likes: SimplifiedUser[];
        comments: Comment[];
      })
    | null
  >(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [showEditCaption, setShowEditCaption] = useState(false);
  const [imageDimensions, setImageDimensions] = useState({
    width: SCREEN_WIDTH,
    height: Math.min(SCREEN_WIDTH * 0.75, SCREEN_HEIGHT * 0.6),
  });
  const { isDarkMode } = useTheme();
  const { user } = useAuth();
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [comment, setComment] = useState('');
  const [showFixedCommentInput, setShowFixedCommentInput] = useState(false);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const animatedBottom = useRef(new Animated.Value(-60)).current;
  const commentInputRef = useRef<TextInput>(null);
  const [isEmojiKeyboardVisible, setIsEmojiKeyboardVisible] = useState(false);
  const [showLikesModal, setShowLikesModal] = useState(false);
  const heartAnimationRef = useRef<LottieView>(null);
  const videoRef = useRef<Video>(null); // Add videoRef

  const [heartScale] = useState(new Animated.Value(1));
  const { settings, settingsVersion } = useSettings();

  // This effect will run whenever settings are updated
  useEffect(() => {
    console.log('PostScreen: Settings updated, version:', settingsVersion);
  }, [settingsVersion]);

  const animateHeart = () => {
    heartScale.setValue(1); // Reset to initial size
    Animated.sequence([
      Animated.timing(heartScale, {
        toValue: 1.3,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(heartScale, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Load liked and bookmarked states from AsyncStorage
  useEffect(() => {
    const loadPersistentStates = async () => {
      if (!post?._id) return;

      try {
        // Load liked state
        const likedPostsJson =
          (await AsyncStorage.getItem('likedPosts')) || '{}';
        const likedPosts = JSON.parse(likedPostsJson);

        // If there's a mismatch between server state and stored state, use stored state
        if (post.liked !== Boolean(likedPosts[post._id])) {
          console.log('Restoring liked state from AsyncStorage:', {
            postId: post._id,
            stored: Boolean(likedPosts[post._id]),
            server: post.liked,
          });

          setPost((prev) => ({
            ...prev!,
            liked: Boolean(likedPosts[post._id]),
          }));
        }

        // Load bookmarked state
        const bookmarkedPostsJson =
          (await AsyncStorage.getItem('bookmarkedPosts')) || '{}';
        const bookmarkedPosts = JSON.parse(bookmarkedPostsJson);

        // If there's a mismatch between server state and stored state, use stored state
        if (post.bookmarked !== Boolean(bookmarkedPosts[post._id])) {
          console.log('Restoring bookmarked state from AsyncStorage:', {
            postId: post._id,
            stored: Boolean(bookmarkedPosts[post._id]),
            server: post.bookmarked,
          });

          setPost((prev) => ({
            ...prev!,
            bookmarked: Boolean(bookmarkedPosts[post._id]),
          }));
        }
      } catch (error) {
        console.error(
          'Failed to load persistent states from AsyncStorage:',
          error
        );
      }
    };

    loadPersistentStates();
  }, [post?._id]);

  const handleLikesPress = async () => {
    // Check if user can view likes based on post ownership
    const isPostOwner = user?.id === post?.user?._id;

    try {
      // If current user is the post owner, they can always see likes
      if (isPostOwner) {
        console.log('Opening likes modal as post owner');
        if (Platform.OS !== 'web') {
          // Platform check
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        setShowLikesModal(true);
        return;
      }

      // We need to check the post owner's settings
      // Fetch post owner settings to check if likes are visible
      const postOwnerId = post?.user?._id;
      if (!postOwnerId) {
        console.error('Post owner ID not found');
        return;
      }

      // Get the post owner's user info to check their privacy settings
      const postOwner = await userService.getProfile(post.user.username);

      // Log the settings to help with debugging
      console.log('Post owner settings:', {
        username: post.user.username,
        userId: postOwnerId,
        settingsExists: !!postOwner?.settings,
        privacyExists: !!postOwner?.settings?.privacy,
        showLikesModalValue: postOwner?.settings?.privacy?.showLikesModal,
      });

      // Check if showLikesModal is EXPLICITLY false
      // This allows the modal by default unless specifically turned off
      const isShowLikesModalDisabled =
        postOwner?.settings?.privacy?.showLikesModal === false;

      if (!isShowLikesModalDisabled) {
        console.log('Opening likes modal - setting is not explicitly disabled');
        if (Platform.OS !== 'web') {
          // Platform check
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        setShowLikesModal(true);
      } else {
        // Provide haptic feedback to indicate the action was received but not allowed
        console.log('Likes viewing is explicitly disabled by the post owner');
        if (Platform.OS !== 'web') {
          // Platform check
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
        // You could show a temporary toast message here if desired
        // Toast.show({ type: 'info', text1: 'The post owner has disabled viewing likes' });
      }
    } catch (error) {
      console.error('Error checking post privacy settings:', error);
      // On error, default to allowing the modal
      console.log('Error occurred, defaulting to showing modal');
      if (Platform.OS !== 'web') {
        // Platform check
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      setShowLikesModal(true);
    }
  };

  // Replace the handleImageLoad function to work with Expo Image
  const handleImageLoad = () => {
    try {
      // With Expo Image, we don't need to manually calculate dimensions
      // as it handles aspect ratio preservation automatically
      setImageLoading(false);
      setImageError(false);
    } catch (error) {
      console.error('Error processing image load event:', error);
      setImageError(true);
      setImageLoading(false);
    }
  };

  const handleImageError = () => {
    setImageError(true);
    setImageLoading(false);
  };

  const handleCommentSubmit = async (
    updatedPost: Post & {
      likes: SimplifiedUser[];
      comments: Comment[];
    }
  ) => {
    // Process comments to ensure proper nesting
    const processedComments = processComments(updatedPost.comments);

    // Update post with processed comments
    setPost({
      ...updatedPost,
      comments: processedComments,
    });

    console.log('Updated post comments via handleCommentSubmit:', {
      count: processedComments.length,
      replyCount: processedComments.reduce(
        (total: number, comment: Comment) =>
          total + (comment.replies?.length || 0),
        0
      ),
    });

    setComment('');
  };

  const handleFixedCommentSubmit = async () => {
    if (!comment.trim() || !post?._id || !user?.id) return;

    try {
      const trimmedComment = comment.trim();
      setComment('');
      Keyboard.dismiss();

      // Special handling for replies to ensure proper hierarchy
      if (replyTo?._id) {
        console.log('Submitting reply to comment:', replyTo._id);

        // Optimistically update the UI for better user experience
        const optimisticId = `temp-${Date.now()}`;
        const optimisticReply: Comment = {
          _id: optimisticId,
          content: trimmedComment,
          user: {
            _id: user.id,
            username: user.username,
            profilePicture: user.profilePicture,
          },
          likes: [],
          createdAt: new Date().toISOString(),
          isOptimistic: true,
        };

        // Create a modified comments array with the optimistic reply properly nested
        const updatedComments = post.comments.map((c) => {
          if (c._id === replyTo._id) {
            return {
              ...c,
              replies: [...(c.replies || []), optimisticReply],
            };
          }
          return c;
        });

        // Update the post with optimistic data for immediate feedback
        setPost((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            comments: updatedComments,
          };
        });

        try {
          // Make the actual API call
          const serverUpdatedPost = await postService.addComment(
            post._id,
            trimmedComment,
            replyTo._id
          );

          // Process the server response to ensure replies are properly nested
          const processedComments = serverUpdatedPost.comments
            .map((c) => {
              // If this is the parent comment that was replied to, find the server's version of our reply
              if (c._id === replyTo._id) {
                // Find the newly added reply in the server response
                const serverReply = serverUpdatedPost.comments.find(
                  (comment) =>
                    comment.user?._id === user.id &&
                    comment.content === trimmedComment &&
                    !post.comments.some((pc) => pc._id === comment._id)
                );

                if (serverReply) {
                  // Replace the optimistic reply with the server's version
                  return {
                    ...c,
                    replies: [
                      ...(c.replies || []).filter(
                        (r) => r._id !== optimisticId
                      ),
                      {
                        ...serverReply,
                        parentCommentId: replyTo._id,
                      },
                    ],
                  };
                }
              }
              // Don't include the loose reply comment at the top level
              if (
                c.user?._id === user.id &&
                c.content === trimmedComment &&
                !post.comments.some((pc) => pc._id === c._id) &&
                c._id !== optimisticId
              ) {
                return null;
              }
              return c;
            })
            .filter(Boolean) as Comment[];

          // Update post with the processed comments
          setPost((prev) => {
            if (!prev) return prev;
            return {
              ...serverUpdatedPost,
              comments: processedComments,
            };
          });

          // Send notification for reply
          if (replyTo?.user?._id && replyTo.user._id !== user.id) {
            console.log('Sending reply notification to:', replyTo.user._id);
            await postService.sendNotification({
              type: 'comment_reply',
              commentId: replyTo._id,
              userId: replyTo.user._id,
            });
            // Provide haptic feedback when reply is sent
            if (Platform.OS !== 'web') {
              // Platform check
              Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success
              );
            }
          }
        } catch (error) {
          console.error('Error submitting reply:', error);
          // Revert optimistic update if there was an error
          setPost((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              comments: prev.comments.map((c) => {
                if (c._id === replyTo._id) {
                  return {
                    ...c,
                    replies: (c.replies || []).filter(
                      (r) => r._id !== optimisticId
                    ),
                  };
                }
                return c;
              }),
            };
          });
          Alert.alert('Error', 'Failed to post reply. Please try again.');
        }
      } else {
        // Regular comment (not a reply)
        try {
          // Add the comment
          const updatedPost = await postService.addComment(
            post._id,
            trimmedComment
          );

          // Process comments to ensure proper nesting
          const processedComments = processComments(updatedPost.comments);

          // Update post with processed comments
          setPost({
            ...updatedPost,
            comments: processedComments,
          });

          console.log('Added regular comment, updated comments:', {
            count: processedComments.length,
            replyCount: processedComments.reduce(
              (total: number, comment: Comment) =>
                total + (comment.replies?.length || 0),
              0
            ),
          });

          // Send notification for comment to post owner
          if (post.user?._id && post.user._id !== user.id) {
            // Make sure there are comments before trying to access the last one
            const lastComment =
              updatedPost.comments && updatedPost.comments.length > 0
                ? updatedPost.comments[updatedPost.comments.length - 1]
                : null;

            if (lastComment && lastComment._id) {
              console.log(
                'Sending comment notification to post owner:',
                post.user._id
              );
              await postService.sendNotification({
                type: 'new_comment',
                commentId: lastComment._id,
                userId: post.user._id,
              });
              // Provide haptic feedback when comment is sent
              if (Platform.OS !== 'web') {
                // Platform check
                Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success
                );
              }
            }
          }
        } catch (error) {
          console.error('Error submitting comment:', error);
          Alert.alert('Error', 'Failed to post comment. Please try again.');
        }
      }

      // Clear reply state
      setReplyTo(null);

      // Scroll to the bottom to show the new comment
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 300);
    } catch (error) {
      console.error('Error submitting comment:', error);
      Alert.alert('Error', 'Failed to post comment. Please try again.');
    }
  };

  const handleReply = (comment: Comment) => {
    if (!comment?.user?._id || !comment?.user?.username || !user?.id) return;

    console.log('Switching reply target to:', comment.user.username);

    // Always set the reply state, even if we're already replying to someone
    // Force a state update by creating a new object
    setReplyTo({ ...comment });

    // Provide immediate feedback
    if (Platform.OS !== 'web') {
      // Platform check
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    // Always show the fixed input
    setShowFixedCommentInput(true);

    // Focus the input with a shorter delay
    setTimeout(() => {
      commentInputRef.current?.focus();
    }, 100);
  };

  const handleEmojiSelected = (emoji: any) => {
    setComment((prevComment) => prevComment + emoji.emoji);
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString();
  };

  useEffect(() => {
    // Animation for the fixed comment input
    if (showFixedCommentInput) {
      Animated.spring(animatedBottom, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: false,
      }).start();
    } else {
      Animated.timing(animatedBottom, {
        toValue: -90,
        duration: 200,
        useNativeDriver: false,
      }).start();
    }
  }, [showFixedCommentInput, animatedBottom]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const scrollOffset = event.nativeEvent.contentOffset.y;
      if (scrollOffset > 10) {
        setShowFixedCommentInput(true);
      } else {
        setShowFixedCommentInput(true);
      }
    },
    []
  );

  useEffect(() => {
    const fetchPost = async () => {
      try {
        setIsLoading(true);

        // Force clear AsyncStorage cache for this post to ensure fresh data
        try {
          await AsyncStorage.removeItem(`post_cache_${postId}`);
          console.log('Cleared post cache for:', postId);
        } catch (cacheError) {
          console.error('Failed to clear post cache:', cacheError);
        }

        // Explicitly call getPost with includeComments=true to ensure comments are loaded immediately
        console.log('Fetching post with ID:', postId);
        const fetchedPost = await postService.getPost(postId);

        console.log('Fetched post data:', {
          id: fetchedPost._id,
          caption: fetchedPost.caption,
          content: fetchedPost.content,
          commentsCount: fetchedPost.comments?.length || 0,
          hasComments: Boolean(fetchedPost.comments),
          commentSample: fetchedPost.comments?.[0]
            ? `First comment by ${fetchedPost.comments[0].user?.username || 'unknown'}: ${fetchedPost.comments[0].content?.substring(0, 20)}...`
            : 'No comments',
        });

        // Process comments to ensure replies are properly nested
        const processedComments = processComments(fetchedPost.comments || []);

        // Always ensure comments are properly initialized as an array
        const postWithComments = {
          ...fetchedPost,
          comments: processedComments,
        };

        console.log(
          'Processed comments with replies:',
          processedComments.reduce(
            (total: number, comment: Comment) =>
              total + (comment.replies?.length || 0),
            0
          )
        );

        // Log the liked status to help with debugging
        console.log('Post liked status from server:', {
          postId: fetchedPost._id,
          liked: fetchedPost.liked,
          likesCount: fetchedPost.likesCount,
        });

        // Check for locally stored states
        try {
          // Check liked state
          const likedPostsJson =
            (await AsyncStorage.getItem('likedPosts')) || '{}';
          const likedPosts = JSON.parse(likedPostsJson);

          // If the post is in our locally liked posts, use that state
          if (likedPosts[fetchedPost._id]) {
            console.log(
              `Post ${fetchedPost._id} found in local storage as liked`
            );
            postWithComments.liked = true;
          } else if (typeof fetchedPost.liked === 'boolean') {
            // Otherwise use server state if available
            console.log(
              `Setting initial like state for post ${fetchedPost._id} to server value: ${fetchedPost.liked}`
            );
            postWithComments.liked = fetchedPost.liked;
          } else {
            console.warn(
              `No liked state from server for post ${fetchedPost._id}, defaulting to false`
            );
            postWithComments.liked = false;
          }

          // Check bookmarked state
          const bookmarkedPostsJson =
            (await AsyncStorage.getItem('bookmarkedPosts')) || '{}';
          const bookmarkedPosts = JSON.parse(bookmarkedPostsJson);

          // If the post is in our locally bookmarked posts, use that state
          if (bookmarkedPosts[fetchedPost._id]) {
            console.log(
              `Post ${fetchedPost._id} found in local storage as bookmarked`
            );
            postWithComments.bookmarked = true;
          } else if (typeof fetchedPost.bookmarked === 'boolean') {
            // Otherwise use server state if available
            console.log(
              `Setting initial bookmark state for post ${fetchedPost._id} to server value: ${fetchedPost.bookmarked}`
            );
            postWithComments.bookmarked = fetchedPost.bookmarked;
          } else if (typeof fetchedPost.saved === 'boolean') {
            // Check for 'saved' property as an alternative (API might use 'saved' instead of 'bookmarked')
            console.log(
              `Using 'saved' property for bookmark state: ${fetchedPost.saved}`
            );
            postWithComments.bookmarked = fetchedPost.saved;
          } else {
            console.warn(
              `No bookmark state from server for post ${fetchedPost._id}, defaulting to false`
            );
            postWithComments.bookmarked = false;
          }
        } catch (storageError) {
          console.error('Failed to check local storage:', storageError);
          // Fall back to server values if storage check fails
          if (typeof fetchedPost.liked === 'boolean') {
            postWithComments.liked = fetchedPost.liked;
          } else {
            postWithComments.liked = false;
          }

          if (typeof fetchedPost.bookmarked === 'boolean') {
            postWithComments.bookmarked = fetchedPost.bookmarked;
          } else if (typeof fetchedPost.saved === 'boolean') {
            postWithComments.bookmarked = fetchedPost.saved;
          } else {
            postWithComments.bookmarked = false;
          }
        }

        setPost(postWithComments);

        // Always keep the comment input hidden initially regardless of comment count
        setShowFixedCommentInput(false);

        // Track post view for engagement metrics
        if (fetchedPost?._id) {
          await postService.trackPostView(fetchedPost._id);
        }
      } catch (error: unknown) {
        console.error('Error fetching post:', error);
        if (error instanceof Error) {
          setError(error.message);
        } else {
          setError('An unknown error occurred');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchPost();
  }, [postId]);

  // Add prefetching logic for post images
  useEffect(() => {
    if (!post) return;

    const prefetchImages = async () => {
      try {
        // Prefetch post media images if they exist
        if (
          isMediaPost(post.content) &&
          post.content.mediaType === 'image' &&
          post.content.mediaItems?.length > 0
        ) {
          const imageUrl = getMediaUrl(post.content.mediaItems[0]);
          if (imageUrl) {
            await Image.prefetch(imageUrl);
            console.log('Prefetched post image:', imageUrl);
          }
        }

        // Prefetch longform cover image if it exists
        if (
          post.content?.type === 'text' &&
          post.content.format === 'longform' &&
          post.content.coverImage
        ) {
          const coverImageUrl = getMediaUrl(post.content.coverImage);
          if (coverImageUrl) {
            await Image.prefetch(coverImageUrl);
            console.log('Prefetched cover image:', coverImageUrl);
          }
        }

        // Prefetch user profile image
        if (post.user?.profilePicture) {
          await Image.prefetch(getMediaUrl(post.user.profilePicture));
          console.log('Prefetched profile image:', post.user.username);
        }
      } catch (error) {
        console.error('Error prefetching images:', error);
      }
    };

    prefetchImages();
  }, [post?._id]);

  useEffect(() => {
    // Dynamically adjust image dimensions based on post content when available
    if (
      post &&
      isMediaPost(post.content) &&
      post.content.mediaType === 'image' &&
      post.content.mediaItems?.length > 0
    ) {
      const mediaItem = post.content.mediaItems[0];

      // If we have width and height metadata in the media item, use it
      if (
        mediaItem?.width &&
        mediaItem?.height &&
        mediaItem.width > 0 &&
        mediaItem.height > 0
      ) {
        const aspectRatio = mediaItem.width / mediaItem.height;
        const calculatedHeight = SCREEN_WIDTH / aspectRatio;

        // Cap height to avoid overly tall images
        const maxHeight = SCREEN_HEIGHT * 0.8;

        setImageDimensions({
          width: SCREEN_WIDTH,
          height: Math.min(calculatedHeight, maxHeight),
        });

        console.log('Adjusted image dimensions from metadata:', {
          width: SCREEN_WIDTH,
          height: Math.min(calculatedHeight, maxHeight),
          originalAspect: aspectRatio,
        });
      }
    }
  }, [post?._id]);

  if (isLoading) {
    return <PostSkeletonLoader />;
  }

  if (error) {
    return (
      <View
        style={[
          styles.errorContainer,
          { backgroundColor: isDarkMode ? '#000000' : '#ffffff' },
        ]}
      >
        <Text
          style={[
            styles.errorText,
            { color: isDarkMode ? '#ffffff' : '#000000' },
          ]}
        >
          {error}
        </Text>
      </View>
    );
  }

  if (!post) {
    return null;
  }

  // --- getVideoInfo logic copied and adapted from VideoPostScreen ---
  const getVideoInfo = () => {
    if (!post?.content || typeof post.content !== 'object') {
      console.log('[PostScreen] No content found in post');
      return { type: 'none' as const };
    }

    // Handle SharedVideoPost first
    if (isSharedVideoPost(post.content) && post.content.videoUrl) {
      if (
        post.content.videoUrl.includes('youtube.com') ||
        post.content.videoUrl.includes('youtu.be')
      ) {
        const videoId = post.content.videoUrl.match(
          /(?:youtube\.com\/(?:.*?[?&]v=|embed\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
        )?.[1];
        if (videoId) {
          return {
            type: 'youtube' as const,
            url: `https://www.youtube.com/embed/${videoId}?playsinline=1&autoplay=1`,
          };
        }
      } else if (post.content.videoUrl.includes('vimeo.com')) {
        const videoId = post.content.videoUrl.match(/vimeo\.com\/(\d+)/)?.[1];
        if (videoId) {
          return {
            type: 'vimeo' as const,
            url: `https://player.vimeo.com/video/${videoId}?autoplay=1`,
          };
        }
      } else {
        // Assume direct URL if not YouTube/Vimeo
        return { type: 'direct' as const, url: post.content.videoUrl };
      }
    }

    // For MediaPost format (uploaded videos)
    else if (isMediaPost(post.content) && post.content.mediaType === 'video') {
      const mediaItem = post.content.mediaItems[0];
      if (mediaItem?.variants?.original?.urls?.video) {
        return {
          type: 'direct' as const,
          url: mediaItem.variants.original.urls.video,
        };
      }
    }

    // For legacy VideoPost format
    else if (isVideoPost(post.content) && post.content.videoUrl) {
      if (
        post.content.videoUrl.includes('youtube.com') ||
        post.content.videoUrl.includes('youtu.be')
      ) {
        const videoId = post.content.videoUrl.match(
          /(?:youtube\.com\/(?:.*?[?&]v=|embed\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
        )?.[1];
        if (videoId) {
          return {
            type: 'youtube' as const,
            url: `https://www.youtube.com/embed/${videoId}?playsinline=1&autoplay=1`,
          };
        }
      } else if (post.content.videoUrl.includes('vimeo.com')) {
        const videoId = post.content.videoUrl.match(/vimeo\.com\/(\d+)/)?.[1];
        if (videoId) {
          return {
            type: 'vimeo' as const,
            url: `https://player.vimeo.com/video/${videoId}?autoplay=1`,
          };
        }
      } else {
        return { type: 'direct' as const, url: post.content.videoUrl };
      }
    }

    console.log(
      '[PostScreen] No video URL found for post content type:',
      post.content.type
    );
    return { type: 'none' as const };
  };
  // --- End getVideoInfo ---

  const videoInfo = getVideoInfo(); // Call the function to get video details

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <View
        style={[
          styles.container,
          {
            backgroundColor: isDarkMode ? '#000000' : '#ffffff',
          },
        ]}
      >
        {/* Header with menu button */}
        <View
          style={[
            styles.emptyHeader,
            { backgroundColor: isDarkMode ? '#000000' : '#ffffff' },
          ]}
        >
          <View style={styles.headerContent}>
            <TouchableOpacity
              onPress={() => {
                if (Platform.OS === 'web') {
                  window.history.back(); // Use browser history for web
                } else {
                  router.back(); // Use expo-router's back method for native
                }
              }}
              style={styles.headerBackButton}
            >
              <Ionicons
                name="arrow-back"
                size={20}
                color={isDarkMode ? '#ffffff' : '#000000'}
              />
            </TouchableOpacity>
            <View style={{ flex: 1 }} />
            <TouchableOpacity
              onPress={() => setShowMenu(true)}
              style={styles.headerMenuButton}
            >
              <MaterialCommunityIcons
                name="dots-horizontal"
                size={24}
                color={isDarkMode ? '#ffffff' : '#000000'}
              />
            </TouchableOpacity>
          </View>
        </View>
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
        >
          {/* --- Updated Media Rendering Logic --- */}
          {post.content && (
            <View style={styles.mediaContainer}>
              {/* Image Handling with Expo Image */}
              {isMediaPost(post.content) &&
                post.content.mediaType === 'image' &&
                post.content.mediaItems &&
                post.content.mediaItems.length > 0 &&
                post.content.mediaItems[0]?.type === 'image' && (
                  <View style={styles.imageContainer}>
                    {imageLoading && (
                      <View style={styles.loadingOverlay}>
                        <ActivityIndicator size="small" color="#ffffff" />
                      </View>
                    )}
                    {imageError ? (
                      <View style={styles.errorOverlay}>
                        <MaterialCommunityIcons
                          name="image-broken"
                          size={40}
                          color="#ffffff"
                        />
                        <Text style={[styles.errorText, { color: '#ffffff' }]}>
                          Failed to load image
                        </Text>
                      </View>
                    ) : (
                      <View
                        style={[
                          {
                            width: SCREEN_WIDTH,
                            height: imageDimensions.height,
                          },
                          getImagePositioningStyle(post.content.mediaItems[0]),
                        ]}
                      >
                        <Image
                          source={{
                            uri: post.content.mediaItems[0]
                              ? getMediaUrl(post.content.mediaItems[0])
                              : '',
                          }}
                          style={{
                            width: SCREEN_WIDTH,
                            height: imageDimensions.height,
                          }}
                          contentFit="cover"
                          transition={300}
                          onLoad={handleImageLoad}
                          onError={handleImageError}
                          // Add prefetching and caching benefits from Expo Image
                          cachePolicy="memory-disk"
                          recyclingKey={`post-image-${post._id}`}
                        />
                      </View>
                    )}
                  </View>
                )}

              {/* Video Handling (New) */}
              {((isMediaPost(post.content) &&
                post.content.mediaType === 'video') ||
                isVideoPost(post.content) ||
                isSharedVideoPost(post.content)) && (
                <View style={styles.videoContainer}>
                  {videoInfo.type === 'direct' && (
                    <Video
                      ref={videoRef}
                      source={{ uri: videoInfo.url }}
                      style={styles.videoPlayer} // Use specific style for video
                      useNativeControls
                      resizeMode={ResizeMode.CONTAIN}
                      isLooping
                      shouldPlay={false} // Don't autoplay initially
                      onError={(error: string) => {
                        console.error('Video playback error:', error);
                        Alert.alert('Error', 'Failed to play video');
                      }}
                    />
                  )}
                  {(videoInfo.type === 'youtube' ||
                    videoInfo.type === 'vimeo') && (
                    <WebView
                      style={styles.videoPlayer} // Use specific style for video
                      source={{ uri: videoInfo.url }}
                      allowsFullscreenVideo
                      allowsInlineMediaPlayback
                      mediaPlaybackRequiresUserAction={false} // Allow autoplay from embed URL
                      javaScriptEnabled={true}
                      domStorageEnabled={true}
                      onError={(syntheticEvent) => {
                        const { nativeEvent } = syntheticEvent;
                        console.warn('WebView error:', nativeEvent);
                      }}
                      onHttpError={(syntheticEvent) => {
                        const { nativeEvent } = syntheticEvent;
                        console.warn('WebView HTTP error:', nativeEvent);
                      }}
                    />
                  )}
                  {videoInfo.type === 'none' && (
                    <View
                      style={[styles.videoPlayer, styles.errorContainerVideo]}
                    >
                      <Text style={styles.errorText}>Video not available</Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          )}
          {/* --- End Updated Media Rendering Logic --- */}

          {/* Text Post Handling (existing) */}
          {post.content?.type === 'text' &&
            post.content.format === 'longform' && (
              <View style={styles.longformContainer}>
                {post.content.coverImage && (
                  <Image
                    source={{
                      uri: post.content.coverImage
                        ? getMediaUrl(post.content.coverImage)
                        : '',
                    }}
                    style={styles.longformCoverImage}
                    contentFit="contain"
                    transition={300}
                    cachePolicy="memory-disk"
                  />
                )}
                {post.content.title && (
                  <Text
                    style={[
                      styles.longformTitle,
                      { color: isDarkMode ? '#ffffff' : '#000000' },
                    ]}
                  >
                    {post.content.title}
                  </Text>
                )}
                {post.content.body && (
                  <Text
                    style={[
                      styles.longformBody,
                      { color: isDarkMode ? '#ffffff' : '#000000' },
                    ]}
                  >
                    {post.content.body}
                  </Text>
                )}
              </View>
            )}
          {((post.content?.type === 'text' &&
            post.content.format !== 'longform') ||
            post.content?.type === 'microblog') &&
            post.content.body && (
              <View style={styles.textContent}>
                {/* Extract and display social media content if present */}
                {(() => {
                  const { cleanedText, match } = extractSocialMediaContent(
                    post.content.body || ''
                  );
                  return (
                    <>
                      <Text
                        style={[
                          styles.textBody,
                          { color: isDarkMode ? '#ffffff' : '#000000' },
                        ]}
                      >
                        {cleanedText}
                      </Text>
                      {match && (
                        <View style={styles.socialMediaContainer}>
                          <SocialMediaPlayer
                            match={match}
                            style={styles.socialMediaPlayer}
                          />
                        </View>
                      )}
                    </>
                  );
                })()}
              </View>
            )}

          {/* Combined user info and actions section in one row */}
          <View style={styles.userInfoActionsRow}>
            <TouchableOpacity
              style={styles.userInfo}
              onPress={
                () =>
                  router.push(
                    `/(app)/(stacks)/(tabs)/profile?userId=${post.user._id}`
                  )
                // navigation.navigate('Profile', { userId: post.user._id })
              }
            >
              <ProfileAvatar
                username={post.user.username || ''}
                profilePicture={post.user.profilePicture || null}
                updatedAt={post.updatedAt || new Date().toISOString()}
                avatarStyle={styles.avatar}
              />
              <View style={styles.userMetadata}>
                <Text
                  style={[
                    styles.username,
                    { color: isDarkMode ? '#FFFFFF' : '#000000' },
                  ]}
                >
                  {post.user.username}
                </Text>
                <View style={styles.postMetadata}>
                  <Text
                    style={[
                      styles.metadataText,
                      { color: isDarkMode ? '#A1A1AA' : '#71717A' },
                    ]}
                  >
                    {post.location ? (
                      <>
                        {post.location}{' '}
                        <Text style={{ fontWeight: '600' }}>|</Text>{' '}
                        {format(new Date(post.createdAt), 'MMM d, yyyy')}
                      </>
                    ) : (
                      format(new Date(post.createdAt), 'MMM d, yyyy')
                    )}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>

            <View style={styles.actions}>
              <TouchableOpacity
                onPress={async () => {
                  console.log('Like button pressed, current state:', {
                    isLiking,
                    postId: post?._id,
                    userId: user?.id,
                    currentlyLiked: post?.liked,
                  });

                  if (isLiking) {
                    console.log('Already processing a like action');
                    return;
                  }

                  if (!post?._id) {
                    console.error('Post ID is undefined');
                    return;
                  }

                  if (!user?.id) {
                    console.error('User ID is undefined');
                    return;
                  }

                  try {
                    setIsLiking(true);

                    // Toggle the like state immediately for better user feedback
                    const newLiked = !post.liked;
                    setPost((prev) => {
                      if (!prev) return prev;
                      const newLikesCount = newLiked
                        ? prev.likesCount + 1
                        : prev.likesCount - 1;

                      console.log('Updating UI immediately:', {
                        oldLiked: prev.liked,
                        newLiked,
                        oldCount: prev.likesCount,
                        newCount: newLikesCount,
                      });

                      return {
                        ...prev,
                        liked: newLiked,
                        likesCount: newLikesCount,
                      };
                    });

                    // Add haptic feedback and animation for new like
                    if (Platform.OS !== 'web') {
                      // Platform check
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    }
                    if (newLiked) {
                      animateHeart();
                    }

                    // Save like state to AsyncStorage
                    try {
                      const likedPostsJson =
                        (await AsyncStorage.getItem('likedPosts')) || '{}';
                      const likedPosts = JSON.parse(likedPostsJson);

                      // Update stored likes
                      if (newLiked) {
                        likedPosts[post._id] = true;
                      } else {
                        delete likedPosts[post._id];
                      }

                      await AsyncStorage.setItem(
                        'likedPosts',
                        JSON.stringify(likedPosts)
                      );
                      console.log('Saved like state to AsyncStorage:', {
                        postId: post._id,
                        liked: newLiked,
                      });
                    } catch (storageError) {
                      console.error(
                        'Failed to save like state to AsyncStorage:',
                        storageError
                      );
                      // Non-critical error, continue with API call
                    }

                    console.log('Calling likePost API with postId:', post._id);
                    const updatedPost = await postService.likePost(post._id);
                    console.log('API response:', {
                      liked: updatedPost.liked,
                      likesCount: updatedPost.likesCount,
                    });

                    // Update with server response but preserve our optimistic update for liked state
                    setPost((prev) => {
                      if (!prev) return prev;
                      // Ensure the liked state is preserved as we set it
                      return {
                        ...prev,
                        liked: newLiked, // Keep our optimistic update
                        likesCount: updatedPost.likesCount,
                        likes: updatedPost.likes || [],
                      };
                    });

                    // Send notification for new likes only
                    if (
                      newLiked &&
                      post.user?._id &&
                      post.user._id !== user.id
                    ) {
                      try {
                        await postService.sendNotification({
                          type: 'like',
                          commentId: post._id,
                          userId: post.user._id,
                        });
                      } catch (notificationError) {
                        console.log(
                          'Failed to send notification, but like was registered'
                        );
                      }
                    }
                  } catch (error) {
                    console.error('Error liking post:', error);

                    // Revert optimistic update on error
                    setPost((prev) => {
                      if (!prev) return prev;
                      return {
                        ...prev,
                        liked: !prev.liked,
                        likesCount: prev.liked
                          ? prev.likesCount - 1
                          : prev.likesCount + 1,
                      };
                    });

                    Alert.alert(
                      'Error',
                      'Could not update like status. Please try again.'
                    );
                  } finally {
                    setIsLiking(false);
                  }
                }}
                style={styles.actionButton}
                disabled={isLiking}
              >
                {/* Fixed size container for heart icon to prevent layout shifts */}
                <View
                  style={{
                    width: 28,
                    height: 28,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  {post.liked ? (
                    <Animated.View
                      style={{ transform: [{ scale: heartScale }] }}
                    >
                      <MaterialCommunityIcons
                        name="heart"
                        size={24}
                        color="#FF0000"
                        style={{
                          elevation: 5,
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 1 },
                          shadowOpacity: 0.3,
                          shadowRadius: 2,
                        }}
                      />
                    </Animated.View>
                  ) : (
                    <MaterialCommunityIcons
                      name="heart-outline"
                      size={24}
                      color={isDarkMode ? '#FFFFFF' : '#000000'}
                    />
                  )}
                </View>
              </TouchableOpacity>

              {/* Share button */}
              <TouchableOpacity
                style={styles.actionButton}
                onPress={async () => {
                  try {
                    // Get the base URL from config or use default
                    const baseUrl = getApiUrl().replace('/api', '');
                    const shareUrl = `${baseUrl}/post/${post._id}`;

                    // Create a more descriptive message based on post type
                    let shareMessage = `Check out this post by ${post.user?.username ?? 'Unknown User'} on Vestige!`;

                    // Add post content preview if available
                    if (post.caption) {
                      shareMessage += `\n\n"${post.caption.substring(0, 50)}${post.caption.length > 50 ? '...' : ''}"`;
                    } else if (
                      post.content?.type === 'text' &&
                      post.content.body
                    ) {
                      shareMessage += `\n\n"${post.content.body.substring(0, 50)}${post.content.body.length > 50 ? '...' : ''}"`;
                    } else if (
                      post.content?.type === 'microblog' &&
                      post.content.title
                    ) {
                      shareMessage += `\n\n"${post.content.title}"`;
                    }

                    await Share.share({
                      message: shareMessage,
                      url: shareUrl,
                    });

                    // Track share for analytics
                    await postService.trackPostShare(post._id);

                    console.log('Shared post with URL:', shareUrl);
                  } catch (error) {
                    console.error('Share error:', error);
                    Alert.alert('Error', 'Unable to share post');
                  }
                }}
              >
                <MaterialCommunityIcons
                  name="share-variant"
                  size={20}
                  color={isDarkMode ? '#FFFFFF' : '#000000'}
                />
              </TouchableOpacity>

              {/* Bookmark button */}
              <TouchableOpacity
                style={styles.actionButton}
                onPress={async () => {
                  try {
                    const newBookmarked = !post.bookmarked;

                    // Update UI immediately for better user feedback
                    setPost({
                      ...post,
                      bookmarked: newBookmarked,
                    });

                    // Add haptic feedback for bookmark action
                    if (newBookmarked && Platform.OS !== 'web') {
                      // Platform check
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }

                    // Save bookmark state to AsyncStorage
                    try {
                      const bookmarkedPostsJson =
                        (await AsyncStorage.getItem('bookmarkedPosts')) || '{}';
                      const bookmarkedPosts = JSON.parse(bookmarkedPostsJson);

                      // Update stored bookmarks
                      if (newBookmarked) {
                        bookmarkedPosts[post._id] = true;
                      } else {
                        delete bookmarkedPosts[post._id];
                      }

                      await AsyncStorage.setItem(
                        'bookmarkedPosts',
                        JSON.stringify(bookmarkedPosts)
                      );
                      console.log('Saved bookmark state to AsyncStorage:', {
                        postId: post._id,
                        bookmarked: newBookmarked,
                      });
                    } catch (storageError) {
                      console.error(
                        'Failed to save bookmark state to AsyncStorage:',
                        storageError
                      );
                      // Non-critical error, continue with API call
                    }

                    // Update on server
                    await postService.bookmarkPost(post._id);
                  } catch (error) {
                    Alert.alert('Error', 'Unable to update bookmark');

                    // Revert UI state on error
                    setPost({
                      ...post,
                      bookmarked: !post.bookmarked,
                    });

                    // Revert AsyncStorage state on error
                    try {
                      const bookmarkedPostsJson =
                        (await AsyncStorage.getItem('bookmarkedPosts')) || '{}';
                      const bookmarkedPosts = JSON.parse(bookmarkedPostsJson);

                      if (!post.bookmarked) {
                        delete bookmarkedPosts[post._id];
                      } else {
                        bookmarkedPosts[post._id] = true;
                      }

                      await AsyncStorage.setItem(
                        'bookmarkedPosts',
                        JSON.stringify(bookmarkedPosts)
                      );
                    } catch (storageError) {
                      console.error(
                        'Failed to revert bookmark state in AsyncStorage:',
                        storageError
                      );
                    }
                  }
                }}
              >
                <MaterialCommunityIcons
                  name={post.bookmarked ? 'bookmark' : 'bookmark-outline'}
                  size={23}
                  color={isDarkMode ? '#ffffff' : '#000000'}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View
            style={[
              styles.postDetails,
              { backgroundColor: isDarkMode ? '#000000' : '#ffffff' },
            ]}
          >
            <TouchableOpacity onPress={handleLikesPress}>
              <Text
                style={[
                  styles.likesLabel,
                  { color: isDarkMode ? '#ffffff' : '#000000' },
                ]}
              >
                {post.likesCount === 0
                  ? 'Nobody has liked this yet'
                  : post.likesCount === 1
                    ? '1 person liked this'
                    : `Liked by ${post.likesCount} people`}
              </Text>
            </TouchableOpacity>
            {post.caption && (
              <ParsedText
                style={[
                  styles.caption,
                  { color: isDarkMode ? '#ffffff' : '#000000', opacity: 0.9 },
                ]}
                selectable={true}
                parse={[
                  {
                    pattern: /@([^\s@]+)/g,
                    style: {
                      color: isDarkMode ? '#0F62FE' : '#0A84FF',
                      fontWeight: '600',
                    },
                    onPress: (userTag: string) => {
                      const username = userTag.substring(1);
                      // Navigate to the user's profile by username
                      router.push(
                        `/(app)/(stacks)/(tabs)/profile?userId=${username}`
                      );
                    },
                  },
                ]}
              >
                {post.caption}
              </ParsedText>
            )}
            <View style={styles.metaContainer}>
              {post.location && (
                <>
                  <Text
                    style={[
                      styles.metaSeparator,
                      { color: isDarkMode ? '#ffffff' : '#000000' },
                    ]}
                  >
                    •
                  </Text>
                  <Text
                    style={[
                      styles.location,
                      { color: isDarkMode ? '#ffffff' : '#000000' },
                    ]}
                  >
                    {post.location}
                  </Text>
                </>
              )}
            </View>
          </View>

          {/* Comments section heading */}
          <View style={styles.commentsHeading}></View>

          {/* Comments component */}
          <View style={styles.commentsContainer}>
            {/* Move console.log outside JSX to fix type error */}
            {post && user && post.comments && (
              <>
                {/* Initialize PostComments with proper data */}
                <PostComments
                  key={`post-comments-${post._id}-${post.comments.length}-${post.comments.reduce((total: number, comment: Comment) => total + (comment.replies?.length || 0), 0)}`}
                  post={{
                    ...post,
                    comments: post.comments || [], // Always ensure comments is an array
                  }}
                  onComment={handleCommentSubmit}
                  currentUser={user}
                  hideInput={true}
                  onReply={handleReply}
                  isInitialRender={true}
                  insideScrollView={true}
                />
              </>
            )}
          </View>
        </ScrollView>

        {/* Fixed comment input that appears when scrolling */}
        <Animated.View
          style={[
            styles.fixedCommentInput,
            {
              bottom: animatedBottom,
              backgroundColor: isDarkMode ? '#000000' : '#ffffff',
            },
          ]}
        >
          <View style={styles.inputContainer}>
            {/* Show reply info if replying */}
            {replyTo && replyTo.user && (
              <View style={styles.replyToContainer}>
                <View style={styles.replyInfo}>
                  <Ionicons
                    name="return-down-back-outline"
                    size={14}
                    color={isDarkMode ? '#ffffff99' : '#00000099'}
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={[
                      styles.replyText,
                      { color: isDarkMode ? '#ffffff99' : '#00000099' },
                    ]}
                  >
                    Replying to{' '}
                    <Text style={{ color: '#ae52e3', fontWeight: '600' }}>
                      @{replyTo.user.username || 'unknown'}
                    </Text>
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setReplyTo(null)}
                  style={styles.cancelReplyButton}
                >
                  <Ionicons
                    name="close"
                    size={18}
                    color={isDarkMode ? '#ffffff99' : '#00000099'}
                  />
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.fixedInputWrapper}>
              <TouchableOpacity
                onPress={() => setIsEmojiKeyboardVisible(true)}
                style={styles.emojiButton}
              >
                <Ionicons
                  name="happy-outline"
                  size={24}
                  color={isDarkMode ? '#ffffff99' : '#00000099'}
                />
              </TouchableOpacity>

              <TextInput
                ref={commentInputRef}
                value={comment}
                onChangeText={setComment}
                placeholder={
                  replyTo
                    ? `Reply to @${replyTo.user?.username || 'user'}...`
                    : 'Add a comment...'
                }
                placeholderTextColor={isDarkMode ? '#ffffff66' : '#00000066'}
                style={[
                  styles.fixedInput,
                  {
                    color: isDarkMode ? '#ffffff' : '#000000',
                    backgroundColor: isDarkMode ? '#1a1a1a' : '#f3f4f6',
                  },
                ]}
                multiline={true}
                maxLength={1000}
              />

              <TouchableOpacity
                onPress={handleFixedCommentSubmit}
                disabled={!comment.trim()}
                style={[
                  styles.fixedSubmitButton,
                  !comment.trim() && styles.disabledButton,
                ]}
              >
                <Ionicons name="send" size={20} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>

        {/* Emoji Keyboard */}
        <EmojiKeyboard
          open={isEmojiKeyboardVisible}
          onClose={() => setIsEmojiKeyboardVisible(false)}
          onEmojiSelected={handleEmojiSelected}
          categoryPosition="top"
          theme={{
            backdrop: 'rgba(0, 0, 0, 0.5)',
            knob: '#ae52e3',
            container: isDarkMode ? '#121212' : '#ffffff',
            header: isDarkMode ? '#1a1a1a' : '#f0f0f0',
            skinTonesContainer: isDarkMode ? '#1a1a1a' : '#f0f0f0',
            category: {
              icon: isDarkMode ? '#ffffff' : '#000000',
              iconActive: '#ae52e3',
              container: isDarkMode ? '#2c2c2c' : '#f8f8f8',
              containerActive: isDarkMode ? '#3d3d3d' : '#e8e8e8',
            },
            emoji: {
              selected: '#ae52e3',
            },
          }}
        />

        {showEditCaption && (
          <EditCaptionModal
            post={post}
            visible={showEditCaption}
            onClose={() => setShowEditCaption(false)}
            onUpdate={(updatedPost) => {
              console.log('Caption updated:', updatedPost.caption);
              setPost((prev) => ({
                ...prev!,
                ...updatedPost,
                caption: updatedPost.caption,
              }));
            }}
          />
        )}

        {showMenu && (
          <PopUpModal visible={showMenu} onClose={() => setShowMenu(false)}>
            {/* Correct Ownership Check: Compare Mongo IDs */}
            {!!user && !!post?.user?._id && user._id === post.user._id ? (
              <>
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => {
                    setShowMenu(false);
                    setShowEditCaption(true);
                  }}
                >
                  <Text
                    style={[
                      styles.menuText,
                      { color: isDarkMode ? '#ffffff' : '#000000' },
                    ]}
                  >
                    Edit Caption
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => {
                    Alert.alert(
                      'Delete Post',
                      'Are you sure you want to delete this post?',
                      [
                        {
                          text: 'Cancel',
                          style: 'cancel',
                        },
                        {
                          text: 'Delete',
                          style: 'destructive',
                          onPress: async () => {
                            try {
                              await postService.deletePost(post._id);
                              // Call onDelete callback if provided
                              // if (route.params.onDelete) {
                              //   route.params.onDelete(post._id);
                              // }
                              // Navigate back and refresh feed
                              router.back();
                              router.push(
                                '/(app)/(stacks)/(tabs)?refresh=true'
                              );
                            } catch (error) {
                              console.error('Failed to delete post:', error);
                              Alert.alert('Error', 'Failed to delete post');
                            }
                          },
                        },
                      ]
                    );
                    setShowMenu(false);
                  }}
                >
                  <Text style={[styles.menuText, { color: '#FF453A' }]}>
                    Delete Post
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  setShowMenu(false);
                  // Handle report
                  Alert.alert(
                    'Report Post',
                    'Do you want to report this post?',
                    [
                      {
                        text: 'Cancel',
                        style: 'cancel',
                      },
                      {
                        text: 'Report',
                        style: 'destructive',
                        onPress: () => {
                          // Implement report functionality
                          Alert.alert(
                            'Report Submitted',
                            'Thank you for your feedback. We will review this post.'
                          );
                        },
                      },
                    ]
                  );
                }}
              >
                <Text
                  style={[
                    styles.menuText,
                    { color: isDarkMode ? '#ffffff' : '#000000' },
                  ]}
                >
                  Report
                </Text>
              </TouchableOpacity>
            )}
          </PopUpModal>
        )}

        {/* Likes Modal */}
        <LikesListModal
          visible={showLikesModal}
          onClose={() => setShowLikesModal(false)}
          likes={post.likes || []}
          postOwnerId={post.user?._id}
        />
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  fixedCommentInput: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 10,
    zIndex: 1000,
    minHeight: 90,
  },
  inputContainer: {
    width: '100%',
  },
  replyToContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 8,
    paddingHorizontal: 4,
  },
  replyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  replyText: {
    fontSize: 13,
    fontFamily: 'Roobert-Regular',
  },
  cancelReplyButton: {
    padding: 4,
  },
  fixedInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  fixedInput: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    marginRight: 8,
    fontSize: 15,
    minHeight: 40,
    maxHeight: 80,
    fontFamily: 'Roobert-Regular',
  },
  fixedSubmitButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ae52e3',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  emojiButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  disabledButton: {
    opacity: 0.5,
    backgroundColor: '#999999',
  },
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    marginTop: 8,
    fontSize: 16,
    textAlign: 'center',
  },
  mediaContainer: {
    width: SCREEN_WIDTH,
    backgroundColor: '#000', // Dark background for media content
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    // Remove fixed height to allow dynamic sizing
  },
  videoContainer: {
    width: '100%',
    aspectRatio: 16 / 9, // Maintain aspect ratio for video container
    backgroundColor: '#000000', // Black background for video area
  },
  videoPlayer: {
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 1,
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    zIndex: 1,
  },
  overlayMenuButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
    padding: 8,
  },
  media: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH,
  },
  textContent: {
    padding: 16,
    fontFamily: 'Roobert-Regular',
  },
  textBody: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: 'Roobert-Regular',
  },
  userInfoActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingVertical: 12,
  },
  avatar: {
    width: 35,
    height: 35,
    borderRadius: 10,
    marginRight: 12,
  },
  userMetadata: {
    flex: 1,
    justifyContent: 'center',
  },
  username: {
    fontFamily: 'Roobert-Medium',
    fontSize: 16,
    fontWeight: '500',
  },
  postMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  metadataText: {
    fontSize: 12,
    fontFamily: 'Roobert-Regular',
  },
  actions: {
    flexDirection: 'row',
    paddingVertical: 10,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
    padding: 4,
  },
  heartAnimation: {
    width: 28,
    height: 28,
  },
  likesCountRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#33333333',
  },
  likeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  likesCountText: {
    fontSize: 13,
    fontFamily: 'Roobert-Regular',
  },
  postDetails: {
    paddingBottom: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
    position: 'relative',
    zIndex: 1,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#33333333',
  },
  caption: {
    fontFamily: 'Roobert-Regular',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 8,
    fontWeight: '400',
    letterSpacing: 0.2,
    paddingBottom: 25,
    borderBottomColor: '#333333',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  metaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaSeparator: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  location: {
    fontFamily: 'Roobert-Regular',
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  commentsHeading: {},
  commentsHeadingText: {
    fontFamily: 'Roobert-Medium',
    fontSize: 16,
    fontWeight: '500',
  },
  commentsContainer: {
    paddingBottom: 80, // Added extra padding at the bottom to ensure content doesn't hide behind fixed input
  },
  longformContainer: {
    padding: 16,
  },
  longformCoverImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 0.6,
    marginBottom: 16,
    borderRadius: 8,
  },
  longformTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
    fontFamily: 'Roobert-Medium',
  },
  longformBody: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: 'Roobert-Regular',
  },
  socialMediaContainer: {
    marginTop: 16,
    width: '100%',
    alignItems: 'center',
  },
  socialMediaPlayer: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  emptyHeader: {
    height: 70,
    width: '100%',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#33333333',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 30,
    height: '100%',
  },
  headerMenuButton: {
    padding: 8,
    borderRadius: 20,
  },
  menuItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#33333333',
  },
  menuText: {
    fontSize: 16,
    fontFamily: 'Roobert-Regular',
  },
  likesLabel: {
    fontSize: 13,
    fontFamily: 'Roobert',
    marginBottom: 8,
    fontWeight: '500',
  },
  refreshButtonContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(15, 98, 254, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(15, 98, 254, 0.2)',
  },
  headerBackButton: {
    padding: 8,
    borderRadius: 20,
  },
});

export default PostScreen;

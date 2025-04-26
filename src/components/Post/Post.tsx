import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Alert,
  Pressable,
  ActivityIndicator,
  useWindowDimensions,
  TextInput,
  Image,
  Platform,
} from 'react-native';
// import { useNavigation, NavigationProp } from '@react-navigation/native'; // Remove useNavigation
import { useRouter } from 'expo-router'; // Import useRouter
import ProfileAvatar from '../Common/ProfileAvatar';
// import { MainStackParamList } from '../../types/navigation'; // Remove if not used elsewhere
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { getApiUrl } from '../../config/config';
import {
  prefetchImages,
  ensureImageLoaded,
  prefetchProfileImages,
  prefetchExploreImages,
  ImagePriority,
  queueImageForDownload,
  getMediaUrl,
  getImagePositioningStyle,
} from '../../utils/imageUtils';
import PostCommentsDrawer from './PostCommentsDrawer';
import EditCaptionModal from './EditCaptionModal';
import {
  Post as PostType,
  MediaItem,
  TextPost,
  MediaPost,
  MicroblogPost,
  MicroblogPreviewPost,
  SharedVideoPost,
  PostContent,
} from '../../types/post'; // Added SharedVideoPost
import TextPostPreview from './TextPostPreview';
import VideoPost from './VideoPost';

import CustomYouTubePlayer from './YouTubePlayer';
import {
  GestureHandlerRootView,
  GestureDetector,
  Gesture,
  PanGestureHandlerEventPayload,
} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  WithTimingConfig,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import postService from '../../services/postService';

// Import type guards from post.ts
import {
  isTextPost,
  isMediaPost,
  isMicroblogPost,
  isMicroblogPreviewPost,
  isVideoPost,
} from '../../types/post'; // Added isVideoPost

// Type guard for SharedVideoPost
function isSharedVideoPostContent(
  content: PostContent | undefined
): content is SharedVideoPost {
  return content?.type === 'sharedVideo';
}

interface PostProps {
  post: PostType;
  onReport?: (postId: string) => void;
  onEdit?: (post: PostType) => void;
  onRefresh?: (post: PostType) => void;
  onClick?: (post: PostType) => void;
  onDelete?: (postId: string) => Promise<void>;
  mediaHeight?: number;
  isViewable?: boolean; // Add isViewable prop
}

// Extended type guards that handle undefined values
function isTextPostContent(
  content: PostContent | undefined
): content is TextPost {
  return content !== undefined && isTextPost(content);
}

function isMediaPostContent(
  content: PostContent | undefined
): content is MediaPost {
  return content !== undefined && isMediaPost(content);
}

function isMicroblogPostContent(
  content: PostContent | undefined
): content is MicroblogPost {
  return content !== undefined && isMicroblogPost(content);
}

function isMicroblogPreviewPostContent(
  content: PostContent | undefined
): content is MicroblogPreviewPost {
  return content !== undefined && isMicroblogPreviewPost(content);
}

export const Post: React.FC<PostProps> = ({
  post,
  onReport,
  onEdit,
  onRefresh,
  onClick,
  onDelete,
  isViewable,
}) => {
  const { width: SCREEN_WIDTH } = useWindowDimensions();
  const MIN_SWIPE_DISTANCE = 50;
  // const navigation = useNavigation<NavigationProp<MainStackParamList>>(); // Remove useNavigation
  const router = useRouter(); // Use useRouter
  const { user } = useAuth();
  const { isDarkMode } = useTheme(); // Use isDarkMode directly

  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});
  const [localPost, setLocalPost] = useState<PostType>(post);
  const [imageDimensions, setImageDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const prefetchedRef = useRef<boolean>(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [showComments, setShowComments] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [isBookmarking, setIsBookmarking] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const isLiked = localPost?.liked || false;
  const [isMediaLoading, setIsMediaLoading] = useState(true); // Tracks initial prefetch/dimension loading
  const [isImageRendered, setIsImageRendered] = useState(false); // Tracks if the Image component itself has loaded
  const [youtubeUrl, setYoutubeUrl] = useState<string>(() => {
    if (
      localPost.content &&
      isMediaPostContent(localPost.content) &&
      localPost.content.mediaType === 'youtube' &&
      localPost.content.youtubeVideoId
    ) {
      return `https://www.youtube.com/watch?v=${localPost.content.youtubeVideoId}`;
    }
    return '';
  });
  const [showYoutubeInput, setShowYoutubeInput] = useState(false);
  const translateX = useSharedValue(0);
  const context = useSharedValue({ x: 0 });

  const youtubeVideoId = useMemo(() => {
    if (!youtubeUrl) return null;
    const match = youtubeUrl.match(
      /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/
    );
    return match ? match[1] : null;
  }, [youtubeUrl]);

  const youtubeThumbnailUrl = useMemo(() => {
    if (!youtubeVideoId) return null;
    return `https://img.youtube.com/vi/${youtubeVideoId}/hqdefault.jpg`;
  }, [youtubeVideoId]);

  useEffect(() => {
    if (post) {
      setLocalPost(post);
      setImageErrors({});
      setCurrentMediaIndex(0);
      setImageDimensions(null);
      prefetchedRef.current = false;
      setIsMediaLoading(true); // Reset loading states
      setIsImageRendered(false);
    }
  }, [post]);

  // Check if post is saved
  useEffect(() => {
    const checkSavedStatus = async () => {
      if (!localPost?._id) return;

      try {
        const response = await postService.checkSavedStatus(localPost._id);
        setIsSaved(response.saved);
      } catch (error) {
        console.error('Error checking saved status:', error);
      }
    };

    checkSavedStatus();
  }, [localPost?._id]);

  const handleImageError = useCallback(
    async (index: number) => {
      // Simplified error handling: just mark the specific index as having an error
      console.error(
        `Error loading image at index ${index} for post ${localPost._id}`
      );
      setImageErrors((prev) => ({ ...prev, [index]: true }));
      setIsMediaLoading(false); // Ensure background loading indicator stops
      setIsImageRendered(true); // Allow showing the error state instead of loader
      // Don't reset imageDimensions here, let the placeholder show based on error state
    },
    [localPost?._id]
  );

  // Enhanced image prefetching with progressive loading and better error handling
  // useEffect(() => {
  //   const prefetchPostImages = async () => {
  //     if (!localPost?.content || prefetchedRef.current) return;

  //     try {
  //       setIsMediaLoading(true);

  //       if (localPost.user?.profilePicture) {
  //         try {
  //           await prefetchProfileImages([localPost.user.profilePicture]);
  //         } catch (error) {
  //           console.warn('Failed to prefetch profile picture:', error);
  //         }
  //       }

  //       let imageUrlsToPrefetch: string[] = [];
  //       let primaryImageUrl: string | null = null;

  //       if (isMediaPostContent(localPost.content) && localPost.content.mediaType === 'image') {
  //         const urls = localPost.content.mediaItems
  //           .filter(item => item.type === 'image')
  //           .map(item => getMediaUrl(item.variants?.original?.urls?.jpeg || item.variants?.original?.urls?.webp || item.variants?.medium?.urls?.jpeg || item.url || ''))
  //           .filter(url => url !== '');
  //         imageUrlsToPrefetch = urls;
  //         primaryImageUrl = urls[0] || null;
  //       } else if (isMicroblogPostContent(localPost.content) || isMicroblogPreviewPostContent(localPost.content)) {
  //         const coverImage = isMicroblogPostContent(localPost.content) ? localPost.content.coverImage : localPost.content.previewImage;
  //         if (coverImage) {
  //           const url = getMediaUrl(coverImage.variants?.original?.urls?.jpeg || coverImage.variants?.original?.urls?.webp || coverImage.variants?.medium?.urls?.jpeg || coverImage.url || '');
  //           if (url) {
  //             imageUrlsToPrefetch = [url];
  //             primaryImageUrl = url;
  //           }
  //         }
  //       } else if (isSharedVideoPostContent(localPost.content)) {
  //          if (localPost.content.thumbnailUrl) {
  //            imageUrlsToPrefetch = [localPost.content.thumbnailUrl];
  //            primaryImageUrl = localPost.content.thumbnailUrl;
  //          }
  //       } else if (isVideoPost(localPost.content) && localPost.content.thumbnailUri) {
  //          imageUrlsToPrefetch = [localPost.content.thumbnailUri];
  //          primaryImageUrl = localPost.content.thumbnailUri;
  //       }

  //       if (primaryImageUrl) {
  //         console.log('[Post] Loading primary image:', primaryImageUrl);
  //         // Ensure primaryImageUrl is not null before proceeding
  //         if (primaryImageUrl) {
  //           try {
  //             await prefetchExploreImages([primaryImageUrl]);
  //             // Now primaryImageUrl is guaranteed to be a string here
  //             const dimensions = await ensureImageLoaded(primaryImageUrl);
  //             if (dimensions && dimensions.width > 0 && dimensions.height > 0) {
  //               setImageDimensions(dimensions);
  //             } else {
  //               console.warn('[Post] Invalid primary image dimensions:', dimensions);
  //               setImageDimensions({ width: 300, height: 300 }); // Fallback
  //             }
  //           } catch (error) {
  //             console.warn('Error loading primary image:', error);
  //             setImageDimensions({ width: 300, height: 300 }); // Fallback
  //             handleImageError(0); // Mark error for the first item
  //           }
  //         } else {
  //            // Handle case where primaryImageUrl was null (though unlikely if logic above is correct)
  //            console.warn('[Post] primaryImageUrl was null, setting fallback dimensions.');
  //            setImageDimensions({ width: 300, height: 300 }); // Fallback
  //           }
  //       } else { // This else corresponds to the outer if (primaryImageUrl)
  //          setImageDimensions({ width: 300, height: 300 }); // Fallback if no primary image initially
  //       }

  //       // Queue remaining images
  //       if (imageUrlsToPrefetch.length > 1) {
  //         imageUrlsToPrefetch.slice(1).forEach((url, index) => {
  //           setTimeout(() => queueImageForDownload(url, ImagePriority.HIGH), index * 500);
  //         });
  //       }

  //       prefetchedRef.current = true;
  //     } catch (error) {
  //       console.error('Error in prefetchPostImages:', error);
  //       setImageDimensions({ width: 300, height: 300 }); // Fallback
  //     } finally {
  //       setIsMediaLoading(false);
  //     }
  //   };

  //   prefetchPostImages();
  // }, [localPost, handleImageError]); // Added handleImageError dependency

  // Compare the post's user ID (_id, likely Mongo) with the authenticated user's Mongo ID (_id from context)
  const isOwner =
    !!user && !!localPost?.user?._id && localPost.user._id === user._id;
  console.log(
    `[Post ${localPost?._id}] Ownership Check: Post User ID (${localPost?.user?._id}) === Auth User Mongo ID (${user?._id}) -> ${isOwner}`
  );

  const handlePress = () => {
    if (!localPost?._id) return;

    if (onClick) {
      onClick(localPost);
      return;
    }

    if (localPost.content) {
      if (
        isMicroblogPostContent(localPost.content) ||
        isMicroblogPreviewPostContent(localPost.content)
      ) {
        // Use router.push for MicroblogDetail
        router.push({
          pathname: '/microblog-detail',
          params: { postId: localPost._id },
        });
      } else if (
        isSharedVideoPostContent(localPost.content) ||
        isVideoPost(localPost.content)
      ) {
        // Use router.push for Post screen (shared videos)
        router.push({ pathname: '/post', params: { postId: localPost._id } });
      } else {
        // Use router.push for Post screen (other types)
        router.push({ pathname: '/post', params: { postId: localPost._id } });
      }
    }
  };

  const gesture = Gesture.Pan()
    .minDistance(10)
    .activeOffsetX([-10, 10])
    .failOffsetY([-5, 5])
    .onStart(() => {
      // Removed misplaced import from here
      context.value = { x: translateX.value };
    })
    .onUpdate((event: PanGestureHandlerEventPayload) => {
      // Type already added
      'worklet';
      const mediaItems =
        localPost.content && isMediaPostContent(localPost.content)
          ? localPost.content.mediaItems
          : null;
      if (mediaItems && mediaItems.length > 1) {
        const newX = event.translationX + context.value.x;
        const maxX = (mediaItems.length - 1) * SCREEN_WIDTH;
        translateX.value = Math.max(-maxX, Math.min(newX, 0));
      }
    })
    .onEnd((event: PanGestureHandlerEventPayload) => {
      // Add type here
      'worklet';
      const mediaItems =
        localPost.content && isMediaPostContent(localPost.content)
          ? localPost.content.mediaItems
          : null;
      if (
        mediaItems &&
        mediaItems.length > 1 &&
        Math.abs(event.translationX) > MIN_SWIPE_DISTANCE
      ) {
        if (event.translationX > 0 && currentMediaIndex > 0) {
          runOnJS(setCurrentMediaIndex)(currentMediaIndex - 1);
          translateX.value = withTiming(0);
        } else if (
          event.translationX < 0 &&
          currentMediaIndex < mediaItems.length - 1
        ) {
          runOnJS(setCurrentMediaIndex)(currentMediaIndex + 1);
          translateX.value = withTiming(0);
        } else {
          translateX.value = withSpring(0);
        }
      } else {
        translateX.value = withSpring(0);
      }
    });

  const handleLike = async () => {
    if (isLiking || !localPost?._id || !user?.id) return;

    try {
      setIsLiking(true);

      setLocalPost((prev) => ({
        ...prev,
        liked: !isLiked,
        likesCount: isLiked ? prev.likesCount - 1 : prev.likesCount + 1,
        likes: isLiked
          ? prev.likes.filter((like) => like._id !== user.id)
          : [
              ...prev.likes,
              {
                _id: user.id,
                username: user.username,
                profilePicture: user.profilePicture,
              },
            ],
      }));

      const updatedPost = await postService.likePost(localPost._id);

      setLocalPost((prev) => ({
        ...prev,
        liked: updatedPost.liked,
        likesCount: updatedPost.likesCount,
        likes: updatedPost.likes,
      }));

      onRefresh?.({
        ...post,
        liked: updatedPost.liked,
        likesCount: updatedPost.likesCount,
      });
    } catch (error) {
      console.error('Error liking post:', error);
      setLocalPost(post);
      Alert.alert('Error', 'Failed to like post');
    } finally {
      setIsLiking(false);
    }
  };

  const handleBookmark = async () => {
    if (isBookmarking || !localPost?._id || !user?.id) return;

    try {
      setIsBookmarking(true);
      const newSavedState = !isSaved;
      setIsSaved(newSavedState);

      setLocalPost((prev) => ({ ...prev, bookmarked: newSavedState }));

      const response = await postService.bookmarkPost(localPost._id);

      setIsSaved(response.saved || false);
      setLocalPost((prev) => ({ ...prev, bookmarked: response.saved }));

      if (onRefresh) {
        onRefresh({ ...localPost, bookmarked: response.saved });
      }
    } catch (error) {
      console.error('Error bookmarking post:', error);
      setIsSaved(isSaved);
      setLocalPost((prev) => ({ ...prev, bookmarked: isSaved }));
      Alert.alert('Error', 'Failed to save post');
    } finally {
      setIsBookmarking(false);
    }
  };

  // Revert loadImageDimensions to only accept string
  const loadImageDimensions = useCallback(async (mediaUrl: string) => {
    // No need for undefined check here as it's handled before calling
    // if (!mediaUrl) { ... }
    try {
      // No need to cast mediaUrl, it's guaranteed string here
      const dimensions = await ensureImageLoaded(mediaUrl);
      setImageDimensions(dimensions);
      return dimensions;
    } catch (error) {
      console.error('Error loading image dimensions:', error);
      // Ensure we don't return invalid dimensions
      return null;
    }
  }, []);

  // Refined: Prioritize aspectRatio from media object for immediate, stable height calculation
  const getContainerDimensions = useCallback(
    (media: MediaItem | { aspectRatio?: string | null }) => {
      const containerWidth = SCREEN_WIDTH - 16;
      let targetAspectRatio = 1; // Default aspect ratio (square)

      // 1. Try to use aspectRatio from the media object first
      if (media.aspectRatio) {
        const parts = media.aspectRatio.split(':');
        if (parts.length === 2) {
          const w = parseFloat(parts[0]);
          const h = parseFloat(parts[1]);
          if (!isNaN(w) && !isNaN(h) && w > 0 && h > 0) {
            // Ensure valid numbers > 0
            targetAspectRatio = w / h;
            console.log(
              `[Post ${post._id}] Using aspectRatio from media: ${media.aspectRatio} -> ${targetAspectRatio}`
            );
          } else {
            console.warn(
              `[Post ${post._id}] Invalid aspectRatio format in media: ${media.aspectRatio}`
            );
          }
        } else {
          console.warn(
            `[Post ${post._id}] Invalid aspectRatio format in media: ${media.aspectRatio}`
          );
        }
        // 2. If no valid aspectRatio from media, try using fetched dimensions state
      } else if (
        imageDimensions &&
        imageDimensions.width > 0 &&
        imageDimensions.height > 0
      ) {
        targetAspectRatio = imageDimensions.width / imageDimensions.height;
        console.log(
          `[Post ${post._id}] Using aspectRatio from fetched dimensions: ${imageDimensions.width}x${imageDimensions.height} -> ${targetAspectRatio}`
        );
        // 3. If neither is available, use the default (1:1)
      } else {
        console.log(`[Post ${post._id}] Using default 1:1 aspectRatio`);
      }

      const containerHeight = containerWidth / targetAspectRatio;
      const maxHeight = containerWidth * 2;
      const finalHeight = Math.min(containerHeight, maxHeight);

      return {
        width: containerWidth,
        height: finalHeight,
        aspectRatio: targetAspectRatio,
        maxWidth: containerWidth,
      };
    },
    [SCREEN_WIDTH, imageDimensions]
  );

  // Function to calculate image positioning style based on crop position
  const getImagePositioningStyle = useCallback((media: MediaItem) => {
    const cropPosition =
      typeof media.cropPosition === 'number'
        ? media.cropPosition
        : typeof media.translateY === 'number'
          ? media.translateY
          : 0;

    if (
      media.aspectRatio === '9:16' ||
      media.aspectRatio === '4:5' ||
      media.aspectRatio === '7:12'
    ) {
      if (cropPosition < -0.3) {
        return {
          justifyContent: 'flex-start' as const,
          alignItems: 'center' as const,
        };
      } else if (cropPosition > 0.3) {
        return {
          justifyContent: 'flex-end' as const,
          alignItems: 'center' as const,
        };
      }
    }
    return { justifyContent: 'center' as const, alignItems: 'center' as const };
  }, []);

  const createYouTubeMediaPost = (videoId: string): MediaPost => ({
    type: 'media',
    mediaType: 'youtube',
    youtubeVideoId: videoId,
    mediaItems: [],
    location: undefined,
  });

  const getYouTubeVideoId = (text: string) => {
    const youtubeRegex =
      /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = text.match(youtubeRegex);
    return match ? match[1] : null;
  };

  const renderMedia = () => {
    const content = localPost.content;
    if (!content) return null;

    let mediaUrl: string | undefined;
    let isVideo = false;
    let media: MediaItem | { aspectRatio: string } | undefined;
    let containerStyle: {
      width: number;
      height: number;
      aspectRatio: number;
      maxWidth: number;
    };

    // Determine media type and properties first
    if (isTextPostContent(content) && content.body) {
      const videoId = getYouTubeVideoId(content.body);
      if (videoId) {
        containerStyle = getContainerDimensions({ aspectRatio: '16:9' });
        return (
          // Render YouTube preview directly
          <Pressable
            onPress={handlePress}
            style={[styles.mediaContainer, { height: containerStyle.height }]}
          >
            <View style={styles.thumbnailContainer}>
              <Image
                source={{
                  uri: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
                }}
                style={styles.youtubeThumbnail}
                resizeMode="cover"
              />
              <View style={styles.playButtonOverlay}>
                <MaterialCommunityIcons
                  name="play-circle"
                  size={64}
                  color="#ffffff"
                />
              </View>
            </View>
          </Pressable>
        );
      }
      return null;
    } else if (isSharedVideoPostContent(content)) {
      // Ensure thumbnailUrl is a string before assigning
      if (!content.thumbnailUrl) {
        console.warn(
          'SharedVideoPost missing thumbnailUrl for post:',
          localPost._id
        );
        mediaUrl = undefined;
      } else {
        mediaUrl = content.thumbnailUrl;
      }
      isVideo = false;
      media = { aspectRatio: '16:9' };
      containerStyle = getContainerDimensions(media);
    } else if (
      isMediaPostContent(content) &&
      content.mediaType === 'youtube' &&
      content.youtubeVideoId
    ) {
      containerStyle = getContainerDimensions({ aspectRatio: '16:9' });
      return (
        <View
          style={[styles.mediaContainer, { height: containerStyle.height }]}
        >
          <CustomYouTubePlayer
            videoId={content.youtubeVideoId}
            style={styles.youtubePlayer}
          />
        </View>
      );
    } else if (
      isMicroblogPostContent(content) ||
      isMicroblogPreviewPostContent(content)
    ) {
      media = isMicroblogPostContent(content)
        ? content.coverImage
        : content.previewImage;
      if (!media) return null;
      // Ensure media is treated as MediaItem and provide fallback for URL
      const potentialUrl =
        (media as MediaItem).variants?.original?.urls?.jpeg ||
        (media as MediaItem).variants?.original?.urls?.webp ||
        (media as MediaItem).variants?.medium?.urls?.jpeg ||
        (media as MediaItem).url;
      mediaUrl = getMediaUrl(potentialUrl ?? ''); // Provide empty string fallback
      containerStyle = getContainerDimensions(media as MediaItem); // Pass MediaItem
    } else if (isMediaPostContent(content)) {
      if (!Array.isArray(content.mediaItems) || content.mediaItems.length === 0)
        return null;
      const currentItem =
        content.mediaItems[currentMediaIndex] || content.mediaItems[0];
      if (!currentItem) return null;
      media = currentItem;
      // Type guard to ensure media is MediaItem before accessing properties
      if ('type' in media && media.type === 'video' && media.videoUrl) {
        // Ensure videoUrl is a non-empty string before calling getMediaUrl
        if (
          typeof media.videoUrl === 'string' &&
          media.videoUrl.trim() !== ''
        ) {
          mediaUrl = getMediaUrl(media.videoUrl); // Pass validated URL string
        } else {
          console.warn('Video item missing valid videoUrl:', media);
          mediaUrl = undefined; // Explicitly set to undefined if URL is invalid/empty
        }
        isVideo = true;
        // Be more specific: check if it's a MediaItem before passing
      } else if (media && typeof media === 'object' && 'type' in media) {
        // getMediaUrl handles internal checks for URL properties within the MediaItem
        mediaUrl = getMediaUrl(media as MediaItem); // Pass MediaItem (cast might be needed if TS still unsure)
        isVideo = false;
      } else {
        // Handle cases where media might not be a full MediaItem (though unlikely here)
        console.warn('Media item is not a standard MediaItem:', media);
        return null;
      }
      containerStyle = getContainerDimensions(media);
    } else if (isVideoPost(content)) {
      // Ensure videoUrl is a string before assigning
      if (!content.videoUrl) {
        console.warn('VideoPost missing videoUrl for post:', localPost._id);
        mediaUrl = undefined; // Let the final check handle the placeholder
      } else {
        mediaUrl = content.videoUrl;
      }
      isVideo = true;
      media = { aspectRatio: '16:9' };
      containerStyle = getContainerDimensions(media);
    } else {
      return null;
    }

    if (!mediaUrl || !media || !containerStyle) {
      console.warn(
        'Final check failed: Media URL, media item, or containerStyle not available for post:',
        localPost._id,
        'Type:',
        content.type
      );
      const placeholderStyle = containerStyle
        ? [
            styles.mediaPlaceholder,
            {
              height: containerStyle.height,
              backgroundColor: isDarkMode ? '#27272a' : '#f3f4f6',
            },
          ]
        : [
            styles.mediaPlaceholder,
            {
              aspectRatio: 1,
              backgroundColor: isDarkMode ? '#27272a' : '#f3f4f6',
            },
          ];
      return (
        <View style={placeholderStyle}>
          <MaterialCommunityIcons
            name={isVideo ? 'movie-off-outline' : 'image-off'}
            size={24}
            color={isDarkMode ? '#A1A1AA' : '#666666'}
          />
          <Text
            style={[
              styles.mediaPlaceholderText,
              { color: isDarkMode ? '#A1A1AA' : '#666666' },
            ]}
          >
            {isVideo ? 'Video unavailable' : 'Media unavailable'}
          </Text>
        </View>
      );
    }

    // Render Video or Image based on isVideo flag
    if (isVideo) {
      // Render Video component and pass isViewable
      return (
        <VideoPost
          post={localPost}
          onRefresh={onRefresh}
          isViewable={isViewable}
        />
      );
    } else {
      // Explicit check to satisfy TypeScript before rendering Image
      if (typeof mediaUrl !== 'string') {
        console.warn(
          'Media URL is not a string for Image component, rendering placeholder. Post:',
          localPost._id
        );
        const placeholderStyle = containerStyle
          ? [
              styles.mediaPlaceholder,
              {
                height: containerStyle.height,
                backgroundColor: isDarkMode ? '#27272a' : '#f3f4f6',
              },
            ]
          : [
              styles.mediaPlaceholder,
              {
                aspectRatio: 1,
                backgroundColor: isDarkMode ? '#27272a' : '#f3f4f6',
              },
            ];
        return (
          <View style={placeholderStyle}>
            <MaterialCommunityIcons
              name="image-off"
              size={24}
              color={isDarkMode ? '#A1A1AA' : '#666666'}
            />
            <Text
              style={[
                styles.mediaPlaceholderText,
                { color: isDarkMode ? '#A1A1AA' : '#666666' },
              ]}
            >
              Media unavailable
            </Text>
          </View>
        );
      }

      // Render Image component (mediaUrl is now guaranteed to be a string)
      // Show placeholder if EITHER initial loading is happening OR the image component hasn't rendered yet
      const showPlaceholder = isMediaLoading || !isImageRendered;

      return (
        <>
          {/* Render Skeleton Placeholder instead of ActivityIndicator */}
          {showPlaceholder && !imageErrors[currentMediaIndex] && (
            <View
              style={[
                styles.skeletonPlaceholder, // Use a new style for the skeleton
                {
                  width: containerStyle.width,
                  height: containerStyle.height,
                  backgroundColor: isDarkMode ? '#27272a' : '#e5e7eb', // Grey background
                },
              ]}
            />
          )}
          {/* Keep Image mounted but potentially invisible while loading to trigger onLoad */}
          <View
            style={[
              styles.mediaWrapper,
              getImagePositioningStyle(media as MediaItem), // Cast needed as media could be simple aspect ratio
              // Hide the actual image view until it's rendered to prevent flash
              { opacity: isImageRendered ? 1 : 0 },
            ]}
          >
            <View
              style={{
                width: containerStyle.width,
                height: containerStyle.height,
                overflow: 'hidden',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Image
                source={{ uri: mediaUrl }} // Use mediaUrl directly
                style={[
                  {
                    width: containerStyle.width,
                    height: containerStyle.height,
                  },
                  imageErrors[currentMediaIndex] && styles.errorMedia,
                ]}
                resizeMode="cover"
                onLoadStart={() => {
                  // Don't necessarily set isMediaLoading true here, rely on prefetch state
                  // setIsMediaLoading(true);
                  setIsImageRendered(false); // Ensure rendered state is false when load starts
                }}
                onLoad={() => {
                  setIsMediaLoading(false); // Ensure background loading stops
                  setIsImageRendered(true); // Mark as rendered
                  // Re-evaluate the correct media URL within the onLoad scope
                  const currentItem =
                    localPost.content && isMediaPostContent(localPost.content)
                      ? localPost.content.mediaItems?.[currentMediaIndex]
                      : null;
                  const currentMediaUrl = currentItem
                    ? getMediaUrl(currentItem as MediaItem)
                    : undefined; // Get URL again safely

                  // Load dimensions only if not already loaded or if aspect ratio was just assumed
                  if (!imageDimensions || !currentItem?.aspectRatio) {
                    // Check if we successfully got a string URL this time
                    if (typeof currentMediaUrl === 'string') {
                      // Assign to explicitly typed variable before passing
                      const confirmedUrl: string = currentMediaUrl;
                      loadImageDimensions(confirmedUrl);
                    } else {
                      console.warn(
                        '[Post] currentMediaUrl is not a string in onLoad, cannot load dimensions.'
                      );
                    }
                  }
                }}
                onError={() => handleImageError(currentMediaIndex)}
              />
            </View>
          </View>
        </>
      );
    }
  };

  const renderContent = () => {
    if (!localPost.content) return null;

    // Handle text posts
    if (isTextPostContent(localPost.content)) {
      return (
        <Pressable onPress={handlePress}>
          <TextPostPreview post={localPost} onRefresh={onRefresh} />
        </Pressable>
      );
    }

    // Note: SharedVideo is rendered as an image preview here, clicking navigates
    if (
      isVideoPost(localPost.content) ||
      (isMediaPostContent(localPost.content) &&
        (localPost.content.mediaType === 'video' ||
          localPost.content.mediaType === 'youtube')) ||
      isSharedVideoPostContent(localPost.content)
    ) {
      return (
        <Pressable onPress={handlePress}>
          {/* Add the overlaid header here */}
          <View style={styles.overlaidHeader}>
            <LinearGradient
              colors={['rgba(0,0,0,0.3)', 'transparent']}
              style={styles.headerGradient}
            >
              <View style={styles.headerContent}>
                <View style={styles.headerLeft}>
                  <TouchableOpacity
                    onPress={() => {
                      if (localPost.user?._id && localPost.user?.username) {
                        // Use router.push with pathname and params
                        router.push({
                          pathname: '/profile', // Use the screen name/path
                          params: {
                            userId: localPost.user._id,
                            username: localPost.user.username,
                          },
                        });
                      }
                    }}
                    style={styles.userInfo}
                  >
                    <ProfileAvatar
                      username={localPost.user?.username ?? 'Unknown User'}
                      profilePicture={localPost.user?.profilePicture || null}
                      size={32}
                      updatedAt={new Date().toISOString()} // Consider if a more static value is needed
                      containerStyle={[
                        styles.avatar,
                        { width: 32, height: 32 },
                      ]}
                    />
                    <Text style={styles.username}>
                      {localPost.user?.username || 'Unknown User'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </LinearGradient>
          </View>
          {renderMedia()}
        </Pressable>
      );
    }

    // For Image and Microblog posts
    if (
      isMediaPostContent(localPost.content) ||
      isMicroblogPostContent(localPost.content) ||
      isMicroblogPreviewPostContent(localPost.content)
    ) {
      return (
        <Pressable onPress={handlePress}>
          <GestureDetector gesture={gesture}>
            <Animated.View
              style={[
                styles.mediaContainer,
                useAnimatedStyle(() => ({
                  transform: [{ translateX: translateX.value }],
                })),
              ]}
            >
              <View style={styles.overlaidHeader}>
                <LinearGradient
                  colors={['rgba(0,0,0,0.3)', 'transparent']}
                  style={styles.headerGradient}
                >
                  <View style={styles.headerContent}>
                    <View style={styles.headerLeft}>
                      <TouchableOpacity
                        onPress={() => {
                          if (localPost.user?._id && localPost.user?.username) {
                            // Use router.push with pathname and params
                            router.push(
                              `/(app)/(settings)/profile?userId=${localPost.user._id}&username=${localPost.user.username}`
                            );
                            // router.push({
                            //   pathname: '/profile', // Use the screen name/path
                            //   params: { userId: localPost.user._id, username: localPost.user.username }
                            // });
                          }
                        }}
                        style={styles.userInfo}
                      >
                        <ProfileAvatar
                          username={localPost.user?.username ?? 'Unknown User'}
                          profilePicture={
                            localPost.user?.profilePicture || null
                          }
                          size={32}
                          updatedAt={new Date().toISOString()}
                          containerStyle={[
                            styles.avatar,
                            { width: 32, height: 32 },
                          ]}
                        />
                        <Text style={styles.username}>
                          {localPost.user?.username || 'Unknown User'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </LinearGradient>
              </View>

              {renderMedia()}

              {/* Render microblog overlay if applicable */}
              {(() => {
                const content = localPost.content;
                if (!content) return null;

                if (
                  isMicroblogPostContent(content) ||
                  isMicroblogPreviewPostContent(content)
                ) {
                  return (
                    <View style={styles.microblogOverlay}>
                      <LinearGradient
                        colors={[
                          'transparent',
                          'rgba(0, 0, 0, 0.32)',
                          'rgba(0, 0, 0, 0.81)',
                        ]}
                        style={styles.microblogGradient}
                      >
                        {content.title && (
                          <Text style={styles.microblogTitle} numberOfLines={3}>
                            {content.title}
                          </Text>
                        )}
                        <View style={styles.microblogMetadata}>
                          {content.location && (
                            <>
                              <Text style={styles.microblogLocation}>
                                {content.location}
                              </Text>
                              <Text style={styles.microblogDot}>•</Text>
                            </>
                          )}
                          <Text style={styles.microblogDate}>
                            {new Date(localPost.createdAt).toLocaleDateString()}
                          </Text>
                        </View>
                      </LinearGradient>
                    </View>
                  );
                }

                return null;
              })()}
            </Animated.View>
          </GestureDetector>

          {/* Media navigation dots for posts with multiple media items */}
          {localPost.content &&
            isMediaPostContent(localPost.content) &&
            localPost.content.mediaItems?.length > 1 && (
              <View style={styles.mediaNav}>
                {localPost.content.mediaItems.map(
                  (item: MediaItem, idx: number) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => setCurrentMediaIndex(idx)}
                      style={[
                        styles.mediaNavDot,
                        currentMediaIndex === idx && styles.mediaNavDotActive,
                      ]}
                    />
                  )
                )}
              </View>
            )}
        </Pressable>
      );
    }

    // Fallback for unknown types
    return null;
  };

  return (
    <GestureHandlerRootView>
      <View
        style={[
          styles.container,
          { backgroundColor: isDarkMode ? '#000000' : '#ffffff' },
        ]}
      >
        <View style={styles.postContent}>{renderContent()}</View>

        <PostCommentsDrawer
          post={localPost}
          isVisible={showComments}
          onClose={() => setShowComments(false)}
          onComment={(updatedPost: PostType) => {
            setLocalPost((prev) => ({
              ...prev,
              ...updatedPost,
              user: prev.user,
            }));
            onRefresh?.(updatedPost);
          }}
        />

        <EditCaptionModal
          post={localPost}
          visible={showEditModal}
          onClose={() => setShowEditModal(false)}
          onUpdate={(updatedPost: PostType) => {
            setLocalPost((prev) => ({
              ...prev,
              ...updatedPost,
              user: prev.user,
            }));
            onRefresh?.(updatedPost);
          }}
        />
      </View>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  mediaWrapper: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    display: 'flex',
    position: 'relative',
  },
  container: {
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#ffffff',
  },
  postActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  actionCount: {
    marginLeft: 4,
    fontSize: 14,
    fontFamily: 'Roobert-Medium',
  },
  postContent: {
    position: 'relative',
    zIndex: 1,
    borderRadius: 24,
    overflow: 'hidden',
  },
  mediaContainer: {
    width: '100%',
    position: 'relative',
    backgroundColor: '#000000',

    alignSelf: 'center',
  },
  media: {
    width: '100%',

    zIndex: 1,
    alignSelf: 'center',
  },
  mediaPlaceholder: {
    width: '100%',
    height: undefined,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  mediaPlaceholderText: {
    marginTop: 8,
    fontSize: 14,
    fontFamily: 'Roobert',
  },
  errorMedia: {
    opacity: 0.5,
  },
  overlaidHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  headerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flex: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 16,
  },
  userInfo: {
    fontFamily: 'Roobert-Medium',
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    borderRadius: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#ae25e3',
  },
  username: {
    letterSpacing: 0.5,
    fontFamily: 'Roobert-Medium',
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  microblogOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 50,
  },
  microblogGradient: {
    width: '100%',
    height: 260,
    padding: 20,
    paddingBottom: 32,
    justifyContent: 'flex-end',
  },
  microblogTitle: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 35,
    fontWeight: '600',
    marginBottom: 12,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
    flexWrap: 'wrap',
    lineHeight: 48,
  },
  microblogMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  microblogLocation: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  microblogDot: {
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.8,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  microblogDate: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  thumbnailContainer: {
    position: 'relative',
    width: '100%',
    height: '100%',
    backgroundColor: '#000000',
  },
  youtubeThumbnail: {
    width: '100%',
    height: '100%',
    opacity: 0.7,
  },
  playButtonOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  youtubePlayer: {
    width: '100%',
    height: '100%',
  },
  mediaNav: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  mediaNavDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  mediaNavDotActive: {
    backgroundColor: '#FFFFFF',
  },
  skeletonPlaceholder: {
    // Added style for the skeleton placeholder
    position: 'absolute', // Position it absolutely like the mediaPlaceholder
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1, // Ensure it's above potential background but below error/content
    // backgroundColor is set dynamically inline
  },
});

// Memoize the Post component to prevent unnecessary re-renders
export default React.memo(Post);

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image'; // Use Expo Image instead of React Native Image
import ProfileAvatar from '../Common/ProfileAvatar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { getMediaUrl, getImagePositioningStyle } from '../../utils/imageUtils';
import { Post as PostType, MediaItem } from '../../types/post';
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
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import postService from '../../services/postService';

// Import type guards for consistent usage
import {
  isTextPost,
  isMediaPost,
  isMicroblogPost,
  isMicroblogPreviewPost,
  isVideoPost,
} from '../../types/post';

// Type guard for SharedVideoPost
function isSharedVideoPostContent(
  content: any | undefined
): content is { type: 'sharedVideo' } {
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
  isViewable?: boolean;
}

// Helper function for safer content type checking
function getContentType(post: PostType): string | null {
  if (!post.content) return null;
  return post.content.type;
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
  const router = useRouter();
  const { user } = useAuth();
  const { isDarkMode } = useTheme();
  const queryClient = useQueryClient();

  // Use state only for UI-related values
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [isImageRendered, setIsImageRendered] = useState(false);

  // Animations for gestures
  const translateX = useSharedValue(0);
  const context = useSharedValue({ x: 0 });

  // Check if post is saved - use React Query
  const { data: savedStatus } = useQuery({
    queryKey: ['savedStatus', post._id],
    queryFn: () => postService.checkSavedStatus(post._id),
    enabled: !!post._id,
  });

  // Post like mutation - use React Query
  const likeMutation = useMutation({
    mutationFn: () => postService.likePost(post._id),
    onMutate: () => {
      // Optimistic update
      const previousPost = queryClient.getQueryData(['post', post._id]);
      queryClient.setQueryData(['post', post._id], (old: any) => ({
        ...old,
        liked: !post.liked,
        likesCount: post.liked ? post.likesCount - 1 : post.likesCount + 1,
      }));
      return { previousPost };
    },
    onError: (error, _, context) => {
      // On error, revert to old data
      queryClient.setQueryData(['post', post._id], context?.previousPost);
      Alert.alert('Error', 'Failed to like post');
    },
    onSettled: () => {
      // Refresh data
      queryClient.invalidateQueries({ queryKey: ['post', post._id] });
    },
  });

  // Bookmark mutation - use React Query
  const bookmarkMutation = useMutation({
    mutationFn: () => postService.bookmarkPost(post._id),
    onMutate: () => {
      // Optimistic update
      const previousPost = queryClient.getQueryData(['post', post._id]);
      const isCurrentlySaved =
        savedStatus?.saved || post.bookmarked || post.saved;
      queryClient.setQueryData(['post', post._id], (old: any) => ({
        ...old,
        bookmarked: !isCurrentlySaved,
        saved: !isCurrentlySaved,
      }));
      return { previousPost };
    },
    onError: (error, _, context) => {
      // On error, revert to old data
      queryClient.setQueryData(['post', post._id], context?.previousPost);
      Alert.alert('Error', 'Failed to save post');
    },
    onSettled: () => {
      // Refresh data
      queryClient.invalidateQueries({ queryKey: ['post', post._id] });
      queryClient.invalidateQueries({ queryKey: ['savedStatus', post._id] });
    },
  });

  // Simplified state derived from props and queries
  const isOwner = !!user && !!post?.user?._id && post.user._id === user._id;
  const isLiked = post?.liked || false;
  const isSaved =
    savedStatus?.saved || post?.bookmarked || post?.saved || false;

  // Handle like button press
  const handleLike = useCallback(() => {
    if (!post?._id || !user?.id || likeMutation.isPending) return;
    likeMutation.mutate();
  }, [post._id, user?.id, likeMutation]);

  // Handle bookmark button press
  const handleBookmark = useCallback(() => {
    if (!post?._id || !user?.id || bookmarkMutation.isPending) return;
    bookmarkMutation.mutate();
  }, [post._id, user?.id, bookmarkMutation]);

  // Handle post click
  const handlePress = useCallback(() => {
    if (!post?._id) return;

    if (onClick) {
      onClick(post);
      return;
    }

    // Use optional chaining and type guards for safer access
    if (post.content) {
      if (
        isMicroblogPost(post.content) ||
        isMicroblogPreviewPost(post.content)
      ) {
        router.push({
          pathname: '/microblog-detail',
          params: { postId: post._id },
        });
      } else {
        router.push({
          pathname: '/post',
          params: { postId: post._id },
        });
      }
    } else {
      router.push({
        pathname: '/post',
        params: { postId: post._id },
      });
    }
  }, [post, onClick, router]);

  // Gesture handler for swipeable content
  const gesture = Gesture.Pan()
    .minDistance(10)
    .activeOffsetX([-10, 10])
    .failOffsetY([-5, 5])
    .onStart(() => {
      context.value = { x: translateX.value };
    })
    .onUpdate((event: PanGestureHandlerEventPayload) => {
      'worklet';
      const mediaItems =
        post.content && isMediaPost(post.content)
          ? post.content.mediaItems
          : null;
      if (mediaItems && mediaItems.length > 1) {
        const newX = event.translationX + context.value.x;
        const maxX = (mediaItems.length - 1) * SCREEN_WIDTH;
        translateX.value = Math.max(-maxX, Math.min(newX, 0));
      }
    })
    .onEnd((event: PanGestureHandlerEventPayload) => {
      'worklet';
      const mediaItems =
        post.content && isMediaPost(post.content)
          ? post.content.mediaItems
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

  // Function to get container dimensions with better aspect ratio handling
  const getContainerDimensions = useCallback(
    (media: MediaItem | { aspectRatio?: string | null }) => {
      const containerWidth = SCREEN_WIDTH - 16;
      let targetAspectRatio = 1; // Default aspect ratio (square)

      // Try to parse aspect ratio from the media object
      if (media.aspectRatio) {
        const parts = media.aspectRatio.split(':');
        if (parts.length === 2) {
          const w = parseFloat(parts[0]);
          const h = parseFloat(parts[1]);
          if (!isNaN(w) && !isNaN(h) && w > 0 && h > 0) {
            targetAspectRatio = w / h;
          }
        }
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
    [SCREEN_WIDTH]
  );

  // Simplified renderMedia function focusing on media URL extraction
  const getMediaInfo = useCallback(() => {
    const content = post.content;
    if (!content) return null;

    // Default values
    let mediaUrl: string | undefined;
    let isVideo = false;
    let media: MediaItem | { aspectRatio: string } | undefined;

    // Determine media type and extract relevant info
    if (isSharedVideoPostContent(content)) {
      mediaUrl = content.thumbnailUrl;
      isVideo = false;
      media = { aspectRatio: '16:9' };
    } else if (
      isMediaPost(content) &&
      content.mediaType === 'youtube' &&
      content.youtubeVideoId
    ) {
      return {
        type: 'youtube',
        videoId: content.youtubeVideoId,
        media: { aspectRatio: '16:9' },
      };
    } else if (isMicroblogPost(content) || isMicroblogPreviewPost(content)) {
      media = isMicroblogPost(content)
        ? content.coverImage
        : content.previewImage;
      if (!media) return null;

      const potentialUrl =
        (media as MediaItem).variants?.original?.urls?.jpeg ||
        (media as MediaItem).variants?.original?.urls?.webp ||
        (media as MediaItem).variants?.medium?.urls?.jpeg ||
        (media as MediaItem).url;
      mediaUrl = getMediaUrl(potentialUrl ?? '');
    } else if (isMediaPost(content)) {
      if (!Array.isArray(content.mediaItems) || content.mediaItems.length === 0)
        return null;
      const currentItem =
        content.mediaItems[currentMediaIndex] || content.mediaItems[0];
      if (!currentItem) return null;

      media = currentItem;
      if (currentItem.type === 'video' && currentItem.videoUrl) {
        mediaUrl = getMediaUrl(currentItem.videoUrl);
        isVideo = true;
      } else {
        mediaUrl = getMediaUrl(currentItem as MediaItem);
        isVideo = false;
      }
    } else if (isVideoPost(content)) {
      mediaUrl = content.videoUrl;
      isVideo = true;
      media = { aspectRatio: '16:9' };
    } else {
      return null;
    }

    return { mediaUrl, isVideo, media, type: 'media' };
  }, [post.content, currentMediaIndex]);

  // Simplified render functions for different content types
  const renderMedia = () => {
    const mediaInfo = getMediaInfo();
    if (!mediaInfo) return null;

    if (mediaInfo.type === 'youtube' && mediaInfo.videoId) {
      const containerStyle = getContainerDimensions({ aspectRatio: '16:9' });
      return (
        <View
          style={[styles.mediaContainer, { height: containerStyle.height }]}
        >
          <CustomYouTubePlayer
            videoId={mediaInfo.videoId}
            style={styles.youtubePlayer}
          />
        </View>
      );
    }

    const { mediaUrl, isVideo, media } = mediaInfo;
    const containerStyle = getContainerDimensions(
      media || { aspectRatio: '1:1' }
    );

    if (!mediaUrl || !media) {
      return (
        <View
          style={[
            styles.mediaPlaceholder,
            {
              height: containerStyle.height,
              backgroundColor: isDarkMode ? '#27272a' : '#f3f4f6',
            },
          ]}
        >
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

    if (isVideo) {
      return (
        <VideoPost post={post} onRefresh={onRefresh} isViewable={isViewable} />
      );
    } else {
      return (
        <>
          {!isImageRendered && (
            <View
              style={[
                styles.skeletonPlaceholder,
                {
                  width: containerStyle.width,
                  height: containerStyle.height,
                  backgroundColor: isDarkMode ? '#27272a' : '#e5e7eb',
                },
              ]}
            />
          )}
          <View
            style={[
              styles.mediaWrapper,
              getImagePositioningStyle(media as MediaItem),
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
                source={{ uri: mediaUrl }}
                style={{
                  width: containerStyle.width,
                  height: containerStyle.height,
                }}
                contentFit="cover"
                transition={300}
                onLoadStart={() => setIsImageRendered(false)}
                onLoad={() => setIsImageRendered(true)}
              />
            </View>
          </View>
        </>
      );
    }
  };

  const renderContent = () => {
    if (!post.content) return null;

    // Handle text posts
    if (isTextPost(post.content)) {
      return (
        <Pressable onPress={handlePress}>
          <TextPostPreview post={post} onRefresh={onRefresh} />
        </Pressable>
      );
    }

    // Note: SharedVideo is rendered as an image preview here, clicking navigates
    if (
      isVideoPost(post.content) ||
      (isMediaPost(post.content) &&
        (post.content.mediaType === 'video' ||
          post.content.mediaType === 'youtube')) ||
      isSharedVideoPostContent(post.content)
    ) {
      return (
        <Pressable onPress={handlePress}>
          <View style={styles.overlaidHeader}>
            <LinearGradient
              colors={['rgba(0,0,0,0.3)', 'transparent']}
              style={styles.headerGradient}
            >
              <View style={styles.headerContent}>
                <View style={styles.headerLeft}>
                  <TouchableOpacity
                    onPress={() => {
                      if (post.user?._id && post.user?.username) {
                        router.push({
                          pathname: '/profile',
                          params: {
                            userId: post.user._id,
                            username: post.user.username,
                          },
                        });
                      }
                    }}
                    style={styles.userInfo}
                  >
                    <ProfileAvatar
                      username={post.user?.username ?? 'Unknown User'}
                      profilePicture={post.user?.profilePicture || null}
                      size={32}
                      updatedAt={new Date().toISOString()}
                      containerStyle={[
                        styles.avatar,
                        { width: 32, height: 32 },
                      ]}
                    />
                    <Text style={styles.username}>
                      {post.user?.username || 'Unknown User'}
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
      isMediaPost(post.content) ||
      isMicroblogPost(post.content) ||
      isMicroblogPreviewPost(post.content)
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
                          if (post.user?._id && post.user?.username) {
                            router.push(
                              `/(app)/(stacks)/(main)/(settings)/profile?userId=${post.user._id}&username=${post.user.username}`
                            );
                          }
                        }}
                        style={styles.userInfo}
                      >
                        <ProfileAvatar
                          username={post.user?.username ?? 'Unknown User'}
                          profilePicture={post.user?.profilePicture || null}
                          size={32}
                          updatedAt={new Date().toISOString()}
                          containerStyle={[
                            styles.avatar,
                            { width: 32, height: 32 },
                          ]}
                        />
                        <Text style={styles.username}>
                          {post.user?.username || 'Unknown User'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </LinearGradient>
              </View>

              {renderMedia()}

              {/* Render microblog overlay if applicable */}
              {(isMicroblogPost(post.content) ||
                isMicroblogPreviewPost(post.content)) && (
                <View style={styles.microblogOverlay}>
                  <LinearGradient
                    colors={[
                      'transparent',
                      'rgba(0, 0, 0, 0.32)',
                      'rgba(0, 0, 0, 0.81)',
                    ]}
                    style={styles.microblogGradient}
                  >
                    {post.content.title && (
                      <Text style={styles.microblogTitle} numberOfLines={3}>
                        {post.content.title}
                      </Text>
                    )}
                    <View style={styles.microblogMetadata}>
                      {post.content.location && (
                        <>
                          <Text style={styles.microblogLocation}>
                            {post.content.location}
                          </Text>
                          <Text style={styles.microblogDot}>•</Text>
                        </>
                      )}
                      <Text style={styles.microblogDate}>
                        {new Date(post.createdAt).toLocaleDateString()}
                      </Text>
                    </View>
                  </LinearGradient>
                </View>
              )}
            </Animated.View>
          </GestureDetector>

          {/* Media navigation dots for posts with multiple media items */}
          {post.content &&
            isMediaPost(post.content) &&
            post.content.mediaItems?.length > 1 && (
              <View style={styles.mediaNav}>
                {post.content.mediaItems.map((item: MediaItem, idx: number) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => setCurrentMediaIndex(idx)}
                    style={[
                      styles.mediaNavDot,
                      currentMediaIndex === idx && styles.mediaNavDotActive,
                    ]}
                  />
                ))}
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
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
});

// Memoize the Post component to prevent unnecessary re-renders
export default React.memo(Post);

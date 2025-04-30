import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  Text,
  TouchableOpacity,
  Platform,
  Animated,
  Share,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons'; // Added Ionicons
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { MainStackScreenProps } from '../types/navigation';
import {
  Post as PostType,
  isMediaPost,
  isVideoPost,
  isSharedVideoPost,
} from '../types/post'; // Import isSharedVideoPost
import ProfileAvatar from '../components/Common/ProfileAvatar';
import { format } from 'date-fns';
import PostComments from '../components/Post/PostComments';
import LikeAvatarGroup from '../components/Common/LikeAvatarGroup';
import postService from '../services/postService';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import WebView from 'react-native-webview';
import ContextMenu from '../components/Common/ContextMenu';
import { router, useLocalSearchParams } from 'expo-router';

type Props = {};
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const VideoPostScreen: React.FC<Props> = ({}) => {
  const { themeMode } = useTheme();
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const isDark = themeMode === 'dark';
  const [post, setPost] = useState<PostType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentsVisible, setCommentsVisible] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [showContextMenu, setShowContextMenu] = useState(false);
  const commentsHeight = useRef(new Animated.Value(0)).current;
  const videoRef = useRef<Video>(null);

  const isOwner = post?.user?._id === user?.id;
  const isAdmin = user?.isAdmin === true;

  useEffect(() => {
    const fetchPost = async () => {
      try {
        setLoading(true);
        const fetchedPost = await postService.getPost(params.postId);
        setPost(fetchedPost);
        setError(null);
      } catch (err: any) {
        console.error('Error fetching post:', err);
        setError(err.message || 'Failed to load post');
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [params.postId]);

  const handleDelete = async () => {
    try {
      await postService.deletePost(post!._id);
      router.back();
    } catch (error) {
      console.error('Error deleting post:', error);
      Alert.alert('Error', 'Failed to delete post');
    }
  };

  const handleReport = () => {
    Alert.alert('Report', 'Post has been reported');
  };

  const menuItems =
    isOwner || isAdmin
      ? [
          {
            icon: 'delete-outline' as const,
            label: 'Delete Post',
            onPress: handleDelete,
            destructive: true,
          },
        ]
      : [
          {
            icon: 'flag-outline' as const,
            label: 'Report Post',
            onPress: handleReport,
            destructive: true,
          },
        ];

  if (loading) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
        ]}
      >
        <View style={styles.centered}>
          <ActivityIndicator
            size="large"
            color={isDark ? '#FFFFFF' : '#000000'}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !post) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
        ]}
      >
        <View style={styles.centered}>
          <Text
            style={[
              styles.errorText,
              { color: isDark ? '#FFFFFF' : '#000000' },
            ]}
          >
            {error || 'Post not found'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const getVideoInfo = () => {
    if (!post.content || typeof post.content !== 'object') {
      console.log('No content found in post');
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

    // For MediaPost format (uploaded videos) - Keep this check
    else if (isMediaPost(post.content) && post.content.mediaType === 'video') {
      const mediaItem = post.content.mediaItems[0];
      if (mediaItem?.variants?.original?.urls?.video) {
        return {
          type: 'direct' as const,
          url: mediaItem.variants.original.urls.video,
        };
      }
    }

    // For legacy VideoPost format - Handle separately now
    else if (isVideoPost(post.content) && post.content.videoUrl) {
      // For YouTube videos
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
      }
      // For Vimeo videos
      else if (
        post.content.videoUrl &&
        post.content.videoUrl.includes('vimeo.com')
      ) {
        const videoId = post.content.videoUrl.match(/vimeo\.com\/(\d+)/)?.[1];
        if (videoId) {
          return {
            type: 'vimeo' as const,
            url: `https://player.vimeo.com/video/${videoId}?autoplay=1`,
          };
        }
      }
      // For direct video URLs
      else {
        return {
          type: 'direct' as const,
          url: post.content.videoUrl,
        };
      }
    }

    return { type: 'none' as const };
  };

  const videoInfo = getVideoInfo();

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
      ]}
      edges={['bottom', 'left', 'right']} // Changed edges
    >
      {/* Header copied from PostScreen */}
      <View
        style={[
          styles.emptyHeader,
          { backgroundColor: isDark ? '#000000' : '#ffffff' },
        ]}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.headerBackButton}
          >
            <Ionicons
              name="arrow-back"
              size={20}
              color={isDark ? '#ffffff' : '#000000'}
            />
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
          <TouchableOpacity
            onPress={() => setShowContextMenu(true)} // Changed from setShowMenu
            style={styles.headerMenuButton}
          >
            <MaterialCommunityIcons
              name="dots-horizontal"
              size={24}
              color={isDark ? '#ffffff' : '#000000'}
            />
          </TouchableOpacity>
        </View>
      </View>
      {/* End Header */}

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.videoContainer}>
          {videoInfo.type === 'direct' && (
            <Video
              ref={videoRef}
              source={{ uri: videoInfo.url }}
              style={styles.video}
              useNativeControls
              resizeMode={ResizeMode.CONTAIN}
              isLooping
              shouldPlay={false}
              onPlaybackStatusUpdate={(status: AVPlaybackStatus) => {
                if (!status.isLoaded) {
                  if ('error' in status) {
                    console.error('Video playback error:', status.error);
                    Alert.alert(
                      'Error',
                      'Failed to load video. Please try again later.'
                    );
                  }
                  return;
                }

                if (!status.isPlaying && !status.didJustFinish) {
                  videoRef.current?.playAsync();
                }
              }}
              onError={(error: string) => {
                console.error('Video playback error:', error);
                Alert.alert('Error', 'Failed to play video');
              }}
            />
          )}
          {(videoInfo.type === 'youtube' || videoInfo.type === 'vimeo') && (
            <WebView
              style={styles.video}
              source={{ uri: videoInfo.url }}
              allowsFullscreenVideo
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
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
            <View style={[styles.video, styles.errorContainer]}>
              <Text style={styles.errorText}>Video not available</Text>
            </View>
          )}
        </View>

        <View style={styles.metadataContainer}>
          <TouchableOpacity
            style={styles.userInfo}
            onPress={() =>
              router.push({
                pathname: '/profile',
                params: { userId: post.user._id },
              })
            }
          >
            <ProfileAvatar
              username={post.user.username}
              profilePicture={post.user.profilePicture || null}
              updatedAt={post.updatedAt}
              avatarStyle={styles.avatar}
            />
            <View style={styles.userMetadata}>
              <Text
                style={[
                  styles.username,
                  { color: isDark ? '#FFFFFF' : '#000000' },
                ]}
              >
                {post.user.username}
              </Text>
              <View style={styles.postMetadata}>
                <Text
                  style={[
                    styles.metadataText,
                    { color: isDark ? '#A1A1AA' : '#71717A' },
                  ]}
                >
                  {format(new Date(post.createdAt), 'MMM d, yyyy')}
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          <View style={styles.actions}>
            <TouchableOpacity
              onPress={async () => {
                if (isLiking || !post?._id || !user?.id) return;
                try {
                  setIsLiking(true);
                  const updatedPost = await postService.likePost(post._id);
                  setPost((prev) => ({
                    ...prev!,
                    liked: updatedPost.liked,
                    likesCount: updatedPost.likesCount,
                    likes: updatedPost.likes,
                  }));
                } catch (error) {
                  console.error('Error liking post:', error);
                } finally {
                  setIsLiking(false);
                }
              }}
              style={styles.actionButton}
              disabled={isLiking}
            >
              <MaterialCommunityIcons
                name={post.liked ? 'heart' : 'heart-outline'}
                size={24}
                color={post.liked ? '#EF4444' : isDark ? '#FFFFFF' : '#000000'}
              />
              {post.likesCount > 0 && (
                <Text
                  style={[
                    styles.actionCount,
                    { color: isDark ? '#FFFFFF' : '#000000' },
                  ]}
                >
                  {post.likesCount}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setCommentsVisible(true);
                Animated.spring(commentsHeight, {
                  toValue: 1,
                  useNativeDriver: true,
                }).start();
              }}
              style={styles.actionButton}
            >
              <MaterialCommunityIcons
                name="comment-outline"
                size={24}
                color={isDark ? '#FFFFFF' : '#000000'}
              />
              {post.commentsCount > 0 && (
                <Text
                  style={[
                    styles.actionCount,
                    { color: isDark ? '#FFFFFF' : '#000000' },
                  ]}
                >
                  {post.commentsCount}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={async () => {
                try {
                  const postUrl = `https://vestigeapp.com/post/${post._id}`;
                  await Share.share({
                    message: postUrl,
                    url: postUrl,
                  });
                } catch (error) {
                  console.error('Error sharing post:', error);
                }
              }}
              style={styles.actionButton}
            >
              <MaterialCommunityIcons
                name="share-variant"
                size={24}
                color={isDark ? '#FFFFFF' : '#000000'}
              />
            </TouchableOpacity>
          </View>
        </View>

        {post.content && 'title' in post.content && post.content.title && (
          <View style={styles.titleContainer}>
            <Text
              style={[styles.title, { color: isDark ? '#FFFFFF' : '#000000' }]}
            >
              {post.content.title}
            </Text>
          </View>
        )}
      </ScrollView>

      {commentsVisible && (
        <Animated.View
          style={[
            styles.commentsOverlay,
            {
              opacity: commentsHeight.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 1],
              }),
            },
          ]}
        >
          <Animated.View
            style={[
              styles.commentsContent,
              {
                transform: [
                  {
                    translateY: commentsHeight.interpolate({
                      inputRange: [0, 1],
                      outputRange: [SCREEN_HEIGHT * 0.3, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.commentsHeader}>
              <Text
                style={[
                  styles.commentsTitle,
                  { color: isDark ? '#FFFFFF' : '#000000' },
                ]}
              >
                Comments
              </Text>
              <TouchableOpacity
                style={styles.chevronButton}
                onPress={() => {
                  setCommentsVisible(false);
                  Animated.spring(commentsHeight, {
                    toValue: 0,
                    useNativeDriver: true,
                  }).start();
                }}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={20}
                  color={isDark ? '#FFFFFF' : '#000000'}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.likesContainer}>
              <View>
                {post.likes && post.likes.length > 0 ? (
                  <LikeAvatarGroup
                    likes={post.likes}
                    maxDisplay={8}
                    isDarkMode={isDark}
                  />
                ) : (
                  <Text
                    style={[
                      styles.noLikesText,
                      { color: isDark ? '#FFFFFF' : '#000000' },
                    ]}
                  >
                    Nobody has liked this yet
                  </Text>
                )}
              </View>
            </View>

            <PostComments
              post={post}
              onComment={(updatedPost) => {
                setPost((prev) => ({
                  ...prev!,
                  ...updatedPost,
                  user: prev!.user,
                }));
              }}
              currentUser={user}
              insideScrollView={true} // Fix for nested VirtualizedLists error
            />
          </Animated.View>
        </Animated.View>
      )}

      <ContextMenu
        visible={showContextMenu}
        onClose={() => setShowContextMenu(false)}
        items={menuItems}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  headerButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Platform.OS === 'android' ? 8 : 0,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
    fontFamily: 'Roobert-Regular',
  },
  videoContainer: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000000',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  metadataContainer: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgb(54, 54, 54)',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderColor: '#ae25e3',
    borderWidth: 1,
  },
  userMetadata: {
    marginLeft: 4,
    flex: 1,
  },
  username: {
    fontSize: 15,
    fontFamily: 'Roobert-Medium',
    marginBottom: 2,
  },
  postMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metadataText: {
    fontSize: 13,
    fontFamily: 'Roobert-Regular',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  actionCount: {
    marginLeft: 4,
    fontSize: 16,
    fontFamily: 'Roobert-Regular',
  },
  titleContainer: {
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontFamily: 'Roobert-Medium',
  },
  sixesContainer: {
    marginTop: 16,
    marginBottom: 24,
  },
  commentsOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: SCREEN_HEIGHT,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingTop: SCREEN_HEIGHT * 0.3,
    zIndex: 20,
  },
  commentsContent: {
    flex: 1,
    backgroundColor: '#000',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  commentsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: '#000',
  },
  commentsTitle: {
    fontFamily: 'Roobert-Medium',
    fontSize: 18,
    fontWeight: '500',
  },
  chevronButton: {
    padding: 8,
  },
  likesContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  noLikesText: {
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    paddingVertical: 8,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#262626',
  },
  // Styles copied from PostScreen
  emptyHeader: {
    height: 70,
    width: '100%',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgb(54, 54, 54)', // Adjusted color for dark mode consistency
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 30,
    height: '100%',
  },
  headerBackButton: {
    padding: 8,
    borderRadius: 20,
  },
  headerMenuButton: {
    padding: 8,
    borderRadius: 20,
  },
});

export default VideoPostScreen;

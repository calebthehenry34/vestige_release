import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Image, // Corrected Image import
  useWindowDimensions, // Corrected useWindowDimensions import
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics'; // Import Haptics
import { LinearGradient } from 'expo-linear-gradient'; // Added LinearGradient
import ProfileAvatar from '../components/Common/ProfileAvatar'; // Added ProfileAvatar
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { postService } from '../services/postService';
import userService from '../services/userService';
import settingsService from '../services/settingsService';
import type {
  Post as PostType,
  MicroblogPost,
  MicroblogPreviewPost,
  MediaItem,
} from '../types/post';
// Removed import for Post component
import { getMediaUrl } from '../utils/imageUtils';
import { MainStackParamList, DrawerParamList } from '../types/navigation';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, CompositeNavigationProp } from '@react-navigation/native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { router } from 'expo-router';

type DispatchesScreenNavigationProp = CompositeNavigationProp<
  NativeStackNavigationProp<MainStackParamList, 'Dispatches'>,
  DrawerNavigationProp<DrawerParamList>
>;

type DispatchesScreenRouteProp = RouteProp<MainStackParamList, 'Dispatches'>;

type DispatchesScreenProps = {
  navigation: DispatchesScreenNavigationProp;
  route: DispatchesScreenRouteProp;
};

const PAGE_SIZE = 20;
const MAX_PAGES = 10; // Limit to 200 posts total for performance

const DispatchesScreen = ({ navigation }: DispatchesScreenProps) => {
  const { themeMode } = useTheme();
  const { user } = useAuth();
  const { width: SCREEN_WIDTH } = useWindowDimensions();
  const isDark = themeMode === 'dark'; // isDark is defined here
  const insets = useSafeAreaInsets();
  const [posts, setPosts] = useState<PostType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const loadingMore = useRef(false);
  const [actionStates, setActionStates] = useState<
    Record<string, { isLiking?: boolean; isBookmarking?: boolean }>
  >({});

  // State for social filtering
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);
  const [blockedFetched, setBlockedFetched] = useState(false);

  // Fetch blocked users
  useEffect(() => {
    const fetchSocialData = async () => {
      if (!user) return;

      try {
        // Get blocked users
        const blockedData = await settingsService.getBlockedUsers();
        setBlockedUsers(
          blockedData
            .map((u: any) => u._id)
            .filter(
              (id: unknown): id is string => typeof id === 'string' && id !== ''
            )
        );
        setBlockedFetched(true);
      } catch (err) {
        console.error('Error fetching social data:', err);
      }
    };

    fetchSocialData();
  }, [user]);

  const fetchDispatches = useCallback(
    async (page: number = 1, refresh: boolean = false) => {
      if (loadingMore.current && !refresh) return; // Allow refresh even if loading more
      loadingMore.current = true;

      try {
        if (!user) {
          throw new Error('Please log in to view dispatches');
        }

        const response = await postService.getExplorePosts(page, false);

        if (!response || !response.posts || !Array.isArray(response.posts)) {
          throw new Error('Invalid response format from server');
        }

        let filteredPosts = response.posts.filter((post) => {
          if (
            post.user?.username?.toLowerCase().includes('test') ||
            post.user?.username?.toLowerCase().includes('demo')
          ) {
            return false;
          }
          if (
            blockedFetched &&
            post.user?._id &&
            blockedUsers.includes(post.user._id)
          ) {
            return false;
          }
          return true;
        });

        filteredPosts = filteredPosts.filter(
          (post) =>
            post.content?.type === 'microblog' ||
            post.content?.type === 'microblog_preview' ||
            post.mediaType === 'microblog' || // Legacy check
            post.mediaType === 'microblog_preview' // Legacy check
        );

        const newPosts = filteredPosts.map((post) => ({
          ...post,
          _id: post._id || `temp_${Math.random().toString(36).substring(7)}`, // Ensure _id exists
          updatedAt: post.updatedAt || post.createdAt,
          likes: post.likes || [],
          comments: post.comments || [],
          likesCount: post.likesCount || 0,
          commentsCount: post.commentsCount || 0,
          liked: post.liked || false,
          bookmarked: post.bookmarked || false,
          user: {
            _id: post.user?._id || '',
            username: post.user?.username || 'Unknown User',
            profilePicture: post.user?.profilePicture,
          },
        }));

        setPosts((prev) => (refresh ? newPosts : [...prev, ...newPosts]));
        setHasMore(page < response.totalPages && page < MAX_PAGES);
        setError(null);
      } catch (err) {
        console.error('Error fetching dispatches:', err);
        setError(
          err instanceof Error ? err.message : 'Failed to fetch dispatches'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
        loadingMore.current = false;
      }
    },
    [user, blockedFetched, blockedUsers]
  );

  // --- Like Handler ---
  const handleLike = useCallback(
    async (postId: string) => {
      if (!user?.id || !postId) return;

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setActionStates((prev) => ({
        ...prev,
        [postId]: { ...prev[postId], isLiking: true },
      }));

      const originalPosts = [...posts];
      const postIndex = posts.findIndex((p) => p._id === postId);
      if (postIndex === -1) {
        setActionStates((prev) => ({
          ...prev,
          [postId]: { ...prev[postId], isLiking: false },
        }));
        return;
      }

      setPosts((prevPosts) =>
        prevPosts.map((p) =>
          p._id === postId
            ? {
                ...p,
                liked: !p.liked,
                likesCount: p.liked
                  ? (p.likesCount ?? 1) - 1
                  : (p.likesCount ?? 0) + 1,
              }
            : p
        )
      );

      try {
        const updatedPost = await postService.likePost(postId);
        setPosts((prevPosts) => {
          const newPosts = [...prevPosts];
          const idx = newPosts.findIndex((p) => p._id === postId);
          if (idx !== -1) {
            const existingPost = newPosts[idx];
            if (existingPost) {
              newPosts[idx] = {
                ...existingPost,
                _id: existingPost._id,
                liked: updatedPost.liked,
                likesCount: updatedPost.likesCount,
                bookmarked: existingPost.bookmarked ?? false,
                commentsCount: existingPost.commentsCount ?? 0,
              };
            }
          }
          return newPosts;
        });
      } catch (err) {
        console.error('Error liking post in DispatchesScreen:', err);
        Alert.alert('Error', 'Failed to update like status.');
        setPosts(originalPosts);
      } finally {
        setActionStates((prev) => ({
          ...prev,
          [postId]: { ...prev[postId], isLiking: false },
        }));
      }
    },
    [posts, user?.id]
  );

  // --- Bookmark Handler ---
  const handleBookmark = useCallback(
    async (postId: string) => {
      if (!user?.id || !postId) return;

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setActionStates((prev) => ({
        ...prev,
        [postId]: { ...prev[postId], isBookmarking: true },
      }));

      const originalPosts = [...posts];
      const postIndex = posts.findIndex((p) => p._id === postId);
      if (postIndex === -1) {
        setActionStates((prev) => ({
          ...prev,
          [postId]: { ...prev[postId], isBookmarking: false },
        }));
        return;
      }

      setPosts((prevPosts) =>
        prevPosts.map((p) =>
          p._id === postId ? { ...p, bookmarked: !p.bookmarked } : p
        )
      );

      try {
        const response = await postService.bookmarkPost(postId);
        setPosts((prevPosts) => {
          const newPosts = [...prevPosts];
          const idx = newPosts.findIndex((p) => p._id === postId);
          if (idx !== -1) {
            const existingPost = newPosts[idx];
            if (existingPost) {
              newPosts[idx] = {
                ...existingPost,
                _id: existingPost._id,
                bookmarked: response.saved || false,
                liked: existingPost.liked ?? false,
                likesCount: existingPost.likesCount ?? 0,
                commentsCount: existingPost.commentsCount ?? 0,
              };
            }
          }
          return newPosts;
        });
      } catch (err) {
        console.error('Error bookmarking post in DispatchesScreen:', err);
        Alert.alert('Error', 'Failed to update bookmark status.');
        setPosts(originalPosts);
      } finally {
        setActionStates((prev) => ({
          ...prev,
          [postId]: { ...prev[postId], isBookmarking: false },
        }));
      }
    },
    [posts, user?.id]
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setCurrentPage(1);
    fetchDispatches(1, true);
  }, [fetchDispatches]);

  const handleLoadMore = useCallback(() => {
    if (!hasMore || loading || loadingMore.current || currentPage >= MAX_PAGES)
      return;
    const nextPage = currentPage + 1;
    setCurrentPage(nextPage);
    fetchDispatches(nextPage, false);
  }, [currentPage, hasMore, loading, fetchDispatches]);

  useEffect(() => {
    setLoading(true);
    fetchDispatches(1, true);
  }, [fetchDispatches]);

  const handlePostPress = (post: PostType) => {
    if (!post._id) return; // Guard against missing ID
    postService.trackPostView(post._id);

    if (post.content?.type === 'microblog') {
      router.push({
        pathname: '/microblog-detail',
        params: { postId: post._id },
      });
    } else {
      // Fallback or navigate to generic post screen if needed
      router.push({ pathname: '/post', params: { postId: post._id } });
    }
  };

  const renderHashtags = (post: PostType) => {
    const hashtags = post.hashtags || [];
    if (hashtags.length === 0) return null;

    return (
      <View style={styles.hashtagContainer}>
        {hashtags.map((tag: string, index: number) => (
          <TouchableOpacity
            key={`${post._id}-tag-${index}`} // More specific key
            style={[
              styles.hashtagChip,
              { backgroundColor: isDark ? '#333333' : '#E6E6E6' },
            ]}
            onPress={() => {
              const cleanTag = tag.startsWith('#') ? tag.substring(1) : tag;
              router.push({
                pathname: '/hashtag-results',
                params: { tag: cleanTag },
              });
              // navigation.navigate('HashtagResults', { tag: cleanTag });
            }}
          >
            <Text
              style={[
                styles.hashtagText,
                { color: isDark ? '#FFFFFF' : '#000000' },
              ]}
            >
              #{tag}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const isMicroblogContent = (
    post: PostType
  ): post is PostType & { content: MicroblogPost | MicroblogPreviewPost } => {
    return (
      post.content?.type === 'microblog' ||
      post.content?.type === 'microblog_preview'
    );
  };

  const renderItem = ({ item }: { item: PostType }) => {
    const postActionStates = actionStates[item._id] || {};

    let mediaUrl: string | undefined;
    let aspectRatio = 1;
    let coverImage: MediaItem | undefined;

    if (isMicroblogContent(item)) {
      coverImage =
        item.content.type === 'microblog'
          ? item.content.coverImage
          : item.content.previewImage;
      if (coverImage) {
        const potentialUrl =
          coverImage.variants?.original?.urls?.jpeg ||
          coverImage.variants?.original?.urls?.webp ||
          coverImage.variants?.medium?.urls?.jpeg ||
          coverImage.url;
        if (typeof potentialUrl === 'string' && potentialUrl) {
          mediaUrl = getMediaUrl(potentialUrl);
        } else {
          mediaUrl = undefined;
        }
        if (coverImage.aspectRatio) {
          const parts = coverImage.aspectRatio.split(':');
          if (parts.length === 2) {
            const w = parseFloat(parts[0]);
            const h = parseFloat(parts[1]);
            if (!isNaN(w) && !isNaN(h) && h > 0) {
              aspectRatio = w / h;
            }
          }
        }
      }
    }

    const listPadding = styles.listContentContainer.paddingHorizontal ?? 0;
    const containerWidth = SCREEN_WIDTH - listPadding * 2;
    const mediaHeight = containerWidth / aspectRatio;

    return (
      <View
        style={[
          styles.itemContainer,
          { backgroundColor: isDark ? '#1a1a1a' : '#ffffff' },
        ]}
      >
        <TouchableOpacity
          onPress={() => handlePostPress(item)}
          activeOpacity={0.9}
        >
          <View
            style={[
              styles.mediaContainer,
              {
                height: mediaHeight,
                backgroundColor: isDark ? '#000000' : '#e0e0e0',
              },
            ]}
          >
            <View style={styles.overlaidHeader}>
              <LinearGradient
                colors={['rgba(0,0,0,0.4)', 'transparent']}
                style={styles.headerGradient}
              >
                <View style={styles.headerContent}>
                  <TouchableOpacity
                    onPress={() => {
                      if (item.user?._id && item.user?.username) {
                        router.push({
                          pathname: '/profile',
                          params: {
                            userId: item.user._id,
                            username: item.user.username,
                          },
                        });
                        // navigation.navigate('Profile', {
                        //   userId: item.user._id,
                        //   username: item.user.username,
                        // });
                      }
                    }}
                    style={styles.userInfo}
                  >
                    <ProfileAvatar
                      username={item.user?.username ?? 'Unknown User'}
                      profilePicture={item.user?.profilePicture || null}
                      size={32}
                      updatedAt={item.updatedAt || item.createdAt}
                      containerStyle={[
                        styles.avatar,
                        { borderColor: isDark ? '#444' : '#ddd' },
                      ]}
                    />
                    <Text style={styles.username}>
                      {item.user?.username || 'Unknown User'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            </View>

            {mediaUrl ? (
              <Image
                source={{ uri: mediaUrl }}
                style={styles.media}
                resizeMode="cover"
              />
            ) : (
              <View
                style={[
                  styles.mediaPlaceholder,
                  { backgroundColor: isDark ? '#27272a' : '#f3f4f6' },
                ]}
              >
                <MaterialCommunityIcons
                  name="image-off"
                  size={48}
                  color={isDark ? '#555' : '#ccc'}
                />
              </View>
            )}

            {isMicroblogContent(item) && (
              <View style={styles.microblogOverlay}>
                <LinearGradient
                  colors={[
                    'transparent',
                    'rgba(0, 0, 0, 0.4)',
                    'rgba(0, 0, 0, 0.85)',
                  ]}
                  style={styles.microblogGradient}
                >
                  {item.content.title && (
                    <Text style={styles.microblogTitle} numberOfLines={3}>
                      {item.content.title}
                    </Text>
                  )}
                  <View style={styles.microblogMetadata}>
                    {item.content.location && (
                      <>
                        <Text style={styles.microblogLocation}>
                          {item.content.location}
                        </Text>
                        <Text style={styles.microblogDot}>•</Text>
                      </>
                    )}
                    <Text style={styles.microblogDate}>
                      {new Date(item.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                </LinearGradient>
              </View>
            )}
          </View>
        </TouchableOpacity>

        <View
          style={[
            styles.postActions,
            {
              borderTopColor: isDark
                ? 'rgba(255, 255, 255, 0.1)'
                : 'rgba(0, 0, 0, 0.1)',
            },
          ]}
        >
          <TouchableOpacity
            onPress={() => handleLike(item._id)}
            style={styles.actionButton}
            disabled={postActionStates.isLiking}
          >
            <MaterialCommunityIcons
              name={item.liked ? 'heart' : 'heart-outline'}
              size={24}
              color={item.liked ? '#EF4444' : isDark ? '#FFFFFF' : '#000000'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            // onPress={() => { /* TODO: Implement comment action */ }}
          >
            <MaterialCommunityIcons
              name="comment-outline"
              size={24}
              color={isDark ? '#FFFFFF' : '#000000'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleBookmark(item._id)}
            style={styles.actionButton}
            disabled={postActionStates.isBookmarking}
          >
            <MaterialCommunityIcons
              name={item.bookmarked ? 'bookmark' : 'bookmark-outline'}
              size={24}
              color={isDark ? '#FFFFFF' : '#000000'}
            />
          </TouchableOpacity>
        </View>

        {renderHashtags(item)}
      </View>
    );
  };

  const renderEmptyComponent = () => {
    return (
      <View style={styles.emptyContainer}>
        <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }}>
          No dispatches to display
        </Text>
      </View>
    );
  };

  if (loading && !refreshing) {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: isDark ? '#000000' : '#FFFFFF',
            justifyContent: 'center',
            alignItems: 'center',
          },
        ]}
      >
        <ActivityIndicator size="large" color="#0F62FE" />
      </View>
    );
  }

  if (error) {
    const isAccountDeleted =
      error.includes('deleted') || error.includes('no longer exists');
    const isNetworkError = error.includes('Network');
    const isUnauthenticated = error.includes('log in');

    return (
      <View
        style={[
          styles.container,
          styles.errorContainer,
          { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
        ]}
      >
        <Icon
          name="alert-circle-outline"
          type="material-community"
          color="#ff4444"
          size={48}
        />
        <Text style={styles.errorText}>
          {isAccountDeleted
            ? 'Your account has been deleted. Please sign up for a new account to continue.'
            : isNetworkError
              ? 'Network Error: Please check your connection'
              : isUnauthenticated
                ? 'Please log in to view dispatches'
                : error}
        </Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            if (isAccountDeleted || isUnauthenticated) {
              navigation.getParent()?.navigate('Login');
            } else {
              handleRefresh();
            }
          }}
        >
          <Text style={styles.retryText}>
            {isAccountDeleted
              ? 'Sign Up'
              : isUnauthenticated
                ? 'Log In'
                : 'Retry'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#000000' : '#FFFFFF',
          paddingTop: insets.top,
        },
      ]}
    >
      <View
        style={[
          styles.header,
          { borderBottomColor: isDark ? '#33333333' : '#EEEEEE' },
        ]}
      >
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={{ paddingRight: 16 }}
          >
            <Icon
              name="arrow-left"
              type="material-community"
              color={isDark ? '#FFFFFF' : '#000000'}
              size={24}
            />
          </TouchableOpacity>
          <Text
            style={[
              styles.headerTitle,
              { color: isDark ? '#FFFFFF' : '#000000' },
            ]}
          >
            Dispatches
          </Text>
        </View>
      </View>

      <FlatList
        data={posts}
        renderItem={renderItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContentContainer} // Use style for padding
        ListEmptyComponent={renderEmptyComponent}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      />
    </View>
  );
};

// Define styles outside the component
const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 0, // Remove horizontal padding from main container
  },
  listContentContainer: {
    paddingHorizontal: 16, // Add padding to the FlatList content
    paddingVertical: 16, // Add vertical padding if needed
  },
  itemContainer: {
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    // Dynamic background applied inline
    elevation: 1, // Android shadow
    shadowColor: '#000', // iOS shadow
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  mediaContainer: {
    width: '100%',
    position: 'relative',
    // Dynamic background applied inline
    alignSelf: 'center',
  },
  media: {
    width: '100%',
    height: '100%',
  },
  mediaPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    // Dynamic background applied inline
  },
  overlaidHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  headerGradient: {
    padding: 16,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
    borderWidth: 1,
    // Dynamic border color applied inline
  },
  username: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    fontFamily: 'Roobert-Medium',
  },
  microblogOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 5,
  },
  microblogGradient: {
    padding: 16,
    paddingTop: 60,
    justifyContent: 'flex-end',
  },
  microblogTitle: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  microblogMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  microblogLocation: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Regular',
    fontSize: 13,
    opacity: 0.9,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  microblogDot: {
    color: '#FFFFFF',
    fontSize: 13,
    opacity: 0.7,
  },
  microblogDate: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Regular',
    fontSize: 13,
    opacity: 0.9,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    // Dynamic border color applied inline
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    fontFamily: 'Roobert-Medium',
    // Dynamic color applied inline
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  iconButton: {
    padding: 4,
  },
  postActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    // Dynamic border color applied inline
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
    // Dynamic color applied inline
  },
  hashtagContainer: {
    // Renamed from view style
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    paddingHorizontal: 16, // Added padding here for hashtags
    paddingBottom: 8, // Add some bottom padding
  },
  hashtagChip: {
    // Dynamic background applied inline
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  hashtagText: {
    // Dynamic color applied inline
    fontFamily: 'Roobert-Medium',
    fontSize: 12,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    gap: 16,
  },
  errorText: {
    color: '#ff4444',
    textAlign: 'center',
    fontFamily: 'Roobert-Regular',
    marginTop: 8,
  },
  retryButton: {
    backgroundColor: '#0F62FE',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  retryText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    minHeight: 200,
  },
});

export default DispatchesScreen;

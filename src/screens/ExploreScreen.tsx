import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  FlatList,
  Dimensions,
  RefreshControl,
} from 'react-native';
import ExploreSkeletonLoader from '../components/Explore/ExploreSkeletonLoader';
import { Text, Icon } from '@rneui/themed';
import TextPostPreview from '../components/Post/TextPostPreview';

import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { postService } from '../services/postService';
import userService from '../services/userService';
import settingsService from '../services/settingsService';
import { clearCategoryCache } from '../utils/ImageCacheService'; // Static import
import type {
  Post as PostType,
  MediaPost,
  MicroblogPost,
  VideoPost,
} from '../types/post';

import { useRouter } from 'expo-router'; // Import useRouter
import {
  getMediaUrl,
  prefetchExploreImages,
  queueImageForDownload,
  ImagePriority,
} from '../utils/imageUtils';

// Update the PostType to include hashtags
declare module '../types/post' {
  interface Post {
    hashtags?: string[];
  }
}

const { width } = Dimensions.get('window');
const COLUMN_COUNT = 3;
const GRID_SPACING = 8;
const ITEM_SIZE = (width - (COLUMN_COUNT + 1) * GRID_SPACING) / COLUMN_COUNT;
const PAGE_SIZE = 30;
const MAX_PAGES = 10; // Limit to 300 posts total for performance

// Re-add navigation to props destructuring, remove useNavigation hook
const ExploreScreen = () => {
  const router = useRouter(); // Keep router instance for post navigation
  const { isDarkMode } = useTheme(); // Use isDarkMode
  const { user } = useAuth();
  const isDark = isDarkMode; // Assign isDarkMode to isDark
  const insets = useSafeAreaInsets();
  const [posts, setPosts] = useState<PostType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selectedTab, setSelectedTab] = useState<'images' | 'text'>('images');
  const [hashtag, setHashtag] = useState<string | null>(null);
  const loadingMore = useRef(false);
  const [imageLoadErrors, setImageLoadErrors] = useState<
    Record<string, boolean>
  >({});

  // State for social filtering
  const [following, setFollowing] = useState<string[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);
  const [privateAccounts, setPrivateAccounts] = useState<Set<string>>(
    new Set()
  );
  const [followingFetched, setFollowingFetched] = useState(false);
  const [blockedFetched, setBlockedFetched] = useState(false);

  type TabData = {
    id: 'images';
    label: string;
  };

  const tabs: TabData[] = [{ id: 'images', label: '' }];

  const styles = StyleSheet.create({
    tabContainer: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: '#33333333',
      marginBottom: 8,
    },
    tab: {
      flex: 1,
      paddingVertical: 12,
      alignItems: 'center',
    },
    tabText: {
      fontSize: 14,
      fontFamily: 'Roobert-Medium',
    },
    activeTab: {
      borderBottomWidth: 2,
      borderBottomColor: '#0F62FE',
    },
    activeTabText: {
      color: '#0F62FE',
    },
    container: {
      flex: 1,
      backgroundColor: isDark ? '#000000' : '#FFFFFF',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: '#33333333',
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
    },
    headerIcons: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    iconButton: {
      padding: 4,
    },
    gridContainer: {
      padding: GRID_SPACING,
      gap: 2,
    },
    gridItem: {
      width: ITEM_SIZE,
      height: ITEM_SIZE,
      margin: GRID_SPACING / 2,
      borderRadius: 8,
      overflow: 'hidden',
      backgroundColor: isDark ? '#1E1E1E' : '#000000',
    },
    image: {
      width: '100%',
      height: '100%',
    },
    hashtagChip: {
      backgroundColor: isDark ? '#333333' : '#e6e6e6',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 16,
      marginRight: 8,
      marginBottom: 8,
    },
    hashtagText: {
      color: isDark ? '#FFFFFF' : '#000000',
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
    placeholderContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 16,
      minHeight: 200,
    },
  });

  // Fetch following users and blocked users
  useEffect(() => {
    const fetchSocialData = async () => {
      if (!user) return;

      try {
        // Get following
        const followingData = await userService.getFollowing(user.username);
        setFollowing(
          followingData
            .map((user: any) => user._id)
            .filter(
              (id: unknown): id is string => typeof id === 'string' && id !== ''
            )
        );
        setFollowingFetched(true);

        // Get blocked users
        const blockedData = await settingsService.getBlockedUsers();
        setBlockedUsers(
          blockedData
            .map((user: any) => user._id)
            .filter(
              (id: unknown): id is string => typeof id === 'string' && id !== ''
            )
        );
        setBlockedFetched(true);
      } catch (error) {
        console.error('Error fetching social data:', error);
      }
    };

    fetchSocialData();
  }, [user]);

  const fetchExplorePosts = useCallback(
    async (
      page: number = 1,
      refresh: boolean = false,
      contentType: 'images' | 'text' = 'images'
    ) => {
      if (loadingMore.current) return;
      loadingMore.current = true;

      try {
        if (!user) {
          throw new Error('Please log in to view posts');
        }

        // Use regular explore endpoint for better results with all post types
        // Pass forceRefresh=true when refresh=true to bypass server cache
        const response = await postService.getExplorePosts(
          page,
          false,
          refresh
        );

        if (!response || !response.posts || !Array.isArray(response.posts)) {
          throw new Error('Invalid response format from server');
        }

        // Basic filtering for blocked users and test accounts
        let filteredPosts = response.posts.filter((post: PostType) => {
          // Explicitly type 'post'
          // Filter out test/demo users
          if (
            post.user?.username?.toLowerCase().includes('test') ||
            post.user?.username?.toLowerCase().includes('demo')
          ) {
            return false;
          }

          // Filter out posts from blocked users
          if (
            blockedFetched &&
            post.user?._id &&
            blockedUsers.includes(post.user._id)
          ) {
            return false;
          }

          // Filter out 'six' posts explicitly
          if (post.content?.type === 'six') {
            return false;
          }

          return true;
        });

        // Apply content type filtering with more lenient rules
        switch (contentType) {
          case 'images':
            filteredPosts = filteredPosts.filter((post) => {
              // Check legacy mediaItems
              if (post.mediaItems && post.mediaItems.length > 0) return true;

              // Check media type posts
              if (post.content?.type === 'media') return true;

              // Check for microblog posts
              if (post.content?.type === 'microblog') return true;

              // Check for video posts
              if (post.content?.type === 'video') return true;

              return false;
            });
            break;
          case 'text':
            filteredPosts = filteredPosts.filter(
              (post) => post.content?.type === 'text'
            );
            break;
        }

        // Map posts to ensure consistent structure
        const newPosts = filteredPosts.map((post) => ({
          ...post,
          updatedAt: post.updatedAt || post.createdAt,
          likes: post.likes || [],
          comments: post.comments || [],
          likesCount: post.likesCount || 0,
          commentsCount: post.commentsCount || 0,
          liked: post.liked || false,
          user: {
            _id: post.user?._id || '',
            username: post.user?.username || 'Unknown User',
            profilePicture: post.user?.profilePicture,
          },
        }));

        // Enhanced image prefetching with progressive loading
        if (contentType === 'images' && newPosts.length > 0) {
          // Immediately prefetch first few images
          const firstBatch = newPosts
            .slice(0, 3)
            .map((post) => getPostMediaUrl(post))
            .filter((url): url is string => url !== null);

          if (firstBatch.length > 0) {
            await prefetchExploreImages(firstBatch);
          }

          // Queue remaining images for background loading
          const remainingUrls = newPosts
            .slice(3)
            .map((post) => getPostMediaUrl(post))
            .filter((url): url is string => url !== null);

          remainingUrls.forEach((url, index) => {
            setTimeout(() => {
              queueImageForDownload(url, ImagePriority.MEDIUM);
            }, index * 500); // Stagger loading to prevent network congestion
          });
        }

        setPosts((prev) => (refresh ? newPosts : [...prev, ...newPosts]));
        setHasMore(page < response.totalPages && page < MAX_PAGES);
        setError(null);
      } catch (error) {
        // Check if this is a cancellation error
        if (axios.isCancel(error)) {
          console.log(
            'Explore request was canceled - this is normal during navigation or rapid refreshes'
          );
          // Don't set error state for canceled requests
        } else {
          console.error('Error fetching explore posts:', error);
          setError(
            error instanceof Error ? error.message : 'Failed to fetch posts'
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
        loadingMore.current = false;
      }
    },
    [user, hashtag]
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setCurrentPage(1);
    setImageLoadErrors({});

    // Clear the explore image cache using the static import
    clearCategoryCache('explore').catch(console.error);

    fetchExplorePosts(1, true, selectedTab);
  }, [fetchExplorePosts, selectedTab]);

  const handleLoadMore = useCallback(() => {
    if (!hasMore || loading || loadingMore.current || currentPage >= MAX_PAGES)
      return;
    const nextPage = currentPage + 1;
    setCurrentPage(nextPage);
    fetchExplorePosts(nextPage, false, selectedTab);
  }, [currentPage, hasMore, loading, fetchExplorePosts, selectedTab]);

  useEffect(() => {
    setCurrentPage(1);
    setPosts([]);
    setLoading(true);
    setImageLoadErrors({});
    fetchExplorePosts(1, true, selectedTab);
  }, [fetchExplorePosts, selectedTab, hashtag]);

  const handlePostPress = (post: PostType) => {
    // Track the post view for engagement metrics
    postService.trackPostView(post._id);

    // Navigate using router.push with query parameters
    if (post.content?.type === 'microblog') {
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
  };

  // Function to handle hashtag press
  const handleHashtagPress = (tag: string) => {
    // Remove # if present
    const cleanTag = tag.startsWith('#') ? tag.substring(1) : tag;

    // Navigate using router.push (assuming a search or hashtag results page)
    // Example: Navigate to a generic search page with the tag as a query param
    router.push(`/search?q=%23${cleanTag}`);
  };

  const getPostMediaUrl = (post: PostType): string | null => {
    // Debug output to help diagnose missing media
    console.log(`Looking for media in post ${post._id}`);

    // For legacy posts with mediaItems array
    if (post.mediaItems && post.mediaItems.length > 0) {
      console.log(`Found legacy mediaItems in post ${post._id}`);

      // Check all media items (not just the first one)
      for (const mediaItem of post.mediaItems) {
        if (mediaItem.variants) {
          // Try all variant types in priority order
          for (const variantType of [
            'original',
            'medium',
            'thumbnail',
          ] as const) {
            // Try all format types in priority order
            for (const formatType of ['jpeg', 'webp', 'video'] as const) {
              const url = mediaItem.variants[variantType]?.urls?.[formatType];
              if (url) {
                console.log(
                  `Found ${variantType}.${formatType} URL for post ${post._id}`
                );
                return getMediaUrl(url);
              }
            }
          }

          // If no URLs found in variants, check if the mediaItem has a direct URL
          if (mediaItem.url) {
            console.log(`Found direct URL in mediaItem for post ${post._id}`);
            return getMediaUrl(mediaItem.url);
          }
        } else if (mediaItem.url) {
          // If no variants, try direct URL
          console.log(`Found direct media URL for post ${post._id}`);
          return getMediaUrl(mediaItem.url);
        }
      }
    }

    // For media type posts
    if (post.content?.type === 'media') {
      console.log(`Found media content in post ${post._id}`);
      const mediaPost = post.content as MediaPost;

      // Check mediaItems array if available
      if (mediaPost.mediaItems && mediaPost.mediaItems.length > 0) {
        for (const mediaItem of mediaPost.mediaItems) {
          if (mediaItem.variants) {
            // Try all variant types in priority order
            for (const variantType of [
              'original',
              'medium',
              'thumbnail',
            ] as const) {
              // Try all format types in priority order
              for (const formatType of ['jpeg', 'webp', 'video'] as const) {
                const url = mediaItem.variants[variantType]?.urls?.[formatType];
                if (url) {
                  console.log(
                    `Found content.mediaItems[].${variantType}.${formatType} URL for post ${post._id}`
                  );
                  return getMediaUrl(url);
                }
              }
            }
          }

          // If no variants, try direct URL
          if (mediaItem.url) {
            console.log(
              `Found direct URL in content.mediaItems for post ${post._id}`
            );
            return getMediaUrl(mediaItem.url);
          }
        }
      }

      // Check single media item if available
      if (mediaPost.media) {
        if (mediaPost.media.variants) {
          // Try all variant types
          for (const variantType of [
            'original',
            'medium',
            'thumbnail',
          ] as const) {
            // Try all format types
            for (const formatType of ['jpeg', 'webp', 'video'] as const) {
              const url =
                mediaPost.media.variants[variantType]?.urls?.[formatType];
              if (url) {
                console.log(
                  `Found content.media.${variantType}.${formatType} URL for post ${post._id}`
                );
                return getMediaUrl(url);
              }
            }
          }
        }

        // If no variants, try direct URL
        if (mediaPost.media.url) {
          console.log(`Found direct URL in content.media for post ${post._id}`);
          return getMediaUrl(mediaPost.media.url);
        }
      }

      // For YouTube posts
      if (mediaPost.mediaType === 'youtube' && mediaPost.youtubeVideoId) {
        console.log(`Found YouTube thumbnail for post ${post._id}`);
        return `https://img.youtube.com/vi/${mediaPost.youtubeVideoId}/mqdefault.jpg`;
      }
    }

    // For video posts
    if (post.content?.type === 'video') {
      console.log(`Found video content in post ${post._id}`);
      const videoPost = post.content as VideoPost;
      if (videoPost.thumbnailUri) {
        console.log(`Found thumbnailUri in video post ${post._id}`);
        return videoPost.thumbnailUri;
      }
    }

    // For microblog posts
    if (
      post.content?.type === 'microblog' ||
      post.content?.type === 'microblog_preview'
    ) {
      console.log(`Found microblog content in post ${post._id}`);
      const microblogPost = post.content as MicroblogPost;
      if (microblogPost.coverImage) {
        console.log(`Found coverImage in microblog post ${post._id}`);
        // Try all possible urls in the coverImage
        if (microblogPost.coverImage.variants) {
          for (const variantType of [
            'original',
            'medium',
            'thumbnail',
          ] as const) {
            for (const formatType of ['jpeg', 'webp'] as const) {
              const url =
                microblogPost.coverImage.variants[variantType]?.urls?.[
                  formatType
                ];
              if (url) {
                return getMediaUrl(url);
              }
            }
          }
        }

        if (microblogPost.coverImage.url) {
          return getMediaUrl(microblogPost.coverImage.url);
        }
      }
    }

    // Last resort: check for any URL property that might exist on the post
    if ((post as any).url) {
      console.log(`Using fallback URL for post ${post._id}`);
      return getMediaUrl((post as any).url);
    }

    console.log(`No media URL found for post ${post._id}`);
    return null;
  };

  // Render hashtag chips for the post
  const renderHashtags = (post: PostType) => {
    const hashtags = post.hashtags || [];
    if (hashtags.length === 0) return null;

    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
        {hashtags.map((tag: string, index: number) => (
          <TouchableOpacity
            key={index}
            style={styles.hashtagChip}
            onPress={() => handleHashtagPress(tag)}
          >
            <Text style={styles.hashtagText}>#{tag}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderItem = ({ item }: { item: PostType }) => {
    if (selectedTab === 'images') {
      const mediaUrl = getPostMediaUrl(item);

      if (!mediaUrl) return null;

      // Skip if we've already tried and failed to load this image
      if (imageLoadErrors[mediaUrl]) return null;

      return (
        <TouchableOpacity
          style={styles.gridItem}
          onPress={() => handlePostPress(item)}
        >
          <Image
            source={{ uri: mediaUrl }}
            style={styles.image}
            resizeMode="cover"
            onError={() => {
              console.error('Failed to load image:', mediaUrl);
              setImageLoadErrors((prev) => ({ ...prev, [mediaUrl]: true }));
            }}
          />
        </TouchableOpacity>
      );
    }

    if (selectedTab === 'text' && item.content?.type === 'text') {
      return (
        <View>
          <TextPostPreview post={item} />
          {renderHashtags(item)}
        </View>
      );
    }

    return null;
  };

  const renderEmptyComponent = () => {
    return (
      <View style={styles.emptyContainer}>
        <Text style={{ color: isDark ? '#FFFFFF' : '#000000' }}>
          No posts to display
        </Text>
      </View>
    );
  };

  if (loading) {
    // Return the skeleton loader directly to use its own container styling
    return <ExploreSkeletonLoader />;
  }

  if (error) {
    const isAccountDeleted =
      error.includes('deleted') || error.includes('no longer exists');
    const isNetworkError = error.includes('Network');
    const isUnauthenticated = error.includes('log in');

    return (
      <View style={[styles.container, styles.errorContainer]}>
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
                ? 'Please log in to view posts'
                : error}
        </Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            if (isAccountDeleted || isUnauthenticated) {
              // Navigate to login/auth route using router
              router.push('/'); // Assuming '/' is the auth entry point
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
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              onPress={() => {
                if (hashtag) {
                  // If viewing a hashtag, clear it and return to main trending
                  setHashtag(null);
                } else {
                  router.back(); // Use router.back()
                }
              }}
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
              {hashtag ? `#${hashtag}` : 'Explore'}
            </Text>
          </View>
          <View style={styles.headerIcons}>
            {/* Use router.push to navigate to the file-based routes within (app)/(main) */}
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => router.push('/user-search')}
            >
              <Icon
                name="account-search"
                type="material-community"
                color={isDarkMode ? '#FFFFFF' : '#000000'}
                size={24}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => router.push('/dispatches')}
            >
              <Icon
                name="book-open-variant"
                type="material-community"
                color={isDarkMode ? '#FFFFFF' : '#000000'}
                size={24}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => router.push('/hashtag-search')}
            >
              <Icon
                name="pound"
                type="material-community"
                color={isDarkMode ? '#FFFFFF' : '#000000'}
                size={24}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <FlatList
        key={selectedTab}
        data={posts.filter((post) => {
          if (selectedTab === 'images') {
            const mediaUrl = getPostMediaUrl(post);
            return mediaUrl && !imageLoadErrors[mediaUrl];
          }

          if (selectedTab === 'text') {
            return post.content?.type === 'text';
          }

          return false; // Fallback
        })}
        renderItem={renderItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={
          selectedTab === 'images' ? styles.gridContainer : { padding: 16 }
        }
        numColumns={selectedTab === 'images' ? COLUMN_COUNT : 1}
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

export default ExploreScreen;

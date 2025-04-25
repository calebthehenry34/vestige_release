import React, {
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
} from 'react';
import {
  View,
  Animated,
  StyleSheet,
  Image,
  TouchableOpacity,
  Text,
  RefreshControl,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Easing,
  Platform,
  ActivityIndicator,
  LayoutAnimation,
  UIManager,
} from 'react-native';
import { useRouter } from 'expo-router'; // Import useRouter

// Enable LayoutAnimation on Android
if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}
import { LinearGradient } from 'expo-linear-gradient';
import {
  DrawerActions,
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native'; // Keep useNavigation for DrawerActions
import { Feather } from '@expo/vector-icons';
import { CompositeScreenProps } from '@react-navigation/native';
import { TabScreenProps } from '../types/navigation';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../types/navigation';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNotifications } from '../context/NotificationContext';
import UploadProgress from '../components/Common/UploadProgress';
import { usePostCreator } from '../context/PostCreatorContext';
import { useUpload } from '../context/UploadContext';
import { useScroll } from '../context/ScrollContext';
import { Post } from '../components/Post/Post';
import StoryList from '../features/stories/components/StoryList/StoryList';
import { useStories } from '../hooks/useStories';
import HomeSkeletonLoader from '../components/Home/HomeSkeletonLoader';
import postService from '../services/postService';
import type { Post as PostType } from '../types/post'; // Added MediaItem

import { SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { prefetchImages } from '../utils/ImageCacheService';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Define image priorities for batched loading
enum ImagePriority {
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
}

const HEADER_MAX_HEIGHT = 80; // Adjusted height to be tighter
const HEADER_MIN_HEIGHT = 80; // Adjusted min height to be tighter
const SPACER_HEIGHT = HEADER_MAX_HEIGHT;
const SNAP_THRESHOLD = 40;
const WELCOME_FADE_DISTANCE = 30;
const POST_SPACING = 8;
const REFRESH_INDICATOR_TIMEOUT = 5000; // 5 seconds

type Props = CompositeScreenProps<
  TabScreenProps<'Home'>,
  NativeStackScreenProps<MainStackParamList>
>;

// Define createStyles function with the updated header styling
const createStyles = (isDarkMode: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDarkMode ? '#000000' : '#ffffff',
      height: '100%',
    },
    topGradient: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 70,
      zIndex: 1,
    },
    header: {
      position: 'absolute',
      top: 0,
      left: 8,
      right: 8,
      paddingHorizontal: 15, // Reduced horizontal padding to make it tighter
      paddingTop: Platform.OS === 'ios' ? 8 : 12, // Reduced top padding
      zIndex: 2,
      borderTopLeftRadius: 0, // Set top-left border radius to 0 as requested
      borderTopRightRadius: 0, // Set top-right border radius to 0 as requested
      borderBottomLeftRadius: 24, // Keep bottom corners rounded
      borderBottomRightRadius: 24, // Keep bottom corners rounded
      backgroundColor: isDarkMode ? 'rgba(17, 17, 17, 0.91)' : '#ffffff',
      overflow: 'hidden',
      shadowColor: isDarkMode ? '#000' : '#888',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 5,
    },
    exploreButton: {
      marginTop: 20,
      paddingVertical: 10,
      paddingHorizontal: 20,
      backgroundColor: 'rgba(174, 82, 227, 0.2)',
      borderRadius: 20,
      borderWidth: 1,
      borderColor: '#ae52e3',
    },
    exploreButtonText: {
      color: '#ae52e3',
      fontSize: 14,
      fontFamily: 'Roobert-Medium',
    },
    topRow: {
      height: 55, // Reduced for tighter header
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    logoContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    logo: {
      width: 40,
      height: 20,
      resizeMode: 'contain',
    },
    headerLoader: {
      marginLeft: 8,
      width: 16,
      height: 16,
    },
    headerControls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 6, // Reduced gap for tighter header
    },
    uploadContainer: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    profileButton: {
      padding: 4,
    },
    badge: {
      position: 'absolute',
      top: 0,
      right: 0,
      backgroundColor: '#EF4444',
      borderRadius: 10,
      minWidth: 18,
      height: 18,
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1,
    },
    badgeText: {
      color: '#FFFFFF',
      fontSize: 10,
      paddingHorizontal: 4,
      fontFamily: 'Roobert-Bold',
    },
    chatButton: {
      padding: 4,
      position: 'relative',
    },
    chatBadge: {
      position: 'absolute',
      top: -4,
      right: -6,
      backgroundColor: '#EF4444',
      borderRadius: 10,
      minWidth: 18,
      height: 18,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 5,
    },
    chatBadgeText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontFamily: 'Roobert-Bold',
    },
    centered: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 32,
      paddingHorizontal: 16,
    },
    errorText: {
      color: '#EF4444',
      fontSize: 16,
      textAlign: 'center',
      marginBottom: 12,
      fontFamily: 'Roobert-Regular',
    },
    retryButton: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      marginTop: 8,
    },
    retryText: {
      fontSize: 16,
      color: '#ae52e3',
      fontFamily: 'Roobert-Medium',
    },
    noPostsText: {
      fontSize: 18,
      color: isDarkMode ? '#A1A1AA' : '#666666',
      fontFamily: 'Roobert-Medium',
      textAlign: 'center',
    },
    noPostsSubText: {
      fontSize: 14,
      color: isDarkMode ? '#A1A1AA' : '#666666',
      fontFamily: 'Roobert-Regular',
      textAlign: 'center',
      paddingHorizontal: 32,
      marginTop: 8,
      marginBottom: 8,
    },
    listContentContainer: {
      paddingHorizontal: 8,
      paddingTop: 0,
      paddingBottom: 0,
      flexGrow: 1,
    },
    footerLoader: {
      paddingVertical: 20,
      alignItems: 'center',
    },
    bottomPadding: {
      height: Platform.select({ ios: 60, android: 80 }),
    },
    bottomGradient: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 100,
      zIndex: 1,
    },
    // Styles for New Posts Indicator
    newPostsIndicatorContainer: {
      position: 'absolute',
      top: HEADER_MIN_HEIGHT + 10,
      left: 0,
      right: 0,
      alignItems: 'center',
    },
    newPostsIndicatorButton: {
      backgroundColor: '#ae52e3',
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 5,
    },
    newPostsIndicatorText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontFamily: 'Roobert-Medium',
    },
    // Style for the refresh loader container
    refreshLoaderContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 10,
    },
    refreshLoader: {
      width: 30,
      height: 30,
    },
  });

// Change to default export and remove React.FC type
const HomeScreen = ({ navigation, route }: Props) => {
  // Restore navigation prop
  const { user } = useAuth();
  const { theme, isDarkMode } = useTheme();
  const router = useRouter();
  const styles = React.useMemo(() => createStyles(isDarkMode), [isDarkMode]);
  const { unreadCount } = useNotifications();
  const { isPostCreatorVisible, setIsPostCreatorVisible } = usePostCreator();
  const { uploadState } = useUpload();
  const { setIsNavbarVisible } = useScroll();
  const { stories: userStories, isLoading: isStoriesLoading } = useStories();
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const navigateToChatList = useCallback(() => {
    router.push('/chat-list'); // Use router.push with the file path
  }, [router]);

  const PAGE_SIZE = 90;
  const MAX_PAGES = 20;
  const PRELOAD_THRESHOLD = 0.05; // Start preloading at 10% scroll (might be replaced by pixel threshold)
  const [posts, setPosts] = useState<PostType[]>([]);
  const [loading, setLoading] = useState(true); // For initial load
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false); // For pull-to-refresh native spinner state
  const [backgroundRefreshing, setBackgroundRefreshing] = useState(false); // Track custom loader visibility
  const [newPostsFromRefresh, setNewPostsFromRefresh] = useState<PostType[]>(
    []
  ); // Store posts from background refresh
  const [showNewPostsIndicator, setShowNewPostsIndicator] = useState(false); // Control indicator visibility
  const newPostsIndicatorAnim = useRef(new Animated.Value(0)).current; // For indicator animation
  const [isHeaderScrolled, setIsHeaderScrolled] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [backgroundLoading, setBackgroundLoading] = useState(false); // For background pagination loading
  const [lastStoryRefresh, setLastStoryRefresh] = useState<number>(Date.now());
  const STORY_REFRESH_COOLDOWN = 60000; // 1 minute cooldown between story refreshes
  // Track empty feed state to prevent excessive refreshing
  const [emptyFeedLastChecked, setEmptyFeedLastChecked] = useState<
    number | null
  >(null);
  const EMPTY_FEED_REFRESH_COOLDOWN = 30000; // 30 seconds
  const cachedPosts = useRef<PostType[]>([]);
  const preloadedPosts = useRef<PostType[]>([]);
  const nextPage = useRef(1);
  // This flag helps prevent excessive refreshes when the feed is empty
  const isEmptyFeed = useRef<boolean>(false);
  const postsHash = useRef<string>('');
  const scrollY = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef<Animated.FlatList<PostType>>(null);
  const lastOffsetY = useRef(0);
  const headerRefreshRotation = useRef(new Animated.Value(0)).current;
  const headerOpacity = useRef(new Animated.Value(1)).current;
  const headerTranslateY = useRef(new Animated.Value(0)).current;
  const headerAnimation = useRef(new Animated.Value(1)).current;
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null); // Ref for the loader timeout

  // Function to clear the refresh timeout
  const clearRefreshTimeout = useCallback(() => {
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
      refreshTimeoutRef.current = null;
    }
  }, []);

  const prefetchPostImages = useCallback(
    async (
      newPosts: PostType[],
      priority: ImagePriority = ImagePriority.MEDIUM
    ) => {
      try {
        // Collect all image URLs to prefetch with proper prioritization
        const imageUrls: string[] = [];
        const profilePics: string[] = [];

        // Extract profile picture URLs
        newPosts.forEach((post) => {
          if (post.user?.profilePicture) {
            profilePics.push(post.user.profilePicture);
          }
        });

        // Extract content image URLs with priority handling
        newPosts.forEach((post) => {
          // Media posts with multiple media items
          if (
            post.content?.type === 'media' &&
            Array.isArray(post.content.mediaItems)
          ) {
            post.content.mediaItems
              .filter((item) => item.type === 'image')
              .forEach((item, mediaIndex) => {
                let imageUrl = null;

                // Always prioritize original quality image variants
                if (item.variants?.original?.urls?.jpeg) {
                  imageUrl = item.variants.original.urls.jpeg;
                } else if (item.variants?.original?.urls?.webp) {
                  imageUrl = item.variants.original.urls.webp;
                } else if (item.variants?.medium?.urls?.jpeg) {
                  // Fall back to medium if original not available
                  imageUrl = item.variants.medium.urls.jpeg;
                } else if (item.url) {
                  imageUrl = item.url;
                }

                if (imageUrl) {
                  imageUrls.push(imageUrl);
                }
              });
          }

          // Microblog preview posts
          if (
            post.content?.type === 'microblog_preview' &&
            post.content.coverImage
          ) {
            if (post.content.coverImage.url) {
              imageUrls.push(post.content.coverImage.url);
            } else if (
              post.content.coverImage.variants?.thumbnail?.urls?.jpeg
            ) {
              imageUrls.push(
                post.content.coverImage.variants.thumbnail.urls.jpeg
              );
            }
          }

          // Text posts with cover image
          if (post.content?.type === 'text' && post.content.coverImage) {
            if (post.content.coverImage.url) {
              imageUrls.push(post.content.coverImage.url);
            } else if (
              post.content.coverImage.variants?.thumbnail?.urls?.jpeg
            ) {
              imageUrls.push(
                post.content.coverImage.variants.thumbnail.urls.jpeg
              );
            }
          }

          // Video posts with thumbnails
          if (post.content?.type === 'video' && post.content.thumbnailUri) {
            imageUrls.push(post.content.thumbnailUri);
          }
        });

        // First prefetch high priority profile images
        if (profilePics.length > 0) {
          await prefetchImages(profilePics);
        }

        // Then prefetch content images
        if (imageUrls.length > 0) {
          await prefetchImages(imageUrls);
        }

        console.log(
          `[HomeScreen] Prefetched ${profilePics.length} profile images and ${imageUrls.length} content images`
        );
      } catch (error) {
        console.error('Error in prefetchPostImages:', error);
      }
    },
    []
  );

  // Calculate a hash of post IDs to detect actual content changes
  const calculatePostsHash = (postsArray: PostType[]): string => {
    // Ensure postsArray is an array before mapping
    if (!Array.isArray(postsArray)) {
      console.warn(
        '[HomeScreen] calculatePostsHash received non-array:',
        postsArray
      );
      return '';
    }
    return postsArray
      .map((post) => post?._id)
      .filter(Boolean)
      .join(','); // Filter out undefined IDs
  };

  const fetchPosts = useCallback(
    async (
      isInitialLoad = false,
      isBackgroundPagination = false,
      isBackgroundRefresh = false // New flag for background refresh
    ) => {
      // Prevent simultaneous fetches
      if (
        (loading || refreshing || backgroundRefreshing || backgroundLoading) &&
        !isInitialLoad &&
        !isBackgroundPagination &&
        !isBackgroundRefresh
      ) {
        console.log('[HomeScreen] Fetch skipped: Another fetch in progress.');
        return;
      }

      // Don't allow refreshing an empty feed too frequently
      const now = Date.now();
      if (
        (isBackgroundRefresh || (!isBackgroundPagination && !isInitialLoad)) && // Check applies to manual refresh and background refresh
        posts.length === 0 &&
        emptyFeedLastChecked &&
        now - emptyFeedLastChecked < EMPTY_FEED_REFRESH_COOLDOWN
      ) {
        console.log('[HomeScreen] Preventing rapid empty feed refresh');
        if (!isBackgroundPagination && !isInitialLoad) setRefreshing(false); // Ensure pull-to-refresh spinner stops
        setBackgroundRefreshing(false); // Hide custom loader
        clearRefreshTimeout(); // Clear any pending timeout
        return;
      }

      const pageToFetch =
        isBackgroundRefresh || (!isBackgroundPagination && !isInitialLoad)
          ? 1
          : nextPage.current;

      // Set appropriate loading state
      if (isBackgroundRefresh) {
        setBackgroundRefreshing(true); // Show custom loader
        setRefreshing(true); // Keep native spinner active during background check too
        clearRefreshTimeout(); // Clear previous timeout if any
      } else if (isBackgroundPagination) {
        setBackgroundLoading(true);
      } else if (isInitialLoad) {
        setLoading(true);
      } else {
        // Manual pull-to-refresh (This case might not be hit if refresh is always background)
        setRefreshing(true);
      }

      let postsFoundInRefresh = false; // Flag to track if new posts were actually found

      try {
        console.log(
          `[HomeScreen] Fetching posts: page=${pageToFetch}, isInitial=${isInitialLoad}, isBgPagination=${isBackgroundPagination}, isBgRefresh=${isBackgroundRefresh}`
        );
        const response = await postService.getFeed({
          page: pageToFetch,
          limit: PAGE_SIZE,
        });

        const normalizedPosts = response.posts || [];
        console.log(`[HomeScreen] Fetched ${normalizedPosts.length} posts.`);

        // Handle empty feed detection
        if (normalizedPosts.length === 0 && pageToFetch === 1) {
          setEmptyFeedLastChecked(Date.now());
          isEmptyFeed.current = true;
          console.log('[HomeScreen] Feed is empty.');
          if (isBackgroundRefresh) {
            setShowNewPostsIndicator(false);
            setNewPostsFromRefresh([]);
          }
          if (isInitialLoad) {
            setPosts([]);
            cachedPosts.current = [];
            postsHash.current = '';
          }
        } else if (normalizedPosts.length > 0) {
          isEmptyFeed.current = false;
        }
        console.log('[HomeScreen] Fetched posts details:', {
          // Renamed log for clarity
          totalPosts: response.totalPosts,
          currentPage: response.currentPage,
          totalPages: response.totalPages,
          postsCount: normalizedPosts.length,
        });

        // --- Process fetched posts based on fetch type ---

        if (isBackgroundRefresh) {
          const newPostsHash = calculatePostsHash(normalizedPosts);
          const currentTopPostsHash = calculatePostsHash(
            posts.slice(0, normalizedPosts.length)
          );

          if (
            newPostsHash !== postsHash.current &&
            newPostsHash !== currentTopPostsHash
          ) {
            console.log('[HomeScreen] Background refresh found new posts.');
            postsFoundInRefresh = true; // Set flag
            await prefetchPostImages(normalizedPosts, ImagePriority.HIGH);
            setNewPostsFromRefresh(normalizedPosts);
            setShowNewPostsIndicator(true); // Show the indicator
          } else {
            console.log(
              '[HomeScreen] Background refresh returned same posts, not updating.'
            );
            setShowNewPostsIndicator(false); // Hide indicator if content is the same
            setNewPostsFromRefresh([]);
          }
        } else if (isBackgroundPagination) {
          // Store for later insertion when scrolling near the end
          const uniquePreloads = [
            ...preloadedPosts.current,
            ...normalizedPosts,
          ].filter(
            (post, index, self) =>
              index === self.findIndex((p) => p._id === post._id) &&
              !posts.some((existing) => existing._id === post._id)
          );
          if (uniquePreloads.length > preloadedPosts.current.length) {
            console.log(
              `[HomeScreen] Storing ${uniquePreloads.length - preloadedPosts.current.length} new posts for background pagination.`
            );
            preloadedPosts.current = uniquePreloads;
            await prefetchPostImages(normalizedPosts, ImagePriority.MEDIUM);
          } else {
            console.log(
              '[HomeScreen] Background pagination returned duplicate or already present posts.'
            );
          }
          // Update page number and hasMore status based on response
          nextPage.current = response.currentPage + 1;
          setHasMore(response.currentPage < (response.totalPages || 1));
        } else {
          // Initial Load
          console.log('[HomeScreen] Processing initial load.');
          const newPostsHash = calculatePostsHash(normalizedPosts);

          if (
            postsHash.current !== newPostsHash ||
            (isInitialLoad && cachedPosts.current.length === 0)
          ) {
            console.log('[HomeScreen] Updating posts state (initial).');
            setPosts(normalizedPosts);
            cachedPosts.current = normalizedPosts; // Update cache
            postsHash.current = newPostsHash;
            await prefetchPostImages(normalizedPosts, ImagePriority.HIGH);
            nextPage.current = 2;
            setHasMore(response.currentPage < (response.totalPages || 1));
            preloadedPosts.current = [];
            setNewPostsFromRefresh([]);
            setShowNewPostsIndicator(false);
          } else {
            console.log(
              '[HomeScreen] Initial fetch returned same posts as cached.'
            );
            setLoading(false);
          }
        }

        setError(null);
      } catch (err: any) {
        console.error('Error fetching posts:', err);
        setError(err.message || 'Failed to load posts');
        if (cachedPosts.current.length > 0 && posts.length === 0) {
          console.log('[HomeScreen] Restoring posts from cache due to error.');
          setPosts(cachedPosts.current);
          postsHash.current = calculatePostsHash(cachedPosts.current);
          nextPage.current =
            Math.ceil(cachedPosts.current.length / PAGE_SIZE) + 1;
          setHasMore(true);
        }
      } finally {
        // Reset loading states based on fetch type
        if (isBackgroundRefresh) {
          setRefreshing(false); // Stop native spinner
          if (!postsFoundInRefresh) {
            // No new posts found, start timeout to hide custom loader
            clearRefreshTimeout(); // Clear existing just in case
            console.log(
              '[HomeScreen] Starting 5s timeout for refresh indicator.'
            );
            refreshTimeoutRef.current = setTimeout(() => {
              console.log(
                '[HomeScreen] Hiding refresh indicator after timeout.'
              );
              setBackgroundRefreshing(false); // Hide custom loader
              refreshTimeoutRef.current = null;
            }, REFRESH_INDICATOR_TIMEOUT);
          } else {
            // New posts WERE found, hide custom loader immediately
            setBackgroundRefreshing(false);
            clearRefreshTimeout();
          }
        } else if (isBackgroundPagination) {
          setBackgroundLoading(false);
        } else {
          // Initial Load
          setLoading(false);
          setRefreshing(false); // Also stop native spinner if it was initial load
        }
        console.log(
          `[HomeScreen] Fetch finished: loading=${loading}, refreshing=${refreshing}, bgRefreshing=${backgroundRefreshing}, bgLoading=${backgroundLoading}, hasMore=${hasMore}, nextPage=${nextPage.current}`
        );
      }
    },
    [
      posts,
      loading,
      refreshing,
      backgroundRefreshing,
      backgroundLoading,
      prefetchPostImages,
      calculatePostsHash,
      hasMore,
      emptyFeedLastChecked,
      PAGE_SIZE,
      EMPTY_FEED_REFRESH_COOLDOWN,
      clearRefreshTimeout,
    ]
  ); // Added dependencies

  const loadMorePosts = useCallback(() => {
    // Don't load more if feed is empty, we're already loading, or we've reached limits
    if (
      !hasMore ||
      loading ||
      backgroundLoading ||
      backgroundRefreshing ||
      nextPage.current > MAX_PAGES ||
      isEmptyFeed.current
    ) {
      console.log(
        `[HomeScreen] Load more skipped: hasMore=${hasMore}, loading=${loading}, bgLoading=${backgroundLoading}, bgRefreshing=${backgroundRefreshing}, nextPage=${nextPage.current}, isEmpty=${isEmptyFeed.current}`
      );
      return;
    }
    console.log('[HomeScreen] Attempting to load more posts...');

    // If we have preloaded posts from pagination, append them
    if (preloadedPosts.current.length > 0) {
      console.log(
        `[HomeScreen] Inserting ${preloadedPosts.current.length} preloaded posts from pagination.`
      );
      const postsToAppend = preloadedPosts.current;
      preloadedPosts.current = []; // Clear immediately

      // Configure layout animation for insertion
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

      setPosts((prevPosts) => {
        const uniquePosts = [...prevPosts, ...postsToAppend].filter(
          (post, index, self) =>
            index === self.findIndex((p) => p._id === post._id)
        );
        postsHash.current = calculatePostsHash(uniquePosts); // Update hash
        cachedPosts.current = uniquePosts; // Update cache
        return uniquePosts;
      });

      // Trigger next background fetch only if we successfully added posts and expect more
      // Check hasMore again as the API might have indicated no more pages previously
      if (
        hasMore &&
        nextPage.current <= MAX_PAGES &&
        !isEmptyFeed.current &&
        !backgroundLoading
      ) {
        console.log(
          '[HomeScreen] Triggering next background pagination fetch after insertion.'
        );
        fetchPosts(false, true, false).catch((error) => {
          console.error('Error preloading next page posts:', error);
        });
      }
    } else if (hasMore && !backgroundLoading) {
      // If no preloaded posts, trigger a background fetch directly
      console.log(
        '[HomeScreen] No preloaded posts, fetching next page in background.'
      );
      fetchPosts(false, true, false).catch((error) => {
        console.error('Error fetching next page posts in background:', error);
      });
    }
  }, [
    hasMore,
    loading,
    backgroundLoading,
    backgroundRefreshing,
    posts,
    fetchPosts,
    calculatePostsHash,
    MAX_PAGES,
  ]);

  const handleScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    {
      useNativeDriver: false,
      listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const offsetY = event.nativeEvent.contentOffset.y;
        const contentHeight = event.nativeEvent.contentSize.height;
        const screenHeight = event.nativeEvent.layoutMeasurement.height;
        const velocityY = event.nativeEvent.velocity?.y || 0;

        // --- Background Pagination Preloading Trigger ---
        const remainingScroll = contentHeight - (offsetY + screenHeight);
        const preloadPixelThreshold = screenHeight * 1.5; // Adjust threshold (e.g., 1.5 screens away)

        if (
          hasMore &&
          !backgroundLoading &&
          !backgroundRefreshing &&
          preloadedPosts.current.length === 0 && // Only preload if buffer is empty
          nextPage.current <= MAX_PAGES &&
          !isEmptyFeed.current &&
          contentHeight > screenHeight &&
          remainingScroll < preloadPixelThreshold &&
          remainingScroll > -50 // Add lower bound to prevent trigger when bouncing at top
        ) {
          console.log(
            `[HomeScreen] Near end (${remainingScroll.toFixed(0)}px), triggering background pagination fetch for page ${nextPage.current}`
          );
          fetchPosts(false, true, false); // Fetch next page for pagination
        }
        // --- End Preloading Trigger ---

        setIsHeaderScrolled(offsetY > HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT);

        // --- Header Animation Logic ---
        const baseThreshold = 75;
        const velocityFactor = Math.min(Math.abs(velocityY) * 0.35, 1.5);
        const minThreshold = 10;
        const dynamicThreshold = Math.max(
          baseThreshold * velocityFactor,
          minThreshold
        );

        if (offsetY <= 0) {
          // Reset header when scrolled to top
          Animated.parallel([
            Animated.spring(headerOpacity, {
              toValue: 1,
              tension: 60,
              friction: 10,
              useNativeDriver: false,
            }),
            Animated.spring(headerTranslateY, {
              toValue: 0,
              tension: 60,
              friction: 10,
              useNativeDriver: false,
            }),
            Animated.spring(headerAnimation, {
              toValue: 1,
              tension: 60,
              friction: 10,
              useNativeDriver: false,
            }),
          ]).start();
          setIsNavbarVisible(true);
        } else {
          const diff = offsetY - lastOffsetY.current;
          if (diff > dynamicThreshold) {
            // Hide header on scroll down
            Animated.parallel([
              Animated.spring(headerOpacity, {
                toValue: 0,
                tension: 15,
                friction: 35,
                useNativeDriver: false,
              }),
              Animated.spring(headerTranslateY, {
                toValue: -30,
                tension: 15,
                friction: 35,
                useNativeDriver: false,
              }),
              Animated.spring(headerAnimation, {
                toValue: 0,
                tension: 15,
                friction: 35,
                useNativeDriver: false,
              }),
            ]).start(() => setIsNavbarVisible(false));
          } else if (diff < -dynamicThreshold) {
            // Show header on scroll up
            Animated.parallel([
              Animated.spring(headerOpacity, {
                toValue: 1,
                tension: 20,
                friction: 15,
                useNativeDriver: false,
              }),
              Animated.spring(headerTranslateY, {
                toValue: 0,
                tension: 20,
                friction: 15,
                useNativeDriver: false,
              }),
              Animated.spring(headerAnimation, {
                toValue: 1,
                tension: 20,
                friction: 15,
                useNativeDriver: false,
              }),
            ]).start(() => setIsNavbarVisible(true));
          }
        }
        lastOffsetY.current = offsetY;
      },
    }
  );

  const handleScrollEndDrag = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = e.nativeEvent.contentOffset.y;
      if (offsetY < SNAP_THRESHOLD && offsetY > 0) {
        // Only snap if not already at top
        scrollViewRef.current?.scrollToOffset({ offset: 0, animated: true });
        // Ensure header becomes visible after snap
        Animated.parallel([
          Animated.spring(headerOpacity, {
            toValue: 1,
            tension: 60,
            friction: 10,
            useNativeDriver: false,
          }),
          Animated.spring(headerTranslateY, {
            toValue: 0,
            tension: 60,
            friction: 10,
            useNativeDriver: false,
          }),
          Animated.spring(headerAnimation, {
            toValue: 1,
            tension: 60,
            friction: 10,
            useNativeDriver: false,
          }),
        ]).start(() => setIsNavbarVisible(true));
      }
    },
    [
      scrollY,
      setIsNavbarVisible,
      headerOpacity,
      headerTranslateY,
      headerAnimation,
    ]
  ); // Added header anim dependencies

  const handleRefresh = useCallback(() => {
    console.log('[HomeScreen] Pull to refresh triggered.');
    clearRefreshTimeout(); // Clear any pending loader timeout

    setIsNavbarVisible(true); // Ensure navbar is visible during refresh
    setRefreshing(true); // Show native spinner immediately
    setBackgroundRefreshing(true); // Show the custom loader immediately
    setShowNewPostsIndicator(false); // Hide "new posts" indicator during refresh
    setNewPostsFromRefresh([]); // Clear any old pending posts

    // Trigger the background refresh fetch
    fetchPosts(false, false, true).catch((error) => {
      console.error('Error during background refresh:', error);
      // Ensure spinners stop even on error
      setRefreshing(false);
      setBackgroundRefreshing(false);
      clearRefreshTimeout();
    });

    // Story refresh logic (existing)
    const now = Date.now();
    if (now - lastStoryRefresh > STORY_REFRESH_COOLDOWN) {
      console.log('[HomeScreen] Refreshing stories after cooldown');
      setLastStoryRefresh(now);
      // Potentially trigger story refresh here if useStories hook doesn't auto-refresh
    } else {
      console.log('[HomeScreen] Skipping story refresh due to cooldown');
    }
  }, [
    setIsNavbarVisible,
    fetchPosts,
    lastStoryRefresh,
    STORY_REFRESH_COOLDOWN,
    clearRefreshTimeout,
  ]);

  // Function to merge new posts from refresh into the main list
  const showNewPosts = useCallback(() => {
    if (newPostsFromRefresh.length > 0) {
      console.log(
        `[HomeScreen] Merging ${newPostsFromRefresh.length} new posts from refresh.`
      );

      // --- Animation Setup ---
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

      // --- State Update ---
      setPosts((prevPosts) => {
        const combined = [...newPostsFromRefresh, ...prevPosts];
        const uniquePosts = combined.filter(
          (post, index, self) =>
            index === self.findIndex((p) => p._id === post._id)
        );
        postsHash.current = calculatePostsHash(uniquePosts); // Update hash
        cachedPosts.current = uniquePosts; // Update cache
        return uniquePosts;
      });

      // --- Reset and Cleanup ---
      clearRefreshTimeout(); // Clear timeout if user taps button
      setBackgroundRefreshing(false); // Ensure custom loader is hidden
      setNewPostsFromRefresh([]);
      setShowNewPostsIndicator(false);
      // Reset pagination to start after the newly inserted posts
      nextPage.current = 2; // Assuming PAGE_SIZE covers the first page fully
      setHasMore(true); // Assume there are more pages unless told otherwise
      preloadedPosts.current = []; // Clear any pagination preloads as they might be outdated

      // Scroll to top smoothly
      scrollViewRef.current?.scrollToOffset({ offset: 0, animated: true });
    }
  }, [newPostsFromRefresh, calculatePostsHash, PAGE_SIZE, clearRefreshTimeout]); // Added dependencies

  const handleDelete = useCallback(
    async (postId: string) => {
      // --- Try the 'spring' LayoutAnimation preset for deletion ---
      LayoutAnimation.configureNext(LayoutAnimation.Presets.spring); // Changed from linear

      // Optimistically update UI
      const previousPosts = [...posts];
      const updatedPosts = previousPosts.filter((post) => post._id !== postId);
      setPosts(updatedPosts);
      cachedPosts.current = updatedPosts; // Update cache optimistically
      postsHash.current = calculatePostsHash(updatedPosts);

      try {
        await postService.deletePost(postId);
        console.log(`[HomeScreen] Post ${postId} deleted successfully.`);
      } catch (err: any) {
        console.error('Error deleting post:', err);
        // --- Rollback Animation & State (use the same preset for consistency) ---
        LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
        setPosts(previousPosts);
        cachedPosts.current = previousPosts; // Rollback cache
        postsHash.current = calculatePostsHash(previousPosts);
        // --- End Rollback ---
        setError(err.message || 'Failed to delete post');
        setTimeout(() => setError(null), 3000);
      }
    },
    [posts, calculatePostsHash]
  ); // Added calculatePostsHash

  // Track if this is the first load
  const isFirstLoad = useRef(true);
  // Track if a fetch is already in progress to prevent duplicate requests
  const isFetchingRef = useRef(false);
  // Debounce timer for rapid fetch requests
  const fetchDebounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Modified initial fetch useEffect
  useEffect(() => {
    // Initialize empty feed flag based on initial posts state (or lack thereof)
    if (cachedPosts.current.length === 0) {
      isEmptyFeed.current = true;
    } else {
      // If cache has posts, set initial state from cache to avoid flicker
      setPosts(cachedPosts.current);
      postsHash.current = calculatePostsHash(cachedPosts.current);
      nextPage.current = Math.ceil(cachedPosts.current.length / PAGE_SIZE) + 1;
      isEmptyFeed.current = false;
      setLoading(false); // Already have cached data, no initial loading needed
      isFirstLoad.current = false; // Mark as not first load
      console.log('[HomeScreen] Initialized with cached posts.');
    }

    const debouncedFetch = () => {
      if (fetchDebounceTimerRef.current)
        clearTimeout(fetchDebounceTimerRef.current);
      fetchDebounceTimerRef.current = setTimeout(() => {
        // Fetch only if it's the actual first load (cache was empty) and not already fetching
        if (
          !isFetchingRef.current &&
          isFirstLoad.current &&
          cachedPosts.current.length === 0
        ) {
          console.log(
            '[HomeScreen] Debounced initial posts fetch (isInitialLoad=true)'
          );
          isFetchingRef.current = true;
          fetchPosts(true, false, false) // Explicitly mark as initial load
            .finally(() => {
              isFetchingRef.current = false;
              isFirstLoad.current = false; // Mark first load truly done after fetch completes
            });
        } else {
          console.log(
            `[HomeScreen] Skipping initial fetch: isFetching=${isFetchingRef.current}, isFirstLoad=${isFirstLoad.current}, cache=${cachedPosts.current.length}`
          );
        }
        fetchDebounceTimerRef.current = null;
      }, 300); // 300ms debounce
    };

    // Trigger fetch only if cache was empty initially
    if (isFirstLoad.current && cachedPosts.current.length === 0) {
      debouncedFetch();
    }

    // Clean up timers on unmount
    return () => {
      if (fetchDebounceTimerRef.current)
        clearTimeout(fetchDebounceTimerRef.current);
      clearRefreshTimeout(); // Clear refresh timeout on unmount
    };
  }, [fetchPosts, PAGE_SIZE, clearRefreshTimeout]); // Removed setIsNavbarVisible dependency

  // useEffect to animate the indicator button
  useEffect(() => {
    const animation = Animated.timing(newPostsIndicatorAnim, {
      toValue: showNewPostsIndicator ? 1 : 0,
      duration: 300,
      useNativeDriver: true, // Use native driver for opacity/transform
    });
    animation.start();
  }, [showNewPostsIndicator, newPostsIndicatorAnim]);

  // Replace useEffect with useFocusEffect for focus events
  useFocusEffect(
    useCallback(() => {
      setIsNavbarVisible(true);
      console.log(
        '[HomeScreen] Screen focused (useFocusEffect). Consider background refresh check.'
      );

      // Return cleanup function if needed (e.g., for subscriptions)
      return () => {
        // Optional cleanup logic when screen goes out of focus
      };
    }, [setIsNavbarVisible]) // Dependencies for the callback
  );

  useEffect(() => {
    // Ensure route and route.params exist before accessing refresh
    if (route?.params?.refresh) {
      console.log('[HomeScreen] Refresh triggered via route params.');
      // Trigger background refresh instead of immediate fetch
      handleRefresh(); // Use the updated handleRefresh logic
    }
  }, [route?.params?.refresh, handleRefresh, navigation]); // Use handleRefresh

  const PostSeparator = () => <View style={{ height: POST_SPACING }} />;

  const headerHeight = scrollY.interpolate({
    inputRange: [0, HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT],
    outputRange: [HEADER_MAX_HEIGHT, HEADER_MIN_HEIGHT],
    extrapolate: 'clamp',
    easing: Easing.bezier(0.8, 0, 0.5, 1),
  });

  const topRowScale = scrollY.interpolate({
    inputRange: [0, HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT],
    outputRange: [1, 1],
    extrapolate: 'clamp',
    easing: Easing.ease,
  });

  // Memoized header component to prevent re-renders on scroll
  const ListHeader = useMemo(() => {
    return (
      <>
        <View style={{ height: SPACER_HEIGHT - 10 }} />
        {/* Conditionally render the new loader */}
        {backgroundRefreshing && (
          <View style={styles.refreshLoaderContainer}></View>
        )}
        {/* StoryList component */}
        <StoryList
          refreshTrigger={lastStoryRefresh}
          key={`stories-${user?.id}`} // Key ensures refresh if user changes
          onError={(error) => {
            console.error('[HomeScreen] Story list error:', error);
          }}
        />
      </>
    );
  }, [
    lastStoryRefresh,
    user?.id,
    backgroundRefreshing,
    styles.refreshLoaderContainer,
  ]);

  // Memoize renderItem to prevent unnecessary re-renders of Post components
  const renderItem = useCallback(
    ({ item }: { item: PostType }) => {
      return (
        <Post
          post={item}
          onDelete={handleDelete}
          onClick={() => {
            // Always navigate to PostScreen for all types now
            // (MicroblogDetail might still be needed if its layout is significantly different)
            if (
              item?.content?.type === 'microblog' ||
              item?.content?.type === 'microblog_preview'
            ) {
              router.push(`/microblog-detail?postId=${item._id}`);
            } else {
              // {
              //   postId: item._id;
              // }
              router.push(`/post?postId=${item._id}`); // Navigate all other types (image, video, text, sharedVideo) to PostScreen
            }
          }}
          onRefresh={(updatedPost: PostType) => {
            // Update specific post in state without full re-render if possible
            if (!updatedPost._id) return;
            setPosts((prev) => {
              const idx = prev.findIndex((p) => p._id === updatedPost._id);
              if (idx === -1) return prev; // Post not found
              // Avoid mutating state directly
              const newPosts = [...prev];
              newPosts[idx] = { ...newPosts[idx], ...updatedPost }; // Merge updates
              return newPosts;
            });
          }}
        />
      );
    },
    [handleDelete, navigation]
  );

  useEffect(() => {
    const fetchdata = async () => {
      const data = await AsyncStorage.getAllKeys();
      console.log('datadatadatadatadatadatadatadata', data);
    };
    fetchdata();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, height: '100%' }}>
      <SafeAreaView
        style={styles.container}
        edges={['bottom', 'left', 'right']}
      >
        {/* Top gradient behind header */}
        <LinearGradient
          colors={
            isDarkMode
              ? ['rgba(0,0,0,0.95)', 'rgba(0,0,0,0)']
              : ['rgba(245, 245, 245, 0)', 'rgba(245,245,245,0)']
          }
          style={styles.topGradient}
        />
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            // Header tap should trigger refresh and scroll to top
            if (!refreshing && !backgroundRefreshing) {
              // Prevent multiple triggers
              scrollViewRef.current?.scrollToOffset({
                offset: 0,
                animated: true,
              });
              handleRefresh(); // Use the updated refresh logic
            }
          }}
          style={{ zIndex: 2 }} // Ensure header is clickable
        >
          <Animated.View
            style={[
              styles.header, // Existing header styles
              {
                height: headerHeight,
                opacity: headerOpacity,
                transform: [{ translateY: headerTranslateY }],
              },
            ]}
          >
            <Animated.View
              style={[styles.topRow, { transform: [{ scale: topRowScale }] }]}
            >
              <View style={styles.logoContainer}>
                <Image
                  source={require('../../assets/logov.png')}
                  style={styles.logo}
                />
              </View>

              <View style={styles.headerControls}>
                {/* Always render UploadProgress, its internal state handles visibility */}
                <UploadProgress />
                {/* Chat Icon */}
                <TouchableOpacity
                  style={styles.chatButton}
                  onPress={navigateToChatList}
                >
                  <Feather
                    name="message-square"
                    size={19}
                    color={isDarkMode ? '#FFFFFF' : '#000000'}
                  />
                  {/* Unread Chat Badge */}
                  {unreadChatCount > 0 && (
                    <View style={styles.chatBadge}>
                      <Text style={styles.chatBadgeText}>
                        {unreadChatCount > 9 ? '9+' : unreadChatCount}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>

                {/* Menu Icon */}
                <TouchableOpacity
                  style={styles.profileButton}
                  onPress={() => {
                    console.log(
                      'Menu icon pressed, dispatching DrawerActions.openDrawer()'
                    );
                    // Use the standard dispatch method
                    navigation.dispatch(DrawerActions.openDrawer());
                  }}
                >
                  <Feather
                    name="menu"
                    size={21}
                    color={isDarkMode ? '#FFFFFF' : '#000000'}
                  />
                </TouchableOpacity>
              </View>
            </Animated.View>
          </Animated.View>
        </TouchableOpacity>

        {/* --- New Posts Indicator --- */}
        <Animated.View
          style={[
            styles.newPostsIndicatorContainer,
            {
              opacity: newPostsIndicatorAnim,
              transform: [
                {
                  translateY: newPostsIndicatorAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-60, 0], // Start slightly higher off-screen
                  }),
                },
              ],
              // Ensure it's above the list but below the main header
              zIndex: 3,
              // Make it non-interactive when hidden
              pointerEvents: showNewPostsIndicator ? 'auto' : 'none',
            },
          ]}
        >
          <TouchableOpacity
            style={styles.newPostsIndicatorButton}
            onPress={showNewPosts}
            activeOpacity={0.7}
          >
            <Text style={styles.newPostsIndicatorText}>Show New Posts</Text>
          </TouchableOpacity>
        </Animated.View>

        <Animated.FlatList
          ref={scrollViewRef}
          style={{ flex: 1, height: '100%' }}
          contentContainerStyle={styles.listContentContainer}
          ItemSeparatorComponent={PostSeparator}
          data={posts}
          ListHeaderComponent={ListHeader}
          renderItem={renderItem}
          ListEmptyComponent={
            // Show loader only during initial load, not background refresh
            loading && !refreshing && !backgroundRefreshing ? (
              <HomeSkeletonLoader postCount={3} />
            ) : error ? (
              <View style={styles.centered}>
                <Text style={styles.errorText}>{error}</Text>
                {/* Use initial load fetch for retry */}
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={() => fetchPosts(true, false, false)}
                >
                  <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.centered}>
                <Text style={styles.noPostsText}>Your feed is empty</Text>
                <Text style={[styles.noPostsSubText, { marginTop: 8 }]}>
                  Follow users to see their posts here.
                </Text>
                <TouchableOpacity
                  style={styles.exploreButton}
                  onPress={() => navigation.navigate('Explore')}
                >
                  <Text style={styles.exploreButtonText}>Go to Explore</Text>
                </TouchableOpacity>
              </View>
            )
          }
          ListFooterComponent={
            <>
              {/* Show footer loader only for pagination loading */}
              {backgroundLoading && (
                <View style={styles.footerLoader}>
                  <ActivityIndicator size="small" color="#ae52e3" />
                </View>
              )}
              {/* Indicate end of feed */}
              {!hasMore &&
                posts.length > 0 &&
                !loading &&
                !backgroundLoading &&
                !refreshing &&
                !backgroundRefreshing && (
                  <View style={styles.centered}>
                    <Text
                      style={[
                        styles.noPostsText,
                        { marginTop: 20, marginBottom: 20 },
                      ]}
                    >
                      You've reached the end
                    </Text>
                  </View>
                )}
              {/* Add padding at the bottom */}
              <View style={styles.bottomPadding} />
            </>
          }
          keyExtractor={(item, index) =>
            item?._id ? item._id : `post-${index}`
          }
          onScroll={handleScroll}
          scrollEventThrottle={16}
          onScrollEndDrag={handleScrollEndDrag}
          showsVerticalScrollIndicator={false}
          scrollEnabled={true}
          alwaysBounceVertical={true}
          removeClippedSubviews={false}
          maxToRenderPerBatch={10}
          windowSize={41}
          updateCellsBatchingPeriod={50}
          initialNumToRender={10}
          maintainVisibleContentPosition={{
            minIndexForVisible: 0,
            autoscrollToTopThreshold: 10,
          }}
          onEndReached={() => {
            // Trigger loadMorePosts which now handles preloaded data and fetching
            if (
              posts.length > 0 &&
              !isEmptyFeed.current &&
              hasMore &&
              !loading &&
              !backgroundLoading
            ) {
              loadMorePosts();
            } else {
              console.log(
                `[HomeScreen] Skipping onEndReached: posts=${posts.length}, isEmpty=${isEmptyFeed.current}, hasMore=${hasMore}, loading=${loading}, bgLoading=${backgroundLoading}`
              );
            }
          }}
          onEndReachedThreshold={0.7}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={isDarkMode ? '#555555' : '#ae52e3'}
              colors={['#ae52e3']}
              progressViewOffset={showNewPostsIndicator ? 50 : 0}
            />
          }
        />

        {/* Stacked gradients for feed bottom fade */}
        <LinearGradient
          colors={
            isDarkMode
              ? ['rgba(0,0,0,0)', 'rgba(0,0,0,0.95)']
              : ['rgba(245,245,245,0)', 'rgba(245, 245, 245, 0.95)']
          }
          style={styles.bottomGradient}
          pointerEvents="none"
        />
      </SafeAreaView>
    </GestureHandlerRootView>
  );
};

export default HomeScreen;

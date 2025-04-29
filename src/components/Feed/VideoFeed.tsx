import React, { useState, useEffect, useCallback, useRef, memo } from 'react'; // Import memo
import * as ImagePicker from 'expo-image-picker';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Image,
  Dimensions,
  StatusBar,
  ActivityIndicator,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  useNavigation,
  useFocusEffect,
  useRoute,
  RouteProp,
} from '@react-navigation/native';
import {
  MainStackNavigationProp,
  MainStackParamList,
  TabParamList,
} from '../../types/navigation'; // Added TabParamList
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs'; // Import specific type for parent
import StoryList from '../../features/stories/components/StoryList/StoryList';
import { useStories } from '../../hooks/useStories';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import {
  Post,
  isMediaPost,
  isVideoPost,
  MediaPost,
  VideoPost,
  MediaItem,
} from '../../types/post';
import { postService } from '../../services/postService';
import ProfileAvatar from '../Common/ProfileAvatar';
import WatchVideoSkeleton from './WatchVideoSkeleton';
import SixesListComponent from '../../features/sixes/components/SixesList'; // Import with alias

type VideoFeedNavigationProp = MainStackNavigationProp<'Home'>;
type VideoFeedRouteProp = RouteProp<MainStackParamList, 'Home'>;

const VideoFeed: React.FC = () => {
  const navigation = useNavigation<VideoFeedNavigationProp>();
  const route = useRoute<VideoFeedRouteProp>(); // Get route object
  const {
    stories = [],
    isLoading: storiesLoading,
    refresh: refreshStories,
  } = useStories();
  const { themeMode } = useTheme();
  const { user } = useAuth();
  const isDark = themeMode === 'dark';

  // State for the "Watch" section (general videos, excluding Sixes) - REMAINS UNCHANGED
  const [watchPosts, setWatchPosts] = useState<Post[]>([]);
  const [loadingWatch, setLoadingWatch] = useState(false);
  const [watchError, setWatchError] = useState<string | null>(null);

  // General loading/refreshing state
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0); // General trigger for pull-to-refresh
  const [sixesRefreshTrigger, setSixesRefreshTrigger] = useState(0); // Specific trigger for Sixes list

  // State for bottom tab bar visibility
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isTabBarVisible, setIsTabBarVisible] = useState(true); // Start visible
  const scrollThreshold = 50; // Pixels to scroll before hiding/showing

  // Memoize the list components
  const MemoizedStoryList = memo(StoryList);
  const MemoizedSixesList = memo(SixesListComponent);

  // Stabilize onError callbacks
  const handleStoryListError = useCallback((e: Error) => {
    console.error('StoryList Error:', e);
  }, []); // Empty dependency array: function never needs to change

  const handleSixesListError = useCallback((err: Error) => {
    console.error('Error in MemoizedSixesList:', err);
    // Optionally handle the error further in this parent component
    // setWatchError("Failed to load Sixes."); // Example: Update general error state if needed
  }, []); // Empty dependency array: function never needs to change

  // Removed unused refs and state related to old Sixes logic

  const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } =
    Dimensions.get('window');

  // Fetch non-Six videos for the "Watch" section - REMAINS UNCHANGED
  const loadWatchVideos = useCallback(async () => {
    setLoadingWatch(true);
    setWatchError(null);
    try {
      // Fetch posts including 'video' and 'sharedVideo' types, excluding 'six' implicitly
      const response = await postService.getFeed({ limit: 10 });
      const videos = response.posts.filter(
        (post) => post.mediaType === 'video' || post.mediaType === 'sharedVideo' // Include shared videos
      );
      setWatchPosts(videos);
    } catch (err) {
      console.error('Failed to load watch videos:', err);
      setWatchError('Failed to load videos');
    } finally {
      setLoadingWatch(false);
    }
  }, []);

  // Combined refresh handler - Refreshes Stories, Watch Videos, and triggers SixesList refresh
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    setWatchError(null); // Clear specific errors on refresh
    // Update refreshTrigger immediately to ensure SixesList gets triggered,
    // even if other refreshes fail.
    console.log(
      '[VideoFeed] Updating refreshTrigger before awaiting other fetches.'
    );
    setRefreshTrigger(Date.now());
    try {
      // Use Promise.allSettled to ensure all refreshes complete, even if one fails
      const results = await Promise.allSettled([
        refreshStories(),
        loadWatchVideos(), // Reload watch videos
      ]);

      // Optionally log results of settled promises
      results.forEach((result, index) => {
        if (result.status === 'rejected') {
          console.error(`Refresh operation ${index} failed:`, result.reason);
        }
      });
      // Note: refreshTrigger is already updated above
    } catch (err) {
      // This catch block might not be strictly necessary with allSettled,
      // but keep it for unexpected errors during the allSettled call itself.
      console.error(
        'Unexpected error during Promise.allSettled in handleRefresh:',
        err
      );
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshStories, loadWatchVideos]); // Keep dependencies for main refresh

  // Initial load on mount - REMAINS UNCHANGED (calls handleRefresh)
  useEffect(() => {
    handleRefresh();
  }, [handleRefresh]); // Correct dependency

  // Scroll handler to show/hide bottom tab bar
  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const currentScrollY = event.nativeEvent.contentOffset.y;
      const diff = currentScrollY - lastScrollY;
      const parent =
        navigation.getParent<BottomTabNavigationProp<TabParamList>>();

      if (!parent) return; // Guard against parent not being available immediately

      if (Math.abs(diff) > scrollThreshold) {
        if (diff > 0 && isTabBarVisible && currentScrollY > 100) {
          // Scrolling down, hide (ensure not at the very top)
          parent.setOptions({ tabBarStyle: { display: 'none' } });
          setIsTabBarVisible(false);
        } else if (diff < 0 && !isTabBarVisible) {
          // Scrolling up, show
          parent.setOptions({ tabBarStyle: { display: 'flex' } });
          setIsTabBarVisible(true);
        }
        setLastScrollY(currentScrollY);
      }
      // Reset if scrolled back to top
      if (currentScrollY <= 0 && !isTabBarVisible) {
        parent.setOptions({ tabBarStyle: { display: 'flex' } });
        setIsTabBarVisible(true);
        setLastScrollY(0); // Reset last scroll position
      }
    },
    [lastScrollY, isTabBarVisible, navigation, scrollThreshold]
  );

  // Check for refreshSixes param on focus and ensure tab bar is visible
  useFocusEffect(
    useCallback(() => {
      const parent =
        navigation.getParent<BottomTabNavigationProp<TabParamList>>();
      // Ensure tab bar is visible when screen focuses
      if (parent && !isTabBarVisible) {
        parent.setOptions({ tabBarStyle: { display: 'flex' } });
        setIsTabBarVisible(true);
        setLastScrollY(0); // Reset scroll position on focus if tab bar was hidden
      }

      let needsRefresh = false;
      if (route.params?.refreshSixes) {
        console.log('[VideoFeed] refreshSixes param detected.');
        needsRefresh = true;
        // Reset the param immediately to avoid re-triggering
        navigation.setParams({ refreshSixes: undefined });
      }

      if (needsRefresh) {
        console.log(
          '[VideoFeed] Triggering specific Sixes refresh due to navigation param.'
        );
        // Update only the Sixes trigger, not the main handleRefresh
        setSixesRefreshTrigger(Date.now());
      }

      // Optional: Add logic if videos need to play/pause on focus change
      return () => {
        // Any cleanup needed when the screen loses focus
      };
      // Removed handleRefresh from dependencies as it's no longer called here
    }, [route.params?.refreshSixes, navigation, isTabBarVisible]) // Added isTabBarVisible dependency
  );

  // --- Keep Create Handlers ---
  const handleCreateSix = () => {
    if (!user) {
      navigation.navigate('Login' as any);
      return;
    }
    navigation.navigate('SixesCreator', {
      videoUri: '',
      isSix: true,
      // userId: user.id // Pass if needed
    });
  };

  const handleCreateStory = async () => {
    if (!user) {
      navigation.navigate('Login' as any);
      return;
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Sorry, we need camera roll permissions to make this work!'
      );
      return;
    }
    navigation.navigate('ImagePickerScreen', {});
  };

  const handleCreateWatch = () => {
    if (!user) {
      navigation.navigate('Login' as any);
      return;
    }
    navigation.navigate('ShortFormVideoCreator', { isStory: false }); // Removed isSix: false
  };
  // --- End Create Handlers ---

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: isDark ? '#000' : '#fff' }]}
      showsVerticalScrollIndicator={false}
      onScroll={handleScroll} // Add scroll handler
      scrollEventThrottle={16} // Adjust frequency as needed (16ms = ~60fps)
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={isDark ? '#fff' : '#000'}
        />
      }
      contentContainerStyle={{ paddingBottom: 0 }} // Ensure no padding at the bottom of scroll content
    >
      {/* Stories Section - REMAINS UNCHANGED */}
      <View style={styles.section}>
        <View
          style={[
            styles.sectionHeader,
            { borderBottomColor: isDark ? '#333' : '#E5E5E5' },
          ]}
        >
          <View style={styles.titleRow}>
            <Text
              style={[styles.sectionTitle, { color: isDark ? '#fff' : '#000' }]}
            >
              Shared Moments
            </Text>
          </View>
        </View>
        {/* Use MemoizedStoryList with stable onError */}
        <MemoizedStoryList
          refreshTrigger={refreshTrigger}
          onError={handleStoryListError}
        />
      </View>

      {/* Sixes Section */}
      <View style={styles.section}>
        {/* Render the MemoizedSixesList component with stable onError */}
        <MemoizedSixesList
          refreshTrigger={sixesRefreshTrigger || refreshTrigger} // Use specific trigger OR general refresh
          onError={handleSixesListError}
        />
      </View>

      {/* Watch Section - Remove bottom margin and top padding from this last section */}
      <View style={[styles.section, { marginBottom: 0, paddingTop: 0 }]}>
        <View
          style={[
            styles.sectionHeader,
            { borderBottomColor: isDark ? '#333' : '#E5E5E5' },
          ]}
        >
          <View style={styles.titleRow}>
            <Text
              style={[styles.sectionTitle, { color: isDark ? '#fff' : '#000' }]}
            >
              Watch Videos
            </Text>
          </View>
          <View style={styles.headerControls}>
            <TouchableOpacity
              onPress={() => navigation.navigate('VideoGrid')}
              style={[styles.addButton, { zIndex: 1 }]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text
                style={[styles.seeAllText, { color: isDark ? '#999' : '#666' }]}
              >
                See all
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        {loadingWatch ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.scrollContainer}
            scrollEnabled={false}
          >
            {[...Array(3)].map((_, index) => (
              <WatchVideoSkeleton key={`watch-skeleton-${index}`} />
            ))}
          </ScrollView>
        ) : watchError ? (
          <Text
            style={[
              styles.errorText,
              { color: isDark ? '#FF6B6B' : '#D32F2F' },
            ]}
          >
            {watchError}
          </Text>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.scrollContainer}
          >
            {watchPosts.map((post) => {
              // Skip if no content
              if (!post.content || typeof post.content !== 'object')
                return null;

              // Get thumbnail URL and title based on post format
              let thumbnailUrl: string | null = null;
              let title = 'Untitled Video'; // Default title

              // Handle sharedVideo type
              if (
                post.mediaType === 'sharedVideo' &&
                post.content?.type === 'sharedVideo'
              ) {
                thumbnailUrl = post.content.thumbnailUrl; // Use thumbnailUrl field
                title = post.content.caption || 'Shared Video'; // Use caption or default title
              }
              // Handle uploaded video/six type
              else if (
                post.mediaType === 'video' &&
                post.content?.type === 'video'
              ) {
                thumbnailUrl = post.content.thumbnailUri; // Use thumbnailUri field
                title = post.content.title || 'Untitled Video'; // Use title or default
              }
              // Handle legacy/other video types if necessary (keeping existing logic)
              else if (
                post.content?.type === 'media' &&
                post.content.mediaType === 'video'
              ) {
                const mediaItem = post.content.mediaItems?.[0];
                if (mediaItem?.variants?.thumbnail?.urls?.jpeg) {
                  thumbnailUrl = mediaItem.variants.thumbnail.urls.jpeg;
                }
                title = post.content.title || 'Untitled Video';
              }

              if (!thumbnailUrl) {
                console.warn(
                  `[VideoFeed] Skipping post ${post._id} due to missing thumbnail URL. Type: ${post.mediaType}`
                );
                return null; // Skip posts without thumbnails
              }

              return (
                <TouchableOpacity
                  key={post._id}
                  style={styles.horizontalVideoContainer}
                  onPress={() =>
                    navigation.navigate('Post', { postId: post._id })
                  }
                >
                  <Image
                    source={{ uri: thumbnailUrl }}
                    style={styles.horizontalThumbnail}
                  />
                  <View style={styles.videoInfo}>
                    <ProfileAvatar
                      username={post.user?.username || ''}
                      profilePicture={post.user?.profilePicture || null}
                      size={24}
                      updatedAt={post.updatedAt}
                    />
                    {/* Display username instead of video title */}
                    <Text
                      style={[
                        styles.videoTitle,
                        { color: isDark ? '#fff' : '#000' },
                      ]}
                      numberOfLines={1}
                    >
                      {post.user?.username || 'Unknown User'}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>
    </ScrollView>
  );
};

// --- Styles (Keep existing styles, remove unused ones if necessary) ---
const styles = StyleSheet.create({
  container: {
    paddingTop: 40,
    flex: 1,
    paddingHorizontal: 8,
    marginBottom: 0, // Explicitly ensure no bottom padding on the ScrollView container
  },
  actionsContainer: {
    // Example: Keep if used elsewhere
    position: 'absolute',
    right: 16,
    bottom: 120,
    alignItems: 'center',
    zIndex: 10,
  },
  actionButton: {
    // Example: Keep if used elsewhere
    alignItems: 'center',
    marginBottom: 20,
  },
  actionText: {
    // Example: Keep if used elsewhere
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 4,
  },
  loadingText: {
    // Keep for potential general loading
    fontSize: 16,
    marginTop: 8,
  },
  videoContainer: {
    // Keep if used by Watch section or other video display
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
    backgroundColor: '#000000',
  },
  section: {
    marginBottom: 24,
    paddingTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 12,

    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  sectionTitle: {
    paddingBottom: 12,
    fontSize: 20,
    fontWeight: '600',
    fontFamily: 'Roobert',
    marginRight: 8,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontFamily: 'Roobert',
    marginRight: 8,
  },
  seeAllText: {
    fontSize: 14,
    fontFamily: 'Roobert',
    marginRight: 4,
  },
  headerControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButton: {
    padding: 8,
    marginLeft: 8,
  },
  scrollContainer: {
    paddingLeft: 16,
    marginBottom: 100,
  },
  horizontalVideoContainer: {
    width: 280,
    marginRight: 16,
  },
  horizontalThumbnail: {
    width: '100%',
    height: 157,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#262626',
  },
  videoInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  videoTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Roobert',
  },
  // Styles below related to the old Sixes rendering are removed
  // sixesVideoContainer, sixesThumbnail, sixesVideoInfo, sixesVideoTitle,
  // loadingContainer, errorContainer, emptyContainer, createFirstButton, viewAllButton
  // Keep general error/retry styles if used by Watch section
  loadingContainer: {
    // Keep for Watch section loading
    height: 180, // Adjust height as needed for Watch section
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    // Keep for Watch section error
    height: 180, // Adjust height as needed
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    // Keep for Watch section error
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    // Keep for Watch section error
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#1DB954', // Or theme-based color
    borderRadius: 24,
  },
  retryText: {
    // Keep for Watch section error
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default VideoFeed;

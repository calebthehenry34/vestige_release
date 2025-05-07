import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Animated,
  StyleSheet,
  Image,
  TouchableOpacity,
  Text,
  RefreshControl,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Easing,
  Platform,
  ActivityIndicator,
  LayoutAnimation,
  UIManager,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  DrawerActions,
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import UploadProgress from '../components/Common/UploadProgress';
import { useScroll } from '../context/ScrollContext';
import { Post } from '../components/Post/Post';
import StoryList from '../features/stories/components/StoryList/StoryList';
import HomeSkeletonLoader from '../components/Home/HomeSkeletonLoader';
import postService from '../services/postService';
import type { Post as PostType } from '../types/post';

// Constants
const HEADER_MAX_HEIGHT = 80;
const HEADER_MIN_HEIGHT = 80;
const SPACER_HEIGHT = HEADER_MAX_HEIGHT;
const SNAP_THRESHOLD = 40;
const POST_SPACING = 8;
const PAGE_SIZE = 90;
const STORY_REFRESH_COOLDOWN = 60000; // 1 minute

const HomeScreen = () => {
  const params = useLocalSearchParams();
  const navigation = useNavigation();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { user } = useAuth();
  const { isDarkMode } = useTheme();
  const styles = React.useMemo(() => createStyles(isDarkMode), [isDarkMode]);
  const { setIsNavbarVisible } = useScroll();

  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [lastStoryRefresh, setLastStoryRefresh] = useState<number>(Date.now());

  // Animation refs
  const scrollY = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef<Animated.FlatList<PostType>>(null);
  const lastOffsetY = useRef(0);
  const headerOpacity = useRef(new Animated.Value(1)).current;
  const headerTranslateY = useRef(new Animated.Value(0)).current;
  const headerAnimation = useRef(new Animated.Value(1)).current;
  const newPostsIndicatorAnim = useRef(new Animated.Value(0)).current;

  // React Query for fetching posts
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetching,
    isLoading,
    isError,
    error,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['feed'],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await postService.getFeed({
        page: pageParam,
        limit: PAGE_SIZE,
      });
      console.log('home screen responses', response);
      return response;
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (lastPage.currentPage < lastPage.totalPages) {
        return lastPage.currentPage + 1;
      }
      return undefined;
    },
    staleTime: 60000, // 1 minute
  });

  // Flatten posts from all pages
  const posts = React.useMemo(() => {
    if (!data) return [];

    // Flatten and deduplicate posts
    const allPosts = data.pages.flatMap((page) => page.posts || []);

    // Remove duplicates
    return allPosts.filter(
      (post, index, self) => index === self.findIndex((p) => p._id === post._id)
    );
  }, [data]);

  // Navigation to chat list
  const navigateToChatList = useCallback(() => {
    router.push('/chat-list');
  }, [router]);

  // Handle post deletion
  const handleDelete = useCallback(
    async (postId: string) => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);

      // Optimistically update the cache
      queryClient.setQueryData(['feed'], (oldData: any) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page: any) => ({
            ...page,
            posts: page.posts.filter((post: PostType) => post._id !== postId),
          })),
        };
      });

      try {
        await postService.deletePost(postId);
      } catch (err) {
        // On error, revert the cache change by refetching
        refetch();
        console.error('Error deleting post:', err);
      }
    },
    [queryClient, refetch]
  );

  // Handle scroll events
  const handleScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    {
      useNativeDriver: false,
      listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const offsetY = event.nativeEvent.contentOffset.y;
        const contentHeight = event.nativeEvent.contentSize.height;
        const screenHeight = event.nativeEvent.layoutMeasurement.height;
        const velocityY = event.nativeEvent.velocity?.y || 0;

        // Trigger infinite loading
        const remainingScroll = contentHeight - (offsetY + screenHeight);
        const preloadPixelThreshold = screenHeight * 1.5;

        if (
          hasNextPage &&
          !isFetchingNextPage &&
          contentHeight > screenHeight &&
          remainingScroll < preloadPixelThreshold &&
          remainingScroll > -50
        ) {
          fetchNextPage();
        }

        // Header animation logic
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

  // Handle scroll end drag for snap behavior
  const handleScrollEndDrag = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = e.nativeEvent.contentOffset.y;
      if (offsetY < SNAP_THRESHOLD && offsetY > 0) {
        scrollViewRef.current?.scrollToOffset({ offset: 0, animated: true });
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
    [headerAnimation, headerOpacity, headerTranslateY, setIsNavbarVisible]
  );

  // Handle refresh
  const handleRefresh = useCallback(() => {
    setIsNavbarVisible(true);

    // Refresh stories if needed
    const now = Date.now();
    if (now - lastStoryRefresh > STORY_REFRESH_COOLDOWN) {
      setLastStoryRefresh(now);
    }

    // Refresh posts
    refetch();
  }, [refetch, setIsNavbarVisible, lastStoryRefresh]);

  // Render post item
  const renderItem = useCallback(
    ({ item }: { item: PostType }) => {
      return (
        <Post
          post={item}
          onDelete={handleDelete}
          onClick={() => {
            if (
              item?.content?.type === 'microblog' ||
              item?.content?.type === 'microblog_preview'
            ) {
              router.push(`/microblog-detail?postId=${item._id}`);
            } else {
              router.push(`/post?postId=${item._id}`);
            }
          }}
          onRefresh={(updatedPost: PostType) => {
            // Update specific post in the cache
            if (!updatedPost._id) return;

            queryClient.setQueryData(['feed'], (oldData: any) => {
              if (!oldData) return oldData;

              return {
                ...oldData,
                pages: oldData.pages.map((page: any) => ({
                  ...page,
                  posts: page.posts.map((post: PostType) =>
                    post._id === updatedPost._id
                      ? { ...post, ...updatedPost }
                      : post
                  ),
                })),
              };
            });
          }}
        />
      );
    },
    [handleDelete, router, queryClient]
  );

  // Check for route-based refresh trigger
  useEffect(() => {
    if (params?.refresh) {
      handleRefresh();
    }
  }, [params?.refresh, handleRefresh]);

  // Set navbar visible on focus
  useFocusEffect(
    useCallback(() => {
      setIsNavbarVisible(true);
      return () => {};
    }, [setIsNavbarVisible])
  );

  // Post separator component
  const PostSeparator = () => <View style={{ height: POST_SPACING }} />;

  // Header height animation
  const headerHeight = scrollY.interpolate({
    inputRange: [0, HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT],
    outputRange: [HEADER_MAX_HEIGHT, HEADER_MIN_HEIGHT],
    extrapolate: 'clamp',
    easing: Easing.bezier(0.8, 0, 0.5, 1),
  });

  // Top row scale animation
  const topRowScale = scrollY.interpolate({
    inputRange: [0, HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT],
    outputRange: [1, 1],
    extrapolate: 'clamp',
    easing: Easing.ease,
  });

  // List header component
  const ListHeader = React.useMemo(() => {
    return (
      <>
        <View style={{ height: SPACER_HEIGHT - 10 }} />
        {isFetching && !isLoading && (
          <View style={styles.refreshLoaderContainer}></View>
        )}
        <StoryList
          refreshTrigger={lastStoryRefresh}
          key={`stories-${user?.id}`}
          onError={(error) => {
            console.error('[HomeScreen] Story list error:', error);
          }}
        />
      </>
    );
  }, [
    lastStoryRefresh,
    user?.id,
    isFetching,
    isLoading,
    styles.refreshLoaderContainer,
  ]);

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      {/* Top gradient behind header */}
      <LinearGradient
        colors={
          isDarkMode
            ? ['rgba(0,0,0,0.95)', 'rgba(0,0,0,0)']
            : ['rgba(245, 245, 245, 0)', 'rgba(245,245,245,0)']
        }
        style={styles.topGradient}
      />

      {/* Header */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => {
          if (!isFetching) {
            scrollViewRef.current?.scrollToOffset({
              offset: 0,
              animated: true,
            });
            handleRefresh();
          }
        }}
        style={{ zIndex: 2 }}
      >
        <Animated.View
          style={[
            styles.header,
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

      {/* Main Content */}
      <Animated.FlatList
        ref={scrollViewRef}
        style={{ flex: 1, height: '100%' }}
        contentContainerStyle={styles.listContentContainer}
        ItemSeparatorComponent={PostSeparator}
        data={posts}
        ListHeaderComponent={ListHeader}
        renderItem={renderItem}
        ListEmptyComponent={
          isLoading ? (
            <HomeSkeletonLoader postCount={3} />
          ) : isError ? (
            <View style={styles.centered}>
              <Text style={styles.errorText}>
                {error instanceof Error
                  ? error.message
                  : 'Failed to load posts'}
              </Text>
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => refetch()}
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
                onPress={() => router.push('/explore')}
              >
                <Text style={styles.exploreButtonText}>Go to Explore</Text>
              </TouchableOpacity>
            </View>
          )
        }
        ListFooterComponent={
          <>
            {isFetchingNextPage && (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color="#ae52e3" />
              </View>
            )}
            {!hasNextPage &&
              posts.length > 0 &&
              !isLoading &&
              !isFetchingNextPage && (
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
            <View style={styles.bottomPadding} />
          </>
        }
        keyExtractor={(item) => item._id}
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
          if (hasNextPage && !isFetchingNextPage && posts.length > 0) {
            fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.7}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isFetchingNextPage}
            onRefresh={handleRefresh}
            tintColor={isDarkMode ? '#555555' : '#ae52e3'}
            colors={['#ae52e3']}
          />
        }
      />

      {/* Bottom gradient */}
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
  );
};

export default HomeScreen;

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
      paddingHorizontal: 15,
      paddingTop: Platform.OS === 'ios' ? 8 : 12,
      zIndex: 2,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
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
      height: 55,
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
      gap: 6,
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

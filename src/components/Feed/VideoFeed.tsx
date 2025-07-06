import { Image } from "expo-image"; // Added expo-image
import React, { memo, useCallback, useState } from "react"; // Import memo
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs"; // Import specific type for parent
import { useNavigation } from "@react-navigation/native";
import { router, useLocalSearchParams } from "expo-router";
// import { useAuth } from "../../context/AuthContext";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "../../context/ThemeContext";
import SixesListComponent from "../../features/sixes/components/SixesList";
import StoryList from "../../features/stories/components/StoryList/StoryList";
import { useStoriesQuery, useWatchVideos } from "../../hooks/useVideoFeed";
import { TabParamList } from "../../types/navigation";
import ProfileAvatar from "../Common/ProfileAvatar";
import WatchVideoSkeleton from "./WatchVideoSkeleton";

const VideoFeed: React.FC = () => {
  const params = useLocalSearchParams();
  const { themeMode } = useTheme();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const isDark = themeMode === "dark";

  // React Query hooks
  const {
    data: watchPosts = [],
    isLoading: loadingWatch,
    error: watchError,
    refetch: refetchWatchVideos,
  } = useWatchVideos();

  const {
    data: stories = [],
    isLoading: storiesLoading,
    error: storiesError,
    refetch: refetchStories,
  } = useStoriesQuery();

  // State for bottom tab bar visibility
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isTabBarVisible, setIsTabBarVisible] = useState(true);
  const scrollThreshold = 50;

  // General refresh state
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Memoize the list components
  const MemoizedStoryList = memo(StoryList);
  const MemoizedSixesList = memo(SixesListComponent);

  // Stabilize onError callbacks
  const handleStoryListError = useCallback((e: Error) => {
    console.error("StoryList Error:", e);
  }, []);

  const handleSixesListError = useCallback((err: Error) => {
    console.error("Error in MemoizedSixesList:", err);
  }, []);

  // Combined refresh handler
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.allSettled([
        refetchStories(),
        refetchWatchVideos(),
        // Invalidate Sixes query to trigger refetch
        queryClient.invalidateQueries({ queryKey: ["sixes", "feed"] }),
      ]);
    } catch (err) {
      console.error("Error during refresh:", err);
    } finally {
      setIsRefreshing(false);
    }
  }, [refetchStories, refetchWatchVideos, queryClient]);

  // Scroll handler to show/hide bottom tab bar
  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const currentScrollY = event.nativeEvent.contentOffset.y;
      const diff = currentScrollY - lastScrollY;
      const parent =
        navigation.getParent<BottomTabNavigationProp<TabParamList>>();

      if (!parent) return;

      if (Math.abs(diff) > scrollThreshold) {
        if (diff > 0 && isTabBarVisible && currentScrollY > 100) {
          // Scrolling down, hide
          parent.setOptions({ tabBarStyle: { display: "none" } });
          setIsTabBarVisible(false);
        } else if (diff < 0 && !isTabBarVisible) {
          // Scrolling up, show
          parent.setOptions({ tabBarStyle: { display: "flex" } });
          setIsTabBarVisible(true);
        }
        setLastScrollY(currentScrollY);
      }

      // Reset if scrolled back to top
      if (currentScrollY <= 0 && !isTabBarVisible) {
        parent.setOptions({ tabBarStyle: { display: "flex" } });
        setIsTabBarVisible(true);
        setLastScrollY(0);
      }
    },
    [lastScrollY, isTabBarVisible, scrollThreshold, navigation]
  );

  // Check for refreshSixes param on focus and ensure tab bar is visible
  // useFocusEffect(
  //   useCallback(() => {
  //     const parent =
  //       navigation.getParent<BottomTabNavigationProp<TabParamList>>();

  //     // Ensure tab bar is visible when screen focuses
  //     if (parent && !isTabBarVisible) {
  //       parent.setOptions({ tabBarStyle: { display: "flex" } });
  //       setIsTabBarVisible(true);
  //       setLastScrollY(0);
  //     }

  //     // Handle refresh param
  //     if (params?.refreshSixes) {
  //       // Invalidate Sixes query to trigger refetch
  //       queryClient.invalidateQueries({ queryKey: ["sixes", "feed"] });
  //       // Reset the param immediately to avoid re-triggering
  //       router.setParams({ refreshSixes: undefined });
  //     }

  //     return () => {
  //       // Cleanup if needed
  //     };
  //   }, [params?.refreshSixes, isTabBarVisible, queryClient, navigation])
  // );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: isDark ? "#000" : "#fff" }]}
      showsVerticalScrollIndicator={false}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={isDark ? "#fff" : "#000"}
        />
      }
      contentContainerStyle={{ paddingBottom: 0 }}
    >
      {/* Stories Section */}
      <View style={styles.section}>
        <View
          style={[
            styles.sectionHeader,
            { borderBottomColor: isDark ? "#333" : "#E5E5E5" },
          ]}
        >
          <View style={styles.titleRow}>
            <Text
              style={[styles.sectionTitle, { color: isDark ? "#fff" : "#000" }]}
            >
              Shared Moments
            </Text>
          </View>
        </View>
        <MemoizedStoryList onError={handleStoryListError} />
      </View>

      {/* Sixes Section */}
      <View style={styles.section}>
        <MemoizedSixesList onError={handleSixesListError} />
      </View>

      {/* Watch Section */}
      <View style={[styles.section, { marginBottom: 0, paddingTop: 0 }]}>
        <View
          style={[
            styles.sectionHeader,
            { borderBottomColor: isDark ? "#333" : "#E5E5E5" },
          ]}
        >
          <View style={styles.titleRow}>
            <Text
              style={[styles.sectionTitle, { color: isDark ? "#fff" : "#000" }]}
            >
              Watch Videos
            </Text>
          </View>
          <View style={styles.headerControls}>
            <TouchableOpacity
              onPress={() => router.push("/video-grid")}
              style={[styles.addButton, { zIndex: 1 }]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text
                style={[styles.seeAllText, { color: isDark ? "#999" : "#666" }]}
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
              { color: isDark ? "#FF6B6B" : "#D32F2F" },
            ]}
          >
            Failed to load videos
          </Text>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.scrollContainer}
          >
            {watchPosts.map((post) => {
              // Skip if no content
              if (!post.content || typeof post.content !== "object")
                return null;

              // Get thumbnail URL and title based on post format
              let thumbnailUrl: string | null = null;
              let title = "Untitled Video";

              // Handle sharedVideo type
              if (
                post.mediaType === "sharedVideo" &&
                post.content?.type === "sharedVideo"
              ) {
                thumbnailUrl = post.content.thumbnailUrl;
                title = post.content.caption || "Shared Video";
              }
              // Handle uploaded video type
              else if (
                post.mediaType === "video" &&
                post.content?.type === "video"
              ) {
                thumbnailUrl = post.content.thumbnailUri;
                title = post.content.title || "Untitled Video";
              }
              // Handle legacy/other video types
              else if (
                post.content?.type === "media" &&
                post.content.mediaType === "video"
              ) {
                const mediaItem = post.content.mediaItems?.[0];
                if (mediaItem?.variants?.thumbnail?.urls?.jpeg) {
                  thumbnailUrl = mediaItem.variants.thumbnail.urls.jpeg;
                }
                title = post.content.title || "Untitled Video";
              }

              if (!thumbnailUrl) {
                return null;
              }

              return (
                <TouchableOpacity
                  key={post._id}
                  style={styles.horizontalVideoContainer}
                  onPress={() => router.push(`/post?postId=${post._id}`)}
                >
                  <Image
                    source={{ uri: thumbnailUrl }}
                    style={styles.horizontalThumbnail}
                    transition={300}
                  />
                  <View style={styles.videoInfo}>
                    <ProfileAvatar
                      username={post.user?.username || ""}
                      profilePicture={post.user?.profilePicture || null}
                      size={24}
                      updatedAt={post.updatedAt}
                    />
                    <Text
                      style={[
                        styles.videoTitle,
                        { color: isDark ? "#fff" : "#000" },
                      ]}
                      numberOfLines={1}
                    >
                      {post.user?.username || "Unknown User"}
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

// --- Styles ---
const styles = StyleSheet.create({
  container: {
    paddingTop: 40,
    flex: 1,
    paddingHorizontal: 8,
    marginBottom: 0,
  },
  section: {
    marginBottom: 24,
    paddingTop: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 12,
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  titleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
  },
  sectionTitle: {
    paddingBottom: 12,
    fontSize: 20,
    fontWeight: "600",
    fontFamily: "Roobert",
    marginRight: 8,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontFamily: "Roobert",
    marginRight: 8,
  },
  seeAllText: {
    fontSize: 14,
    fontFamily: "Roobert",
    marginRight: 4,
  },
  headerControls: {
    flexDirection: "row",
    alignItems: "center",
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
    width: "100%",
    height: 157,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: "#262626",
  },
  videoInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 4,
  },
  videoTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Roobert",
  },
  // Styles for Watch section loading/error states
  loadingContainer: {
    height: 180,
    justifyContent: "center",
    alignItems: "center",
  },
  errorContainer: {
    height: 180,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 16,
    paddingHorizontal: 16,
  },
});

export default VideoFeed;

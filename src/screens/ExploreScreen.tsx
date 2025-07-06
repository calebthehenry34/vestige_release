import { Icon } from "@rneui/themed";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  Dimensions,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ExploreSkeletonLoader from "../components/Explore/ExploreSkeletonLoader";
import TextPostPreview from "../components/Post/TextPostPreview";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { postService } from "../services/postService";
import type {
  MediaPost,
  MicroblogPost,
  Post as PostType,
  VideoPost,
} from "../types/post";
import { getMediaUrl } from "../utils/imageUtils";

const { width } = Dimensions.get("window");
const COLUMN_COUNT = 3;
const GRID_SPACING = 8;
const ITEM_SIZE = (width - (COLUMN_COUNT + 1) * GRID_SPACING) / COLUMN_COUNT;

const ExploreScreen = () => {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [selectedTab, setSelectedTab] = useState<"images" | "text">("images");
  const [hashtag, setHashtag] = useState<string | null>(null);
  const [imageLoadErrors, setImageLoadErrors] = useState<
    Record<string, boolean>
  >({});

  // React Query infinite query for posts
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useInfiniteQuery({
    queryKey: ["explore", "posts", selectedTab, hashtag],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await postService.getExplorePosts(
        pageParam,
        false,
        false
      );

      if (!response || !response.posts || !Array.isArray(response.posts)) {
        throw new Error("Invalid response format from server");
      }

      // Filter posts based on content type and other criteria
      let filteredPosts = response.posts.filter((post: PostType) => {
        // Filter out test/demo users
        if (
          post.user?.username?.toLowerCase().includes("test") ||
          post.user?.username?.toLowerCase().includes("demo")
        ) {
          return false;
        }

        // Filter out 'six' posts
        if (post.content?.type === "six") {
          return false;
        }

        return true;
      });

      // Apply content type filtering
      switch (selectedTab) {
        case "images":
          filteredPosts = filteredPosts.filter((post) => {
            if (post.mediaItems && post.mediaItems.length > 0) return true;
            if (post.content?.type === "media") return true;
            if (post.content?.type === "microblog") return true;
            if (post.content?.type === "video") return true;
            return false;
          });
          break;
        case "text":
          filteredPosts = filteredPosts.filter(
            (post) => post.content?.type === "text"
          );
          break;
      }

      // Prefetch images for better performance
      if (selectedTab === "images" && filteredPosts.length > 0) {
        const imageUrlsToPrefetch = filteredPosts
          .map((post) => getPostMediaUrl(post))
          .filter((url): url is string => url !== null);

        if (imageUrlsToPrefetch.length > 0) {
          Image.prefetch(imageUrlsToPrefetch);
        }
      }

      return {
        posts: filteredPosts,
        currentPage: response.currentPage,
        totalPages: response.totalPages,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (lastPage.currentPage < lastPage.totalPages) {
        return lastPage.currentPage + 1;
      }
      return undefined;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: !!user,
  });

  // Flatten all posts from all pages
  const posts = useMemo(() => {
    return data?.pages.flatMap((page) => page.posts) || [];
  }, [data]);

  const handleRefresh = useCallback(() => {
    setImageLoadErrors({});
    refetch();
  }, [refetch]);

  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handlePostPress = useCallback(
    (post: PostType) => {
      postService.trackPostView(post._id);

      if (post.content?.type === "microblog") {
        router.push({
          pathname: "/microblog-detail",
          params: { postId: post._id },
        });
      } else {
        router.push({
          pathname: "/post",
          params: { postId: post._id },
        });
      }
    },
    [router]
  );

  const handleHashtagPress = useCallback(
    (tag: string) => {
      const cleanTag = tag.startsWith("#") ? tag.substring(1) : tag;
      router.push({
        pathname: "/hashtag-results",
        params: { tag: cleanTag },
      });
    },
    [router]
  );

  const getPostMediaUrl = useCallback((post: PostType): string | null => {
    // For legacy posts with mediaItems array
    if (post.mediaItems && post.mediaItems.length > 0) {
      for (const mediaItem of post.mediaItems) {
        if (mediaItem.variants) {
          for (const variantType of [
            "original",
            "medium",
            "thumbnail",
          ] as const) {
            for (const formatType of ["jpeg", "webp", "video"] as const) {
              const url = mediaItem.variants[variantType]?.urls?.[formatType];
              if (url) return getMediaUrl(url);
            }
          }
        }
        if (mediaItem.url) return getMediaUrl(mediaItem.url);
      }
    }

    // For media type posts
    if (post.content?.type === "media") {
      const mediaPost = post.content as MediaPost;
      if (mediaPost.mediaItems && mediaPost.mediaItems.length > 0) {
        for (const mediaItem of mediaPost.mediaItems) {
          if (mediaItem.variants) {
            for (const variantType of [
              "original",
              "medium",
              "thumbnail",
            ] as const) {
              for (const formatType of ["jpeg", "webp", "video"] as const) {
                const url = mediaItem.variants[variantType]?.urls?.[formatType];
                if (url) return getMediaUrl(url);
              }
            }
          }
          if (mediaItem.url) return getMediaUrl(mediaItem.url);
        }
      }

      if (mediaPost.media) {
        if (mediaPost.media.variants) {
          for (const variantType of [
            "original",
            "medium",
            "thumbnail",
          ] as const) {
            for (const formatType of ["jpeg", "webp", "video"] as const) {
              const url =
                mediaPost.media.variants[variantType]?.urls?.[formatType];
              if (url) return getMediaUrl(url);
            }
          }
        }
        if (mediaPost.media.url) return getMediaUrl(mediaPost.media.url);
      }

      // For YouTube posts
      if (mediaPost.mediaType === "youtube" && mediaPost.youtubeVideoId) {
        return `https://img.youtube.com/vi/${mediaPost.youtubeVideoId}/mqdefault.jpg`;
      }
    }

    // For video posts
    if (post.content?.type === "video") {
      const videoPost = post.content as VideoPost;
      if (videoPost.thumbnailUri) return videoPost.thumbnailUri;
    }

    // For microblog posts
    if (
      post.content?.type === "microblog" ||
      post.content?.type === "microblog_preview"
    ) {
      const microblogPost = post.content as MicroblogPost;
      if (microblogPost.coverImage) {
        if (microblogPost.coverImage.variants) {
          for (const variantType of [
            "original",
            "medium",
            "thumbnail",
          ] as const) {
            for (const formatType of ["jpeg", "webp"] as const) {
              const url =
                microblogPost.coverImage.variants[variantType]?.urls?.[
                  formatType
                ];
              if (url) return getMediaUrl(url);
            }
          }
        }
        if (microblogPost.coverImage.url)
          return getMediaUrl(microblogPost.coverImage.url);
      }
    }

    return null;
  }, []);

  const renderHashtags = useCallback(
    (post: PostType) => {
      const hashtags = post.hashtags || [];
      if (hashtags.length === 0) return null;

      return (
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 8 }}>
          {hashtags.map((tag: string, index: number) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.hashtagChip,
                { backgroundColor: isDarkMode ? "#333333" : "#e6e6e6" },
              ]}
              onPress={() => handleHashtagPress(tag)}
            >
              <Text
                style={[
                  styles.hashtagText,
                  { color: isDarkMode ? "#FFFFFF" : "#000000" },
                ]}
              >
                #{tag}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      );
    },
    [handleHashtagPress, isDarkMode]
  );

  const renderItem = useCallback(
    ({ item }: { item: PostType }) => {
      if (selectedTab === "images") {
        const mediaUrl = getPostMediaUrl(item);
        if (!mediaUrl || imageLoadErrors[mediaUrl]) return null;

        return (
          <TouchableOpacity
            style={[
              styles.gridItem,
              {
                backgroundColor: isDarkMode ? "#1E1E1E" : "#000000",
              },
            ]}
            onPress={() => handlePostPress(item)}
          >
            <Image
              source={{ uri: mediaUrl }}
              style={styles.image}
              contentFit="cover"
              onError={() => {
                setImageLoadErrors((prev) => ({ ...prev, [mediaUrl]: true }));
              }}
            />
          </TouchableOpacity>
        );
      }

      if (selectedTab === "text" && item.content?.type === "text") {
        return (
          <View>
            <TextPostPreview post={item} />
            {renderHashtags(item)}
          </View>
        );
      }

      return null;
    },
    [
      // selectedTab,
      // getPostMediaUrl,
      // imageLoadErrors,
      // handlePostPress,
      // renderHashtags,
      // isDarkMode,
    ]
  );

  const renderEmptyComponent = useCallback(() => {
    return (
      <View style={styles.emptyContainer}>
        <Text style={{ color: isDarkMode ? "#FFFFFF" : "#000000" }}>
          No posts to display
        </Text>
      </View>
    );
  }, [isDarkMode]);

  if (isLoading) {
    return <ExploreSkeletonLoader />;
  }

  if (isError) {
    const errorMessage =
      error instanceof Error ? error.message : "Failed to fetch posts";
    const isAccountDeleted =
      errorMessage.includes("deleted") ||
      errorMessage.includes("no longer exists");
    const isNetworkError = errorMessage.includes("Network");
    const isUnauthenticated = errorMessage.includes("log in");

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
            ? "Your account has been deleted. Please sign up for a new account to continue."
            : isNetworkError
            ? "Network Error: Please check your connection"
            : isUnauthenticated
            ? "Please log in to view posts"
            : errorMessage}
        </Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            if (isAccountDeleted || isUnauthenticated) {
              router.push("/");
            } else {
              refetch();
            }
          }}
        >
          <Text style={styles.retryText}>
            {isAccountDeleted
              ? "Sign Up"
              : isUnauthenticated
              ? "Log In"
              : "Retry"}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const filteredPosts = posts.filter((post) => {
    if (selectedTab === "images") {
      const mediaUrl = getPostMediaUrl(post);
      return mediaUrl && !imageLoadErrors[mediaUrl];
    }
    if (selectedTab === "text") {
      return post.content?.type === "text";
    }
    return false;
  });

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDarkMode ? "#000000" : "#FFFFFF",
          paddingTop: insets.top,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => {
              if (hashtag) {
                setHashtag(null);
              } else {
                router.back();
              }
            }}
            style={{ paddingRight: 16 }}
          >
            <Icon
              name="arrow-left"
              type="material-community"
              color={isDarkMode ? "#FFFFFF" : "#000000"}
              size={24}
            />
          </TouchableOpacity>
          <Text
            style={[
              styles.headerTitle,
              { color: isDarkMode ? "#FFFFFF" : "#000000" },
            ]}
          >
            {hashtag ? `#${hashtag}` : "Explore"}
          </Text>
        </View>
        <View style={styles.headerIcons}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => router.push("/user-search")}
          >
            <Icon
              name="account-search"
              type="material-community"
              color={isDarkMode ? "#FFFFFF" : "#000000"}
              size={24}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => router.push("/dispatches")}
          >
            <Icon
              name="book-open-variant"
              type="material-community"
              color={isDarkMode ? "#FFFFFF" : "#000000"}
              size={24}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => router.push("/hashtag-search")}
          >
            <Icon
              name="pound"
              type="material-community"
              color={isDarkMode ? "#FFFFFF" : "#000000"}
              size={24}
            />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        key={selectedTab}
        data={filteredPosts}
        renderItem={renderItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={
          selectedTab === "images" ? styles.gridContainer : { padding: 16 }
        }
        numColumns={selectedTab === "images" ? COLUMN_COUNT : 1}
        ListEmptyComponent={renderEmptyComponent}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={handleRefresh} />
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <View style={{ padding: 16, alignItems: "center" }}>
              <Text style={{ color: isDarkMode ? "#FFFFFF" : "#000000" }}>
                Loading more...
              </Text>
            </View>
          ) : null
        }
      />
    </View>
  );
};

export default ExploreScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#33333333",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    fontFamily: "Roobert-Medium",
  },
  headerIcons: {
    flexDirection: "row",
    alignItems: "center",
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
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  hashtagChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  hashtagText: {
    fontFamily: "Roobert-Medium",
    fontSize: 12,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    gap: 16,
  },
  errorText: {
    color: "#ff4444",
    textAlign: "center",
    fontFamily: "Roobert-Regular",
    marginTop: 8,
  },
  retryButton: {
    backgroundColor: "#0F62FE",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  retryText: {
    color: "#FFFFFF",
    fontFamily: "Roobert-Medium",
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    minHeight: 200,
  },
});

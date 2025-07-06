import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { router } from "expo-router";
import React from "react";
import {
  Dimensions,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ProfileAvatar from "../components/Common/ProfileAvatar";
import WatchVideoSkeleton from "../components/Feed/WatchVideoSkeleton";
import { useTheme } from "../context/ThemeContext";
import { useWatchVideos } from "../hooks/useVideoFeed";
import { MainStackNavigationProp } from "../types/navigation";
import { Post } from "../types/post";

const { width } = Dimensions.get("window");
const COLUMN_COUNT = 2;
const SPACING = 16;
const ITEM_WIDTH = (width - (COLUMN_COUNT + 1) * SPACING) / COLUMN_COUNT;

const VideoGridScreen = () => {
  const navigation = useNavigation<MainStackNavigationProp<"VideoGrid">>();
  const { themeMode } = useTheme();
  const isDark = themeMode === "dark";

  // Use React Query hook for fetching videos
  const { data: videoPosts = [], isLoading, error, refetch } = useWatchVideos();

  const renderItem = ({ item }: { item: Post }) => {
    if (!item.content || typeof item.content !== "object") return null;

    let thumbnailUrl: string | null = null;
    let title = "Untitled Video"; // Default title

    // Handle sharedVideo type
    if (
      item.mediaType === "sharedVideo" &&
      item.content?.type === "sharedVideo"
    ) {
      thumbnailUrl = item.content.thumbnailUrl; // Use thumbnailUrl field
      title = item.content.caption || "Shared Video"; // Use caption or default title
    }
    // Handle uploaded video/six type (mediaType 'video')
    else if (item.mediaType === "video" && item.content?.type === "video") {
      thumbnailUrl = item.content.thumbnailUri; // Use thumbnailUri field
      title = item.content.title || "Untitled Video"; // Use title or default
    }
    // Handle legacy media video type
    else if (
      item.content?.type === "media" &&
      item.content.mediaType === "video"
    ) {
      const mediaItem = item.content.mediaItems?.[0];
      if (mediaItem?.variants?.thumbnail?.urls?.jpeg) {
        thumbnailUrl = mediaItem.variants.thumbnail.urls.jpeg;
      }
      title = item.content.title || "Untitled Video";
    }

    if (!thumbnailUrl) {
      console.warn(
        `[VideoGridScreen] Skipping post ${item._id} due to missing thumbnail URL. Type: ${item.mediaType}, ContentType: ${item.content?.type}`
      );
      return null; // Skip posts without thumbnails
    }

    return (
      <TouchableOpacity
        style={styles.videoItem}
        onPress={() =>
          router.push({
            pathname: "/post",
            params: { postId: item._id },
          })
        }
      >
        <Image source={{ uri: thumbnailUrl }} style={styles.thumbnail} />
        <View style={styles.videoInfo}>
          <ProfileAvatar
            username={item.user?.username || ""}
            profilePicture={item.user?.profilePicture || null}
            size={20}
            updatedAt={item.updatedAt}
          />
          {/* Display username instead of video title */}
          <Text
            style={[styles.videoTitle, { color: isDark ? "#fff" : "#000" }]}
            numberOfLines={1}
          >
            {item.user?.username || "Unknown User"}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  // Skeleton item renderer
  const renderSkeletonItem = () => (
    <View style={styles.videoItem}>
      <WatchVideoSkeleton />
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: isDark ? "#000" : "#fff" }]}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Feather
            name="arrow-left"
            size={24}
            color={isDark ? "#fff" : "#000"}
          />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: isDark ? "#fff" : "#000" }]}>
          Videos
        </Text>
      </View>

      {/* Show error message if there's an error */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: isDark ? "#fff" : "#000" }]}>
            Failed to load videos. Pull to refresh.
          </Text>
        </View>
      )}

      {/* Conditionally render Skeleton or actual data */}
      {isLoading ? (
        <FlatList
          data={[...Array(6)]} // Render 6 skeleton items
          renderItem={renderSkeletonItem}
          keyExtractor={(_, index) => `skeleton-${index}`}
          numColumns={COLUMN_COUNT}
          contentContainerStyle={styles.gridContainer}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <FlatList
          data={videoPosts}
          renderItem={renderItem}
          keyExtractor={(item) => item._id}
          numColumns={COLUMN_COUNT}
          contentContainerStyle={styles.gridContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={false} // React Query handles the refreshing state
              onRefresh={refetch}
              tintColor={isDark ? "#fff" : "#000"}
            />
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(150, 150, 150, 0.2)",
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Roobert-Medium",
  },
  errorContainer: {
    padding: 16,
    alignItems: "center",
  },
  errorText: {
    fontSize: 14,
    fontFamily: "Roobert",
    textAlign: "center",
  },
  gridContainer: {
    padding: SPACING,
  },
  videoItem: {
    width: ITEM_WIDTH,
    marginHorizontal: SPACING / 2,
    marginBottom: SPACING * 1.5,
  },
  thumbnail: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 8,
    backgroundColor: "#2a2a2a",
  },
  videoInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  videoTitle: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Roobert",
  },
});

export default VideoGridScreen;

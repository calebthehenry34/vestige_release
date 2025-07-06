import { Feather } from "@expo/vector-icons";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../../../../context/AuthContext";
import { useTheme } from "../../../../context/ThemeContext";
import { useStories } from "../../../../hooks/useStories";
import EmptyStoryTile from "../StoryTile/EmptyStoryTile";
import StoryTile from "../StoryTile/StoryTile";
import StoryTileSkeleton from "../StoryTile/StoryTileSkeleton";

interface StoryListProps {
  onError?: (error: Error) => void;
  refreshTrigger?: number;
}

const StoryList: React.FC<StoryListProps> = ({
  onError,
  refreshTrigger = 0,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();

  const { stories, isLoading, error, refresh } = useStories();

  // React to refreshTrigger changes
  // React.useEffect(() => {
  //   if (refreshTrigger > 0) {
  //     refresh();
  //   }
  // }, [refreshTrigger, refresh]);

  // Handle error callback
  React.useEffect(() => {
    if (error && onError) {
      onError(new Error(error));
    }
  }, [error, onError]);

  // Show skeleton loader only during initial loading
  if (isLoading && stories.length === 0) {
    return (
      <View style={styles.container}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          scrollEnabled={false}
        >
          {[...Array(5)].map((_, index) => (
            <StoryTileSkeleton key={`story-skeleton-${index}`} />
          ))}
        </ScrollView>
      </View>
    );
  }

  // Show error only if loading failed and we have no stories to show
  if (error && stories.length === 0) {
    return (
      <View style={styles.errorContainer}>
        <Feather name="alert-circle" size={20} color={theme.text} />
        <Text style={[styles.errorText, { color: theme.text }]}>
          Unable to load stories
        </Text>
        <TouchableOpacity style={styles.retryButton} onPress={refresh}>
          <Text style={[styles.retryText, { color: theme.text }]}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Render the list
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Current User Tile (Create or View) */}
        {user &&
          (() => {
            const currentUserStoryGroup = stories.find(
              (group) => group.user?.username === user.username
            );

            if (
              currentUserStoryGroup &&
              currentUserStoryGroup.stories.length > 0
            ) {
              // User has stories, show their tile first
              return (
                <StoryTile
                  key={`current-user-${currentUserStoryGroup._id}`}
                  story={currentUserStoryGroup}
                />
              );
            } else {
              // User has no stories, show the "Add Story" tile
              return (
                <EmptyStoryTile
                  key={`empty-story-tile-${user.id}`}
                  user={{
                    _id: user.id,
                    username: user.username,
                    profilePicture: user.profilePicture || null,
                  }}
                />
              );
            }
          })()}

        {/* Other users' story tiles */}
        {stories
          .filter((group) => user && group.user?.username !== user.username)
          .map((group) => (
            <StoryTile
              key={`${group._id}-${group.user?.username || group.user._id}-${
                group.hasUnviewed
              }`}
              story={group}
            />
          ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 160,
  },
  scrollContent: {
    paddingLeft: 10,
    paddingRight: 16,
    alignItems: "center",
  },
  errorContainer: {
    height: 160,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    paddingHorizontal: 16,
  },
  errorText: {
    fontFamily: "Roobert-Medium",
    fontSize: 14,
    marginLeft: 8,
  },
  retryButton: {
    marginLeft: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    backgroundColor: "rgba(174, 37, 227, 0.15)",
  },
  retryText: {
    fontFamily: "Roobert-Medium",
    fontSize: 14,
  },
});

export default StoryList;

import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  // Removed ActivityIndicator
} from 'react-native';
import { StoryGroup } from '../../../../types/story';
import StoryTile from '../StoryTile/StoryTile';
import StoryTileSkeleton from '../StoryTile/StoryTileSkeleton'; // Corrected import path
import EmptyStoryTile from '../StoryTile/EmptyStoryTile';
import storyService from '../../../../services/storyService';
import { storyPreloadingService } from '../../../../services/storyPreloadingService'; // Import preloading service
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../../context/ThemeContext';
import { useAuth } from '../../../../context/AuthContext';
import { useNavigation, useFocusEffect } from '@react-navigation/native'; // Import useFocusEffect
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../../types/navigation';

interface StoryListProps {
  onError?: (error: Error) => void;
  refreshTrigger?: number;
}

const StoryList: React.FC<StoryListProps> = ({
  onError,
  refreshTrigger = 0
}) => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const [stories, setStories] = useState<StoryGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const isInitialLoad = useRef(true); // Ref to track initial load
  const { themeMode, theme } = useTheme(); // Destructure themeMode and theme object
  const { user } = useAuth();
  const isDark = themeMode === 'dark'; // Use themeMode for comparison
  const lastFetchRef = useRef<number>(0);
  const storiesHashRef = useRef<string>('');
  const FETCH_COOLDOWN = 10000; // 10 seconds minimum between fetches

  const calculateStoriesHash = (storiesArray: StoryGroup[]): string => {
    // Simple hash based on user IDs and story counts
    return storiesArray.map(group => `${group._id}-${group.stories.length}`).join(',');
  };

  const fetchStories = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastFetchRef.current < FETCH_COOLDOWN) {
      console.log('[StoryList] Skipping fetch due to cooldown');
      return;
    }

    // Only set loading true on the very first run
    if (isInitialLoad.current) {
      console.log('[StoryList] Initial load, setting loading true.');
      setIsLoading(true);
    } else {
      console.log('[StoryList] Background refresh, skipping setIsLoading(true)');
    }
    setError(null);

    try {
      let storyGroups: StoryGroup[] | null = null;

      // 1. Try loading from cache first (unless forced refresh)
      if (!force) {
        storyGroups = await storyPreloadingService.getCachedStoryFeed();
        if (storyGroups) {
          console.log('[StoryList] Loaded stories from cache.');
        }
      }

      // 2. If cache is empty, expired, or force refresh, fetch from API
      if (!storyGroups) {
        console.log('[StoryList] Fetching stories from API...');
        storyGroups = await storyService.getFeedStories();
        console.log('[StoryList] Fetched stories from API:', {
          count: storyGroups?.length || 0,
          firstUser: storyGroups?.[0]?.user?.username || 'none'
        });
        // Cache the newly fetched data (preload service handles caching)
        // We call preload again which also caches the data
        await storyPreloadingService.preloadStoryFeed();
      }

      // Ensure storyGroups is an array
      const validStoryGroups = storyGroups || [];

      // NOTE: Client-side filtering for Sixes removed as Story type lacks necessary fields (e.g., hashtags, duration).
      // Proper separation requires backend API changes to storyService.getFeedStories.

      // Check if stories have actually changed before updating state
      const newStoriesHash = calculateStoriesHash(validStoryGroups);
      if (newStoriesHash !== storiesHashRef.current) {
        console.log('[StoryList] Stories content has changed, updating UI');
        setStories(validStoryGroups);
        storiesHashRef.current = newStoriesHash;
      } else {
        console.log('[StoryList] Stories haven\'t changed, preserving UI');
      }

      lastFetchRef.current = now;
    } catch (err) {
      console.error('[StoryList] Failed to fetch stories:', err);
      const fetchError = err instanceof Error ? err : new Error('Failed to fetch stories');
      setError(fetchError);
      if (onError) {
        onError(fetchError);
      }
      // Clear local state on error? Maybe keep stale data? For now, keep stale.
      // setStories([]);
      // storiesHashRef.current = '';
    } finally {
      setIsLoading(false);
      // Mark initial load as complete after the first successful fetch/finally block
      if (isInitialLoad.current) {
        isInitialLoad.current = false;
      }
    }
  }, [onError]); // Removed stories.length dependency

  // // Fetch stories when the screen comes into focus (Temporarily commented out)
  // useFocusEffect(
  //   useCallback(() => {
  //     console.log('[StoryList] Screen focused, fetching stories (no force).');
  //     fetchStories(false); // Fetch but respect cooldown
  //   }, [fetchStories])
  // );

  // React to refreshTrigger changes
  useEffect(() => {
    if (refreshTrigger > 0 && refreshTrigger !== lastFetchRef.current) {
      console.log('[StoryList] Refresh triggered:', refreshTrigger);
      fetchStories(true); // Force fetch on explicit refresh trigger
    }
  }, [refreshTrigger, fetchStories]);


  // Show skeleton loader only if truly loading initial data
  if (isLoading && stories.length === 0) {
    // Wrap skeleton ScrollView in the container View to enforce height
    return (
      <View style={styles.container}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          // No explicit style needed here, parent View enforces height
          contentContainerStyle={styles.scrollContent}
          scrollEnabled={false} // Disable scroll for skeleton
        >
          {/* Render a few skeletons */}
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
        <Feather name="alert-circle" size={20} color={theme.text} /> {/* Corrected: Access directly */}
        <Text style={[styles.errorText, { color: theme.text }]}> {/* Corrected: Access directly */}
          Unable to load stories
        </Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => fetchStories(true)} // Force fetch on retry
        >
          <Text style={[styles.retryText, { color: theme.text }]}> {/* Corrected: Access directly */}
            Retry
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Render the list (even if empty after initial load/error)
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Current User Tile (Create or View) */}
        {user && (() => {
          // Compare using username as a proxy for user identity
          const currentUserStoryGroup = stories.find(
            group => group.user?.username === user.username
          );

          if (currentUserStoryGroup && currentUserStoryGroup.stories.length > 0) {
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
                // No onPress handler - tile is not interactive when empty
                user={{
                  _id: user.id,
                  username: user.username,
                  profilePicture: user.profilePicture || null
                }}
              />
            );
          }
        })()}

        {/* Other users' story tiles */}
        {stories
          // Filter using username
          .filter(group => user && group.user?.username !== user.username) // Exclude current user by username
          .map((group) => (
            <StoryTile
              // Use username in key if available for better stability on potential ID issues
              key={`${group._id}-${group.user?.username || group.user._id}-${group.hasUnviewed}`}
              story={group}
            />
          ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    // Remove marginVertical: 10 - Let parent control vertical spacing
    height: 160, // Keep height consistent
  },
  scrollContent: {
    paddingLeft: 10,
    paddingRight: 16,
    alignItems: 'center', // Vertically align items in the scrollview
  },
  // Removed loaderContainer style
  errorContainer: {
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: 16,
  },
  errorText: {
    fontFamily: 'Roobert-Medium',
    fontSize: 14,
    marginLeft: 8,
  },
  retryButton: {
    marginLeft: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(174, 37, 227, 0.15)',
  },
  retryText: {
    fontFamily: 'Roobert-Medium',
    fontSize: 14,
  },
  // Removed createStoryButton style as it's handled by EmptyStoryTile now
});

export default StoryList;

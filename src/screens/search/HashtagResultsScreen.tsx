import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Image,
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { useTheme } from '../../context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../types/navigation';
import { RouteProp } from '@react-navigation/native';
import { Post as PostType } from '../../types/post';
import { getMediaUrl } from '../../utils/imageUtils';
import { postService } from '../../services/postService';
import hashtagService from '../../services/hashtagService';
import { router } from 'expo-router';

type HashtagResultsScreenNavigationProp = NativeStackNavigationProp<
  MainStackParamList,
  'HashtagResults'
>;

type HashtagResultsScreenRouteProp = RouteProp<
  MainStackParamList,
  'HashtagResults'
>;

type HashtagResultsScreenProps = {
  navigation: HashtagResultsScreenNavigationProp;
  route: HashtagResultsScreenRouteProp;
};

const { width } = Dimensions.get('window');
const GRID_SPACING = 8;
const COLUMN_COUNT = 3;
const ITEM_SIZE = (width - (COLUMN_COUNT + 1) * GRID_SPACING) / COLUMN_COUNT;

const HashtagResultsScreen = ({
  navigation,
  route,
}: HashtagResultsScreenProps) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const insets = useSafeAreaInsets();
  const { tag } = route.params;

  const [posts, setPosts] = useState<PostType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [allHashtagPosts, setAllHashtagPosts] = useState<PostType[]>([]);

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      console.log(
        `[HashtagResultsScreen] Searching for all posts with hashtag: #${tag}`
      );

      // Fetch both trending and recent posts
      let trendingPosts: PostType[] = [];
      let recentPosts: PostType[] = [];

      try {
        // Get trending posts for this hashtag
        const trendingResponse = await postService.getTrendingPostsByHashtag(
          tag,
          1
        );
        if (trendingResponse && trendingResponse.posts) {
          trendingPosts = trendingResponse.posts;
          console.log(
            `[HashtagResultsScreen] Found ${trendingPosts.length} trending posts with #${tag}`
          );
        }

        // Get recent posts for this hashtag
        const recentResponse = await postService.getRecentPostsByHashtag(
          tag,
          1
        );
        if (recentResponse && recentResponse.posts) {
          recentPosts = recentResponse.posts;
          console.log(
            `[HashtagResultsScreen] Found ${recentPosts.length} recent posts with #${tag}`
          );
        }
      } catch (err) {
        console.error(
          `[HashtagResultsScreen] Error fetching hashtag posts:`,
          err
        );
        throw new Error('Failed to fetch posts with this hashtag');
      }

      // Combine posts and remove duplicates (based on post ID)
      const combinedPosts = [...trendingPosts];

      // Add recent posts that aren't already in trending posts
      recentPosts.forEach((recentPost) => {
        if (!combinedPosts.some((post) => post._id === recentPost._id)) {
          combinedPosts.push(recentPost);
        }
      });

      console.log(
        `[HashtagResultsScreen] Combined ${combinedPosts.length} unique posts with #${tag}`
      );

      // Update state with all posts
      setPosts(combinedPosts);
      setAllHashtagPosts(combinedPosts);

      // Track analytics event
      console.log(
        `[HashtagResultsScreen] Viewed all hashtag results for #${tag}`
      );
    } catch (err) {
      console.error('Error fetching hashtag posts:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch posts');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tag]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchPosts();
  };

  const handlePostPress = (post: PostType) => {
    router.push({
      pathname: '/post',
      params: {
        postId: post._id,
      },
    });
    // navigation.navigate('Post', { postId: post._id });
  };

  const getPostMediaUrl = (post: PostType): string | null => {
    // For legacy posts with mediaItems array
    if (post.mediaItems?.[0]?.variants?.medium?.urls?.jpeg) {
      return getMediaUrl(post.mediaItems[0].variants.medium.urls.jpeg);
    }

    // For media type posts
    if (post.content?.type === 'media') {
      const mediaPost = post.content as any;
      if (mediaPost.mediaItems?.[0]?.variants?.medium?.urls?.jpeg) {
        return getMediaUrl(mediaPost.mediaItems[0].variants.medium.urls.jpeg);
      }
    }

    return null;
  };

  const renderItem = ({ item }: { item: PostType }) => {
    const mediaUrl = getPostMediaUrl(item);

    // Post has media (image)
    if (mediaUrl) {
      return (
        <TouchableOpacity
          style={[
            styles.gridItem,
            { backgroundColor: isDark ? '#1E1E1E' : '#F0F0F0' },
          ]}
          onPress={() => handlePostPress(item)}
        >
          <Image
            source={{ uri: mediaUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        </TouchableOpacity>
      );
    }

    // Text-only post - create a preview with background
    const caption = item.caption || '';
    const displayText =
      caption.substring(0, 50) + (caption.length > 50 ? '...' : '');

    return (
      <TouchableOpacity
        style={[
          styles.gridItem,
          { backgroundColor: isDark ? '#1E1E1E' : '#F0F0F0' },
        ]}
        onPress={() => handlePostPress(item)}
      >
        <View
          style={[
            styles.textPostPreview,
            { backgroundColor: isDark ? '#2C2C2C' : '#E8E8E8' },
          ]}
        >
          <Text
            style={[
              styles.textPostContent,
              { color: isDark ? '#FFFFFF' : '#000000' },
            ]}
            numberOfLines={4}
          >
            {displayText}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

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
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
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
          #{tag}
        </Text>
      </View>

      <View
        style={[
          styles.headingContainer,
          { borderBottomColor: isDark ? '#33333333' : '#EEEEEE' },
        ]}
      >
        <Text
          style={[
            styles.allPostsHeading,
            { color: isDark ? '#FFFFFF' : '#000000' },
          ]}
        ></Text>
      </View>

      {loading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0F62FE" />
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchPosts}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={posts}
          renderItem={renderItem}
          keyExtractor={(item) => item._id}
          numColumns={COLUMN_COUNT}
          contentContainerStyle={styles.gridContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={isDark ? '#FFFFFF' : '#000000'}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text
                style={[
                  styles.emptyText,
                  { color: isDark ? '#FFFFFF' : '#000000' },
                ]}
              >
                No posts found with #{tag}
              </Text>
              <Text
                style={[
                  styles.emptySubtext,
                  { color: isDark ? '#FFFFFF80' : '#00000080' },
                ]}
              >
                Try another hashtag or check back later
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor set dynamically
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    // borderBottomColor set dynamically
  },
  headingContainer: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    // borderBottomColor set dynamically
    marginBottom: 8,
  },
  allPostsHeading: {
    fontSize: 14,
    fontFamily: 'Roobert-Medium',
    letterSpacing: 0.5,
    // color set dynamically
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    fontFamily: 'Roobert-Medium',
    // color set dynamically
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
    // backgroundColor set dynamically
  },
  image: {
    width: '100%',
    height: '100%',
  },
  textPostPreview: {
    width: '100%',
    height: '100%',
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
    // backgroundColor set dynamically
  },
  textPostContent: {
    fontSize: 14,
    textAlign: 'center',
    // color set dynamically
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  errorText: {
    color: '#FF4444',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#0F62FE',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    height: 200,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
    // color set dynamically
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
    // color set dynamically
  },
});

export default HashtagResultsScreen;

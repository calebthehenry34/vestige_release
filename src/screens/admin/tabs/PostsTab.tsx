import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import adminService from '../../../services/adminService';

interface Post {
  _id: string;
  caption: string;
  media: string[];
  createdAt: string;
  user: {
    _id: string;
    username: string;
    profilePicture?: string;
  };
  likes: number;
  comments: number;
  isHidden: boolean;
}

interface PostsResponse {
  posts: Post[];
  currentPage: number;
  totalPages: number;
  totalPosts: number;
}

// Accept colors as props rather than using ThemeContext
interface PostsTabProps {
  colors: any;
}

const PostsTab: React.FC<PostsTabProps> = ({ colors }) => {
  const [postsData, setPostsData] = useState<PostsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchPosts(1);
  }, []);
  console.log('postsData', postsData);
  const fetchPosts = async (pageNum: number) => {
    try {
      setIsLoading(pageNum === 1);
      setError(null);

      // Fetch real posts data from the backend API
      const data = await adminService.getPosts(pageNum);

      if (pageNum === 1) {
        setPostsData(data);
      } else {
        setPostsData((prev) =>
          prev
            ? {
                ...data,
                posts: [...prev.posts, ...data.posts],
              }
            : data
        );
      }

      setPage(pageNum);
      setIsLoading(false);
    } catch (err: any) {
      setIsLoading(false);
      setError(err.message || 'Failed to fetch posts');
      console.error('Posts fetch error:', err);
    }
  };

  const loadMorePosts = () => {
    if (isLoadingMore || !postsData || page >= postsData.totalPages) return;

    setIsLoadingMore(true);
    fetchPosts(page + 1).finally(() => setIsLoadingMore(false));
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchPosts(1);
    } catch (err) {
      // Error is already handled in fetchPosts
    }
    setIsRefreshing(false);
  };

  const handleDeletePost = (post: Post) => {
    Alert.alert(
      'Delete Post',
      `Are you sure you want to delete this post by ${post.user.username}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminService.deletePost(post._id);

              // Update local state after API confirmation
              setPostsData((prev) => {
                if (!prev) return null;
                return {
                  ...prev,
                  posts: prev.posts.filter((p) => p._id !== post._id),
                  totalPosts: prev.totalPosts - 1,
                };
              });

              Alert.alert('Success', 'Post has been deleted.');
            } catch (err: any) {
              Alert.alert('Error', `Failed to delete post: ${err.message}`);
            }
          },
        },
      ]
    );
  };

  const renderPostItem = ({ item }: { item: Post }) => (
    <View
      style={[
        styles.postItem,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.postHeader}>
        <View style={styles.userInfo}>
          {item.user.profilePicture ? (
            <Image
              source={{ uri: item.user.profilePicture }}
              style={styles.avatar}
            />
          ) : (
            <View
              style={[
                styles.placeholderAvatar,
                { backgroundColor: colors.primary + '60' },
              ]}
            >
              <Text style={[styles.placeholderText, { color: colors.text }]}>
                {item.user.username.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <Text style={[styles.username, { color: colors.text }]}>
            {item.user.username}
          </Text>
        </View>
        <Text style={[styles.postDate, { color: colors.secondary }]}>
          {new Date(item.createdAt).toLocaleDateString()}
        </Text>
      </View>

      <View style={styles.postContent}>
        {item.media && item.media.length > 0 && (
          <View style={styles.mediaPreview}>
            <Image
              source={{ uri: item.media[0] }}
              style={styles.mediaImage}
              resizeMode="cover"
            />
            {item.media.length > 1 && (
              <View
                style={[
                  styles.mediaCounter,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Text style={styles.mediaCounterText}>
                  +{item.media.length - 1}
                </Text>
              </View>
            )}
          </View>
        )}

        <Text
          style={[styles.caption, { color: colors.text }]}
          numberOfLines={3}
        >
          {item.caption || 'No caption'}
        </Text>
      </View>

      <View style={styles.postStats}>
        <View style={styles.statItem}>
          <Ionicons name="heart" size={16} color={colors.danger} />
          <Text style={[styles.statText, { color: colors.text }]}>
            {item.likes}
          </Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="chatbubble" size={16} color={colors.primary} />
          <Text style={[styles.statText, { color: colors.text }]}>
            {item.comments?.length || 0}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.deleteButton, { backgroundColor: colors.danger + '20' }]}
        onPress={() => handleDeletePost(item)}
      >
        <Ionicons name="trash" size={20} color={colors.danger} />
        <Text style={[styles.deleteButtonText, { color: colors.danger }]}>
          Delete Post
        </Text>
      </TouchableOpacity>
    </View>
  );

  if (isLoading && !isRefreshing) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.danger }]}>
          Error: {error}
        </Text>
        <Text
          style={[styles.refreshText, { color: colors.primary }]}
          onPress={() => fetchPosts(1)}
        >
          Tap to retry
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {postsData && (
        <FlatList
          data={postsData.posts}
          renderItem={renderPostItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          onEndReached={loadMorePosts}
          onEndReachedThreshold={0.2}
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <Text style={[styles.listHeaderText, { color: colors.text }]}>
                Total Posts: {postsData.totalPosts}
              </Text>
            </View>
          }
          ListFooterComponent={
            isLoadingMore ? (
              <ActivityIndicator
                size="small"
                color={colors.primary}
                style={styles.loadingMore}
              />
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons
                name="images-outline"
                size={48}
                color={colors.secondary}
              />
              <Text style={[styles.emptyText, { color: colors.text }]}>
                No posts found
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
  },
  list: {
    padding: 16,
  },
  listHeader: {
    marginBottom: 16,
  },
  listHeaderText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  postItem: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 16,
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 8,
  },
  placeholderAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  placeholderText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  username: {
    fontSize: 14,
    fontWeight: '500',
  },
  postDate: {
    fontSize: 12,
  },
  postContent: {
    marginBottom: 12,
  },
  mediaPreview: {
    position: 'relative',
    height: 120,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 8,
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  mediaCounter: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  mediaCounterText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
  },
  postStats: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  statText: {
    marginLeft: 4,
    fontSize: 14,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    borderRadius: 6,
  },
  deleteButtonText: {
    marginLeft: 6,
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
  },
  errorText: {
    margin: 20,
    fontSize: 16,
    textAlign: 'center',
  },
  refreshText: {
    fontSize: 16,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
  loadingMore: {
    paddingVertical: 20,
  },
});

export default PostsTab;

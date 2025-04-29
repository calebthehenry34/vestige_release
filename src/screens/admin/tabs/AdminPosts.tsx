import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  Image,
  TextInput,
  Alert,
} from 'react-native';
import { useTheme } from '../../../context/ThemeContext';
import adminService from '../../../services/adminService';
import { format } from 'date-fns';
import { Menu, IconButton, Dialog, Portal, Button } from 'react-native-paper';

interface Post {
  _id: string;
  user: {
    username: string;
    _id: string;
  } | null;
  caption: string;
  mediaItems: Array<{
    type: string;
    variants: {
      medium: {
        urls: {
          jpeg: string;
        };
      };
    };
  }>;
  createdAt: string;
  reported: boolean;
  reportCount?: number;
}

const AdminPosts: React.FC = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'reports'>('date');
  const [menuVisible, setMenuVisible] = useState<string | null>(null);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [selectedPost, setSelectedPost] = useState<string | null>(null);
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';

  const fetchPosts = async (showRefreshing = false) => {
    if (showRefreshing) {
      setRefreshing(true);
    }
    try {
      setError(null);
      const response = await adminService.getPosts();
      setPosts(response.posts);
      filterAndSortPosts(response.posts, searchQuery, sortBy);
    } catch (err) {
      console.error('Error fetching posts:', err);
      setError('Failed to load posts. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const filterAndSortPosts = (
    postList: Post[],
    query: string,
    sort: string
  ) => {
    let filtered = postList.filter((post) => {
      const caption = post.caption?.toLowerCase() || '';
      const username = post.user?.username?.toLowerCase() || 'deleted user';
      const searchTerm = query.toLowerCase();
      return caption.includes(searchTerm) || username.includes(searchTerm);
    });

    if (sort === 'date') {
      filtered.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else if (sort === 'reports') {
      filtered.sort((a, b) => (b.reportCount || 0) - (a.reportCount || 0));
    }

    setFilteredPosts(filtered);
  };

  useEffect(() => {
    filterAndSortPosts(posts, searchQuery, sortBy);
  }, [searchQuery, sortBy, posts]);

  const handleRefresh = () => {
    fetchPosts(true);
  };

  const confirmDelete = (postId: string) => {
    setSelectedPost(postId);
    setDeleteDialogVisible(true);
    setMenuVisible(null);
  };

  const handleDeletePost = async () => {
    if (!selectedPost) return;

    try {
      await adminService.deletePost(selectedPost);
      setPosts((current) =>
        current.filter((post) => post._id !== selectedPost)
      );
      Alert.alert('Success', 'Post has been deleted');
    } catch (err) {
      console.error('Error deleting post:', err);
      Alert.alert('Error', 'Failed to delete post. Please try again.');
    } finally {
      setDeleteDialogVisible(false);
      setSelectedPost(null);
    }
  };

  const renderPost = ({ item: post }: { item: Post }) => (
    <View
      style={[
        styles.postCard,
        { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' },
      ]}
    >
      <View style={styles.postHeader}>
        <View>
          <Text
            style={[styles.username, { color: isDark ? '#FFFFFF' : '#000000' }]}
          >
            {post.user?.username || 'Deleted User'}
          </Text>
          <Text
            style={[styles.date, { color: isDark ? '#A1A1AA' : '#71717A' }]}
          >
            {format(new Date(post.createdAt), 'MMM d, yyyy')}
          </Text>
        </View>

        <View style={styles.headerRight}>
          {post.reported && (
            <View style={styles.reportBadge}>
              <Text style={styles.reportText}>
                {post.reportCount || 0} Report
                {post.reportCount !== 1 ? 's' : ''}
              </Text>
            </View>
          )}

          <Menu
            visible={menuVisible === post._id}
            onDismiss={() => setMenuVisible(null)}
            anchor={
              <IconButton
                icon="dots-vertical"
                size={24}
                onPress={() => setMenuVisible(post._id)}
                iconColor={isDark ? '#FFFFFF' : '#000000'}
              />
            }
          >
            <Menu.Item
              onPress={() => confirmDelete(post._id)}
              title="Delete Post"
              leadingIcon="delete"
            />
            <Menu.Item
              onPress={() => {
                // TODO: Implement hide post functionality
                setMenuVisible(null);
              }}
              title="Hide Post"
              leadingIcon="eye-off"
            />
            <Menu.Item
              onPress={() => {
                // TODO: Implement flag post functionality
                setMenuVisible(null);
              }}
              title="Flag Post"
              leadingIcon="flag"
            />
          </Menu>
        </View>
      </View>

      {post.mediaItems?.[0]?.variants?.medium?.urls?.jpeg && (
        <Image
          source={{ uri: post.mediaItems[0].variants.medium.urls.jpeg }}
          style={styles.postImage}
          resizeMode="cover"
        />
      )}

      <Text
        style={[styles.caption, { color: isDark ? '#FFFFFF' : '#000000' }]}
        numberOfLines={3}
      >
        {post.caption}
      </Text>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <TextInput
        style={[
          styles.searchInput,
          {
            backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
            color: isDark ? '#FFFFFF' : '#000000',
          },
        ]}
        placeholder="Search posts..."
        placeholderTextColor={isDark ? '#A1A1AA' : '#71717A'}
        value={searchQuery}
        onChangeText={setSearchQuery}
      />
      <Menu
        visible={menuVisible === 'sort'}
        onDismiss={() => setMenuVisible(null)}
        anchor={
          <IconButton
            icon="sort"
            size={24}
            onPress={() => setMenuVisible('sort')}
            iconColor={isDark ? '#FFFFFF' : '#000000'}
          />
        }
      >
        <Menu.Item
          onPress={() => {
            setSortBy('date');
            setMenuVisible(null);
          }}
          title="Sort by Date"
        />
        <Menu.Item
          onPress={() => {
            setSortBy('reports');
            setMenuVisible(null);
          }}
          title="Sort by Reports"
        />
      </Menu>
    </View>
  );

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
        ]}
      >
        <ActivityIndicator
          size="large"
          color={isDark ? '#FFFFFF' : '#000000'}
        />
      </View>
    );
  }

  if (error) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
        ]}
      >
        <Text style={[styles.errorText, { color: '#FF4444' }]}>{error}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            setLoading(true);
            fetchPosts();
          }}
        >
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
      ]}
    >
      {renderHeader()}
      <FlatList
        data={filteredPosts}
        renderItem={renderPost}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={isDark ? '#FFFFFF' : '#000000'}
          />
        }
        ListEmptyComponent={
          <View style={styles.centerContent}>
            <Text
              style={[
                styles.emptyText,
                { color: isDark ? '#A1A1AA' : '#71717A' },
              ]}
            >
              No posts found
            </Text>
          </View>
        }
      />

      <Portal>
        <Dialog
          visible={deleteDialogVisible}
          onDismiss={() => setDeleteDialogVisible(false)}
        >
          <Dialog.Title>Delete Post</Dialog.Title>
          <Dialog.Content>
            <Text>
              Are you sure you want to delete this post? This action cannot be
              undone.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteDialogVisible(false)}>
              Cancel
            </Button>
            <Button onPress={handleDeletePost} textColor="#FF4444">
              Delete
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  searchInput: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    paddingHorizontal: 16,
    marginRight: 8,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
  },
  postCard: {
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: 'hidden',
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 16,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  date: {
    fontSize: 12,
  },
  reportBadge: {
    backgroundColor: '#FF4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 8,
  },
  reportText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  postImage: {
    width: '100%',
    height: 300,
    backgroundColor: '#f0f0f0',
  },
  caption: {
    padding: 16,
    fontSize: 14,
    lineHeight: 20,
  },
  errorText: {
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
  emptyText: {
    fontSize: 16,
  },
});

export default AdminPosts;

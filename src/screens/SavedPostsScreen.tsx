import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import GridSkeletonLoader from '../components/Post/GridSkeletonLoader';
import { Icon } from '@rneui/themed';
import { useNavigation } from '@react-navigation/native';
import { MainStackNavigationProp } from '../types/navigation';
import { useTheme } from '../context/ThemeContext';
import { Post as PostType } from '../types/post';
import postService from '../services/postService';
import GridPostPreview from './profile/components/GridPostPreview';
import { router } from 'expo-router';

const { width } = Dimensions.get('window');
const GRID_SPACING = 8;
const NUM_COLUMNS = 2;

const SavedPostsScreen: React.FC = () => {
  const navigation = useNavigation<MainStackNavigationProp<'TabNavigator'>>();
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';

  const [savedPosts, setSavedPosts] = useState<PostType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSavedPosts = useCallback(async (pageNum = 1, refresh = false) => {
    try {
      if (refresh) {
        setPage(1);
        pageNum = 1;
      }

      setError(null);

      const response = await postService.getSavedPosts(pageNum);

      if (response && response.posts) {
        if (refresh || pageNum === 1) {
          setSavedPosts(response.posts);
        } else {
          setSavedPosts((prev) => [...prev, ...response.posts]);
        }

        setHasMorePages(pageNum < response.totalPages);
      } else {
        setHasMorePages(false);
      }
    } catch (error: any) {
      console.error('Failed to fetch saved posts:', error);
      setError(error.message || 'Failed to load saved posts');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchSavedPosts();
  }, [fetchSavedPosts]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchSavedPosts(1, true);
  }, [fetchSavedPosts]);

  const loadMorePosts = useCallback(() => {
    if (!loading && hasMorePages) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchSavedPosts(nextPage);
    }
  }, [loading, hasMorePages, page, fetchSavedPosts]);

  const renderEmptyState = () => {
    if (loading) {
      return (
        <View style={styles.emptyContainer}>
          <GridSkeletonLoader count={6} />
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.emptyContainer}>
          <Icon
            name="alert-circle-outline"
            type="material-community"
            size={50}
            color="#ff4444"
          />
          <Text style={styles.emptyText}>{error}</Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Icon
          name="bookmark-outline"
          type="material-community"
          size={50}
          color="#ae52e4"
        />
        <Text style={styles.emptyText}>No saved posts yet</Text>
        <Text style={styles.emptySubtext}>
          Tap the bookmark icon on posts to save them for later
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDark ? '#000000' : '#ffffff' },
      ]}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon
            name="arrow-left"
            type="material-community"
            size={24}
            color={isDark ? '#ffffff' : '#000000'}
          />
        </TouchableOpacity>
        <Text
          style={[
            styles.headerTitle,
            { color: isDark ? '#ffffff' : '#000000' },
          ]}
        >
          Saved Posts
        </Text>
        <View style={styles.rightPlaceholder} />
      </View>

      <FlatList
        data={savedPosts}
        renderItem={({ item }) => (
          <GridPostPreview
            post={item}
            onPress={() =>
              router.push({ pathname: '/post', params: { postId: item._id } })
            }
            // onPress={() => navigation.navigate('Post', { postId: item._id })}
          />
        )}
        keyExtractor={(item) => item._id}
        numColumns={NUM_COLUMNS}
        contentContainerStyle={[
          styles.gridContainer,
          savedPosts.length === 0 && styles.emptyListContainer,
        ]}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#ae52e4"
          />
        }
        onEndReached={loadMorePosts}
        onEndReachedThreshold={0.3}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222222',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontFamily: 'Roobert-Medium',
    fontSize: 20,
    color: '#ffffff',
  },
  rightPlaceholder: {
    width: 40,
  },
  gridContainer: {
    padding: GRID_SPACING,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  emptyListContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    minHeight: 300,
  },
  emptyText: {
    fontFamily: 'Roobert-Medium',
    fontSize: 18,
    color: '#ffffff',
    marginTop: 20,
  },
  emptySubtext: {
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    color: '#888888',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default SavedPostsScreen;

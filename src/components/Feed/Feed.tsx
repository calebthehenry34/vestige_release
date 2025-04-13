import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  ActivityIndicator,
  StyleSheet,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Dimensions,
  Animated,
  Alert
} from 'react-native';

const SCREEN_WIDTH = Dimensions.get('window').width;
import { useNavigation, useRoute, NavigationProp } from '@react-navigation/native';
import { Post } from '../Post/Post';
import { Post as PostType, MediaItem } from '../../types/post';
import postService from '../../services/postService';
import { RootStackParamList } from '../../types/navigation';
import { useScroll } from '../../context/ScrollContext';

interface FeedProps {
  onRefreshNeeded?: (callback: () => Promise<void>) => void;
}

const Feed: React.FC<FeedProps> = ({ onRefreshNeeded }) => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { setIsNavbarVisible } = useScroll();

  const postAnimations = useRef<{ [key: string]: Animated.Value }>({});

  const handleDelete = useCallback(async (postId: string) => {
    try {
      // Create animation value if it doesn't exist
      if (!postAnimations.current[postId]) {
        postAnimations.current[postId] = new Animated.Value(1);
      }

      // Start fade out animation
      Animated.timing(postAnimations.current[postId], {
        toValue: 0,
        duration: 300,
        useNativeDriver: true
      }).start(async () => {
        try {
          await postService.deletePost(postId);
          setPosts(prevPosts => prevPosts.filter(post => post._id !== postId));
          // Clean up animation value
          delete postAnimations.current[postId];
        } catch (error) {
          // If deletion fails, fade back in
          Animated.timing(postAnimations.current[postId], {
            toValue: 1,
            duration: 300,
            useNativeDriver: true
          }).start();
          console.error('Failed to delete post:', error);
          Alert.alert('Error', 'Failed to delete post');
        }
      });
    } catch (error) {
      console.error('Failed to start animation:', error);
      Alert.alert('Error', 'Failed to delete post');
    }
  }, []);

  const getPostAnimation = useCallback((postId: string) => {
    if (!postAnimations.current[postId]) {
      postAnimations.current[postId] = new Animated.Value(1);
    }
    return postAnimations.current[postId];
  }, []);

  const getMediaHeight = (media: MediaItem) => {
    const containerWidth = SCREEN_WIDTH - 32;
    switch (media.aspectRatio) {
      case '16:9':
        return containerWidth * (9/16);
      case '9:16':
        return containerWidth * (16/9);
      case '4:5':
        return containerWidth * (5/4);
      default:
        return containerWidth; // 1:1 as fallback
    }
  };

  const getItemLayout = useCallback((data: ArrayLike<PostType> | null | undefined, index: number) => {
    // Convert ArrayLike to array for easier manipulation
    const dataArray = data ? Array.from(data) : [];
    
    // Calculate height based on content
    const post = dataArray[index];
    let height = 120; // Minimum height for header and footer
    
    // Add height for text content
    const textContent = 
      post?.content?.type === 'text' ? post.content.body :
      post?.content?.type === 'microblog' ? post.content.body :
      post?.caption || '';
    
    if (textContent) {
      const lineHeight = 20;
      const maxLines = 5;
      const textHeight = Math.min(
        Math.ceil(textContent.length / 40) * lineHeight,
        maxLines * lineHeight
      );
      height += textHeight + 16;
    }
    
    // Add height for media based on aspect ratio
    if (post?.content?.type === 'microblog' && post.content.coverImage) {
      height += getMediaHeight(post.content.coverImage);
    }
    else if (post?.content?.type === 'media' && post.content.mediaItems?.[0]) {
      height += getMediaHeight(post.content.mediaItems[0]);
    }
    else if (post?.content?.type === 'video') {
      // Video posts have a fixed 16:9 aspect ratio
      const containerWidth = SCREEN_WIDTH - 32;
      height += containerWidth * (9/16);
    }
    else if (post?.mediaItems?.[0]) { // Legacy support
      height += getMediaHeight(post.mediaItems[0]);
    }
    
    // Add spacing between posts
    height += 10;
    
    return {
      length: height,
      offset: dataArray.slice(0, index).reduce((sum: number) => sum + height, 0),
      index,
    };
  }, [SCREEN_WIDTH]);
  const PAGE_SIZE = 30;
  const MAX_PAGES = 10; // Limit to 300 posts total for performance
  const [posts, setPosts] = useState<PostType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [backgroundLoading, setBackgroundLoading] = useState(false);
  
  const nextPage = useRef(1);
  const cachedPosts = useRef<PostType[]>([]);
  const preloadedPosts = useRef<PostType[]>([]);

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const currentScrollY = event.nativeEvent.contentOffset.y;
    const isScrollingDown = currentScrollY > lastScrollY;
    
    if (currentScrollY <= 0) {
      setIsNavbarVisible(true);
    } else {
      setIsNavbarVisible(!isScrollingDown);
    }
    
    setLastScrollY(currentScrollY);
  }, [lastScrollY, setIsNavbarVisible]);

  const fetchPosts = useCallback(async (isRefresh = false, isBackground = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
        nextPage.current = 1;
        setHasMore(true);
      } else if (!isBackground) {
        setLoading(true);
      } else {
        setBackgroundLoading(true);
      }

      const response = await postService.getFeed({
        page: isRefresh ? 1 : nextPage.current,
        limit: PAGE_SIZE
      });

      const normalizedPosts = response.posts || [];

      if (isBackground) {
        preloadedPosts.current = normalizedPosts;
      } else if (isRefresh) {
        cachedPosts.current = normalizedPosts;
        setPosts(normalizedPosts);
        preloadedPosts.current = [];
      } else {
        const uniquePosts = [...posts, ...normalizedPosts].filter((post, index, self) => 
          index === self.findIndex((p) => p._id === post._id)
        );
        setPosts(uniquePosts);
        cachedPosts.current = uniquePosts;
        preloadedPosts.current = [];
      }

      if (!isBackground) {
        nextPage.current += 1;
      }

      setHasMore(response.currentPage < (response.totalPages || 1));
      setError(null);
    } catch (err: any) {
      console.error('Error fetching posts:', err);
      setError(err.message || 'Failed to load posts');
      
      if (cachedPosts.current.length > 0) {
        setPosts(cachedPosts.current);
      }
    } finally {
      if (isBackground) {
        setBackgroundLoading(false);
      } else {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [posts]);

  const loadMorePosts = useCallback(() => {
    if (!hasMore || loading || backgroundLoading || nextPage.current > MAX_PAGES) return;

    // If we have preloaded posts, append them
    if (preloadedPosts.current.length > 0) {
      const uniquePosts = [...posts, ...preloadedPosts.current].filter((post, index, self) => 
        index === self.findIndex((p) => p._id === post._id)
      );
      setPosts(uniquePosts);
      cachedPosts.current = uniquePosts;
      preloadedPosts.current = [];
      nextPage.current += 1;
    }

    // Always try to preload the next batch if we have more posts
    if (hasMore && nextPage.current <= MAX_PAGES) {
      fetchPosts(false, true).catch(error => {
        console.error('Error preloading posts:', error);
      });
    }
  }, [hasMore, loading, backgroundLoading, posts, fetchPosts]);

  const route = useRoute();

  // Fetch posts when route params change
  useEffect(() => {
    const params = route.params as { refresh?: boolean } | undefined;
    if (params?.refresh) {
      fetchPosts();
      // Clear the refresh param
      navigation.setParams({ refresh: undefined } as any);
    }
  }, [route.params, fetchPosts, navigation]);

  // Initial fetch
  useEffect(() => {
    fetchPosts();
  }, []);

  // Handle refresh callback
  useEffect(() => {
    if (onRefreshNeeded) {
      onRefreshNeeded(fetchPosts);
    }
  }, [onRefreshNeeded, fetchPosts]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchPosts(true);
  }, [fetchPosts]);

  const renderItem = ({ item }: { item: PostType }) => {
    return (
      <Animated.View style={{ opacity: postAnimations.current[item._id] || new Animated.Value(1) }}>
        <Post
          post={item}
          onDelete={handleDelete}
        onRefresh={(updatedPost: PostType) => {
          if (!updatedPost?._id) return;
          
          if (__DEV__) {
            console.log('Feed: Received updated post:', {
              postId: updatedPost._id,
              liked: updatedPost.liked,
              likesCount: updatedPost.likesCount
            });
          }
          
          setPosts(prevPosts => {
            const postIndex = prevPosts.findIndex(p => p._id === updatedPost._id);
            
            if (postIndex === -1) {
              if (__DEV__) {
                console.log('Feed: Post not found in feed:', updatedPost._id);
              }
              return prevPosts;
            }
            
            const newPosts = [...prevPosts];
            const existingPost = newPosts[postIndex];
            
            if (!existingPost) {
              return prevPosts;
            }
            
            if (__DEV__) {
              console.log('Feed: Updating post at index:', postIndex, {
                currentLiked: existingPost.liked,
                newLiked: updatedPost.liked,
                currentLikesCount: existingPost.likesCount,
                newLikesCount: updatedPost.likesCount
              });
            }
            
            newPosts[postIndex] = {
              ...existingPost,
              ...updatedPost,
              user: existingPost.user
            };
            
            return newPosts;
          });
        }}/>
      </Animated.View>
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity 
          style={styles.retryButton} 
          onPress={() => {
            setError(null);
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
    <FlatList<PostType>
      data={posts}
      renderItem={renderItem}
      keyExtractor={(item) => item._id}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#ae52e3"
          colors={['#ae52e3']}
        />
      }
      onScroll={handleScroll}
      scrollEventThrottle={16}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      
      // Performance optimizations
      removeClippedSubviews={true}
      maxToRenderPerBatch={5}
      updateCellsBatchingPeriod={50}
      initialNumToRender={5}
      windowSize={5}
      getItemLayout={getItemLayout}
      
      // Infinite scroll
      onEndReached={loadMorePosts}
      onEndReachedThreshold={0.3}
      ListFooterComponent={
        <>
          {(loading && !refreshing) && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#ae52e3" />
            </View>
          )}
          {nextPage.current > MAX_PAGES && (
            <View style={styles.endMessageContainer}>
              <Text style={styles.endMessageText}>
                You've reached the end of the feed
              </Text>
            </View>
          )}
        </>
      }
    />
  );
};

const styles = StyleSheet.create({
  endMessageContainer: {
    padding: 20,
    alignItems: 'center',
  },
  endMessageText: {
    color: '#A1A1AA',
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
  },
  container: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  errorText: {
    color: 'red',
    textAlign: 'center'
  },
  separator: {
    height: 10
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#007AFF',
    borderRadius: 8
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Roobert-Medium'
  }
});

export default Feed;

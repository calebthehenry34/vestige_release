import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  SafeAreaView,
  Alert,
  Animated,
  Image,
} from 'react-native';
import ScheduledPostSkeletonLoader from '../components/Post/ScheduledPostSkeletonLoader';
import { Swipeable } from 'react-native-gesture-handler';
import { Icon } from '@rneui/themed';
import { format } from 'date-fns';
import { useNavigation } from '@react-navigation/native';
import { MainStackNavigationProp } from '../types/navigation';
import { postService } from '../services/postService';
import { Post } from '../types/post';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { getMediaUrl } from '../utils/imageUtils';
import { useTheme } from '../context/ThemeContext';
import { router } from 'expo-router';

interface ScheduledPost extends Post {
  scheduledFor: string;
}

const ScheduledPostsScreen = () => {
  const navigation = useNavigation<MainStackNavigationProp<'TabNavigator'>>();
  const { isDarkMode } = useTheme();
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [selectedPost, setSelectedPost] = useState<ScheduledPost | null>(null);

  const [apiConfigError, setApiConfigError] = useState(false);

  const fetchScheduledPosts = useCallback(async () => {
    try {
      const response = await postService.getScheduledPosts();
      setScheduledPosts(response.posts as ScheduledPost[]);
      setApiConfigError(false);
    } catch (error: any) {
      console.error('Failed to fetch scheduled posts:', error);

      // Check for our specific error messages or 404 status
      if (
        error.message?.includes('not available') ||
        error.message?.includes('feature requires backend') ||
        error.response?.status === 404
      ) {
        console.log(
          'API endpoint not implemented yet, showing feature in development message'
        );
        setApiConfigError(true);
      } else {
        Alert.alert(
          'Error',
          'Failed to fetch scheduled posts. Please try again.'
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchScheduledPosts();
  }, [fetchScheduledPosts]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchScheduledPosts();
  }, [fetchScheduledPosts]);

  const handleEditSchedule = (post: ScheduledPost) => {
    setSelectedPost(post);
    setDatePickerVisible(true);
  };

  const handleConfirmDateTime = async (date: Date) => {
    setDatePickerVisible(false);
    if (!selectedPost) return;

    try {
      await postService.updateScheduledPost(
        selectedPost._id,
        date.toISOString()
      );
      // Update the local state to reflect the change
      setScheduledPosts((prevPosts) =>
        prevPosts.map((post) =>
          post._id === selectedPost._id
            ? { ...post, scheduledFor: date.toISOString() }
            : post
        )
      );
    } catch (error: any) {
      console.error('Failed to update scheduled post:', error);

      // Check for our specific error messages or 404 status
      if (
        error.message?.includes('not available') ||
        error.message?.includes('feature requires backend') ||
        error.response?.status === 404
      ) {
        Alert.alert(
          'Feature In Development',
          'The post scheduling feature is currently being implemented. It will be available soon!'
        );
      } else {
        Alert.alert(
          'Error',
          'Failed to update scheduled post. Please try again.'
        );
      }
    }
  };

  const handleCancelDateTime = () => {
    setDatePickerVisible(false);
    setSelectedPost(null);
  };

  const handleDeletePost = async (postId: string) => {
    try {
      // Show confirmation alert
      Alert.alert(
        'Cancel Scheduled Post',
        'Are you sure you want to delete this scheduled post?',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                await postService.cancelScheduledPost(postId);
                // Update the UI by removing the deleted post
                setScheduledPosts((prevPosts) =>
                  prevPosts.filter((post) => post._id !== postId)
                );
              } catch (error: any) {
                console.error('Failed to delete scheduled post:', error);
                Alert.alert(
                  'Error',
                  'Failed to delete scheduled post. Please try again.'
                );
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error in delete handler:', error);
    }
  };

  const handleEditPost = (post: ScheduledPost) => {
    // Navigate to PostReviewScreen with post data
    // Since we can't directly add custom properties to the navigation params,
    // we'll use the existing parameters and store additional data in the component state
    // We'll add a listener to track when we return from PostReview

    if (!post.mediaItems || post.mediaItems.length === 0) {
      Alert.alert('Error', 'Cannot edit post: missing media items');
      return;
    }
    router.push({
      pathname: '/post-review',
      params: {
        images:
          post.mediaItems?.map((item) => ({
            uri: getMediaUrl(
              item.variants?.original?.urls?.jpeg ||
                item.variants?.medium?.urls?.jpeg ||
                ''
            ),
            order: 0,
            scale: 1,
            translateY: 0,
            aspectRatio: item.aspectRatio || '4:5',
            filter: 'normal',
            adjustments: {
              brightness: 0,
              contrast: 0,
              saturation: 0,
              temperature: 0,
              fade: 0,
              highlights: 0,
              shadows: 0,
              vignette: 0,
            },
          })) || [],
        caption: post.caption || '',
        location: post.content?.location || '',
        draftId: post._id, // Store the post ID in the draftId field
      },
    });

    // navigation.navigate('PostReview', {
    //   images: post.mediaItems?.map(item => ({
    //     uri: getMediaUrl(
    //       item.variants?.original?.urls?.jpeg ||
    //       item.variants?.medium?.urls?.jpeg ||
    //       ''
    //     ),
    //     order: 0,
    //     scale: 1,
    //     translateY: 0,
    //     aspectRatio: item.aspectRatio || '4:5',
    //     filter: 'normal',
    //     adjustments: {
    //       brightness: 0,
    //       contrast: 0,
    //       saturation: 0,
    //       temperature: 0,
    //       fade: 0,
    //       highlights: 0,
    //       shadows: 0,
    //       vignette: 0
    //     }
    //   })) || [],
    //   caption: post.caption || '',
    //   location: post.content?.location || '',
    //   draftId: post._id // Store the post ID in the draftId field
    // });

    // We would normally set up a context to track this state
    // For now, let's just use navigation state params and focus on UI
    // This is a placeholder for a more complete implementation
    console.log(
      'Editing scheduled post:',
      post._id,
      'scheduled for:',
      post.scheduledFor
    );
  };

  const renderRightActions = (
    progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>,
    item: ScheduledPost
  ) => {
    const trans = dragX.interpolate({
      inputRange: [-200, 0],
      outputRange: [0, 200],
      extrapolate: 'clamp',
    });

    return (
      <View style={styles.actionsContainer}>
        <Animated.View
          style={[
            styles.actionButton,
            {
              transform: [
                {
                  translateX: dragX.interpolate({
                    inputRange: [-200, -80, 0],
                    outputRange: [0, 0, 100],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            },
          ]}
        >
          <TouchableOpacity
            style={styles.editAction}
            onPress={() => handleEditPost(item)}
          >
            <Icon
              name="pencil"
              type="material-community"
              color="#ffffff"
              size={24}
            />
            <Text style={styles.actionText}>Edit</Text>
          </TouchableOpacity>
        </Animated.View>

        <Animated.View
          style={[
            styles.actionButton,
            {
              transform: [
                {
                  translateX: dragX.interpolate({
                    inputRange: [-200, -100, 0],
                    outputRange: [0, 0, 100],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            },
          ]}
        >
          <TouchableOpacity
            style={styles.deleteAction}
            onPress={() => handleDeletePost(item._id)}
          >
            <Icon
              name="trash-can-outline"
              type="material-community"
              color="#ffffff"
              size={24}
            />
            <Text style={styles.actionText}>Delete</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    );
  };

  // Keep track of open swipeable items to close them when another one is opened
  const swipeableRefs = useRef<Map<string, Swipeable>>(new Map());

  // Helper to get thumbnail image URL
  const getThumbnailUrl = (post: ScheduledPost) => {
    if (
      post.mediaType === 'image' &&
      post.mediaItems &&
      post.mediaItems.length > 0
    ) {
      const firstMediaItem = post.mediaItems[0];
      if (!firstMediaItem) return null;

      // Try to get the thumbnail variant first, fall back to original
      const thumbnailUrl =
        firstMediaItem.variants?.thumbnail?.urls?.jpeg ||
        firstMediaItem.variants?.medium?.urls?.jpeg ||
        firstMediaItem.variants?.original?.urls?.jpeg;

      if (thumbnailUrl) {
        return getMediaUrl(thumbnailUrl);
      }
    }
    return null;
  };

  const renderItem = ({ item }: { item: ScheduledPost }) => {
    const thumbnailUrl = getThumbnailUrl(item);

    return (
      <Swipeable
        ref={(ref) => {
          if (ref) {
            swipeableRefs.current.set(item._id, ref);
          } else {
            swipeableRefs.current.delete(item._id);
          }
        }}
        renderRightActions={(progress, dragX) =>
          renderRightActions(progress, dragX, item)
        }
        onSwipeableOpen={() => {
          // Close other open swipeables
          swipeableRefs.current.forEach((ref, id) => {
            if (id !== item._id) {
              ref.close();
            }
          });
        }}
        rightThreshold={40}
      >
        <View
          style={[
            styles.postItem,
            { backgroundColor: isDarkMode ? '#1a1a1a' : '#f5f5f5' },
          ]}
        >
          {thumbnailUrl && (
            <View style={styles.thumbnailContainer}>
              <Image
                source={{ uri: thumbnailUrl }}
                style={styles.thumbnail}
                resizeMode="cover"
              />
            </View>
          )}
          <View style={styles.postDetails}>
            <Text
              style={[
                styles.postCaption,
                { color: isDarkMode ? '#ffffff' : '#000000' },
              ]}
              numberOfLines={2}
            >
              {item.caption || item.content?.title || 'Untitled Post'}
            </Text>
            <Text style={styles.scheduledTime}>
              Scheduled for:{' '}
              {format(new Date(item.scheduledFor), 'MMM d, yyyy h:mm a')}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => handleEditSchedule(item)}
          >
            <Icon
              name="calendar-edit"
              type="material-community"
              size={22}
              color="#ae52e4"
            />
          </TouchableOpacity>
        </View>
      </Swipeable>
    );
  };

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#000000' : '#ffffff' },
      ]}
    >
      <View
        style={[
          styles.header,
          { borderBottomColor: isDarkMode ? '#222222' : '#e0e0e0' },
        ]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon
            name="arrow-left"
            type="material-community"
            size={24}
            color={isDarkMode ? '#ffffff' : '#000000'}
          />
        </TouchableOpacity>
        <Text
          style={[
            styles.headerTitle,
            { color: isDarkMode ? '#ffffff' : '#000000' },
          ]}
        >
          Scheduled Posts
        </Text>
        <View style={styles.rightPlaceholder} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ScheduledPostSkeletonLoader count={5} />
        </View>
      ) : apiConfigError ? (
        <View style={styles.emptyContainer}>
          <Icon
            name="progress-clock"
            type="material-community"
            size={50}
            color="#ae52e4"
          />
          <Text
            style={[
              styles.emptyText,
              { color: isDarkMode ? '#ffffff' : '#000000' },
            ]}
          >
            Coming Soon!
          </Text>
          <Text
            style={[
              styles.emptySubtext,
              { color: isDarkMode ? '#888888' : '#555555' },
            ]}
          >
            The scheduled posts feature is currently being implemented.
          </Text>
          <Text
            style={[
              styles.emptySubtext,
              { color: isDarkMode ? '#888888' : '#555555' },
            ]}
          >
            This feature will allow you to schedule your posts in advance and
            manage your content calendar efficiently.
          </Text>
          <Text
            style={[
              styles.emptySubtext,
              { color: isDarkMode ? '#888888' : '#555555' },
            ]}
          >
            Check back soon!
          </Text>
        </View>
      ) : scheduledPosts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Icon
            name="calendar-clock"
            type="material-community"
            size={50}
            color={isDarkMode ? '#333333' : '#777777'}
          />
          <Text
            style={[
              styles.emptyText,
              { color: isDarkMode ? '#ffffff' : '#000000' },
            ]}
          >
            No scheduled posts yet
          </Text>
          <Text
            style={[
              styles.emptySubtext,
              { color: isDarkMode ? '#888888' : '#555555' },
            ]}
          >
            When you schedule posts, they'll appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={scheduledPosts}
          renderItem={renderItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#ae52e4"
            />
          }
        />
      )}

      <DateTimePickerModal
        isVisible={datePickerVisible}
        mode="datetime"
        onConfirm={handleConfirmDateTime}
        onCancel={handleCancelDateTime}
        minimumDate={new Date()}
        date={selectedPost ? new Date(selectedPost.scheduledFor) : new Date()}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // Background color is set dynamically based on theme
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    padding: 16,
    borderBottomWidth: 1,
    // Border color is set dynamically based on theme
  },
  actionsContainer: {
    width: 160,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteAction: {
    flex: 1,
    backgroundColor: '#e74c3c',
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: 80,
    borderRadius: 12,
    marginBottom: 12,
  },
  editAction: {
    flex: 1,
    backgroundColor: '#2980b9',
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: 80,
    borderRadius: 12,
    marginBottom: 12,
    marginRight: 4,
  },
  actionText: {
    color: '#ffffff',
    fontFamily: 'Roobert-Medium',
    fontSize: 12,
    marginTop: 4,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontFamily: 'Roobert-Medium',
    fontSize: 20,
    // Text color is set dynamically based on theme
  },
  rightPlaceholder: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyText: {
    fontFamily: 'Roobert-Medium',
    fontSize: 18,
    // Text color is set dynamically based on theme
    marginTop: 20,
  },
  emptySubtext: {
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    // Text color is set dynamically based on theme
    marginTop: 8,
    textAlign: 'center',
  },
  listContainer: {
    padding: 16,
  },
  postItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    // Background color is set dynamically based on theme
    borderRadius: 12,
    marginBottom: 12,
  },
  thumbnailContainer: {
    marginRight: 12,
    borderRadius: 8,
    overflow: 'hidden',
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  postDetails: {
    flex: 1,
  },
  postCaption: {
    fontFamily: 'Roobert-Medium',
    fontSize: 16,
    // Text color is set dynamically based on theme
    marginBottom: 4,
  },
  scheduledTime: {
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    color: '#ae52e4',
  },
  editButton: {
    padding: 8,
  },
});

export default ScheduledPostsScreen;

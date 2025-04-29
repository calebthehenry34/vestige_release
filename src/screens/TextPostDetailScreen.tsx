import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  TextInput,
  Alert,
  Image,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, MainStackParamList } from '../types/navigation';
import { useTheme } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import { Post, Comment, TextPost, PostContent } from '../types/post';
import postService from '../services/postService';
import ProfileAvatar from '../components/Common/ProfileAvatar';

type TextPostDetailRouteProp = RouteProp<MainStackParamList, 'TextPostDetail'>;

const TextPostDetailScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const route = useRoute<TextPostDetailRouteProp>();
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const scrollViewRef = useRef<ScrollView>(null);

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showJumpButton, setShowJumpButton] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [showComments, setShowComments] = useState(false);

  interface ExtendedTextPost extends TextPost {
    bookmarked?: boolean;
  }

  // Type guard
  const isTextPost = (content: unknown): content is ExtendedTextPost => {
    if (!content || typeof content !== 'object') return false;
    return (
      'type' in content &&
      content.type === 'text' &&
      'title' in content &&
      typeof content.title === 'string'
    );
  };

  const normalizePost = (post: Post): Post => {
    // If content exists but missing type field
    if (
      post.content &&
      typeof post.content === 'object' &&
      !('type' in post.content) &&
      ('title' in (post.content as any) || 'body' in (post.content as any))
    ) {
      const content = post.content as any;
      return {
        ...post,
        content: {
          type: 'text' as const,
          title: content.title ?? '',
          body: content.body ?? '',
        },
      };
    }

    // If no content but has title/body at root
    if (!post.content && (post.title || post.body)) {
      return {
        ...post,
        content: {
          type: 'text' as const,
          title: post.title ?? '',
          body: post.body ?? '',
        },
      };
    }

    // If content exists with type field
    if (post.content && 'type' in post.content) {
      return post;
    }

    // Default to empty text post
    return {
      ...post,
      content: {
        type: 'text' as const,
        title: '',
        body: '',
      },
    };
  };

  useEffect(() => {
    loadPost();
  }, [route.params.postId]);

  const loadPost = async () => {
    try {
      setLoading(true);
      setError(null);
      const fetchedPost = await postService.getPost(route.params.postId);
      const normalizedPost = normalizePost(fetchedPost);

      if (!isTextPost(normalizedPost.content)) {
        throw new Error('Invalid post type');
      }

      setPost(normalizedPost);
    } catch (error) {
      console.error('Failed to load post:', error);
      setError(error instanceof Error ? error.message : 'Failed to load post');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleScroll = (event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    setShowJumpButton(offsetY > 300);
  };

  const jumpToBottom = () => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  };

  const handleLike = async () => {
    try {
      if (!post?._id) return;
      const updatedPost = await postService.likePost(post._id);
      setPost(updatedPost);
    } catch (error) {
      console.error('Failed to like post:', error);
      Alert.alert('Error', 'Failed to like post');
    }
  };

  const handleBookmark = async () => {
    try {
      if (!post?._id) return;
      const updatedPost = await postService.bookmarkPost(post._id);
      setPost(updatedPost);
    } catch (error) {
      console.error('Failed to bookmark post:', error);
      Alert.alert('Error', 'Failed to bookmark post');
    }
  };

  const handleShare = async () => {
    try {
      if (!post?._id || !isTextPost(post.content)) return;
      await Share.share({
        message: `Check out this post: ${post.content.title}`,
        url: `https://yourapp.com/posts/${post._id}`,
      });
    } catch (error) {
      console.error('Failed to share post:', error);
      Alert.alert('Error', 'Failed to share post');
    }
  };

  const handleSubmitComment = async () => {
    if (!post?._id || !newComment.trim()) return;

    try {
      setSubmittingComment(true);
      const updatedPost = await postService.addComment(
        post._id,
        newComment.trim()
      );
      setPost(updatedPost);
      setNewComment('');
    } catch (error) {
      console.error('Failed to add comment:', error);
      Alert.alert('Error', 'Failed to add comment');
    } finally {
      setSubmittingComment(false);
    }
  };

  const styles = React.useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
        },
        coverSection: {
          width: '100%',
          height: undefined,
          aspectRatio: 4 / 5,
          position: 'relative',
        },
        coverImage: {
          width: '100%',
          height: '100%',
          position: 'absolute',
          top: 0,
          left: 0,
        },
        coverGradient: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 120,
          padding: 16,
          justifyContent: 'flex-end',
        },
        coverTitle: {
          color: '#FFFFFF',
          fontSize: 24,
          fontWeight: '600',
          marginBottom: 8,
          fontFamily: 'Roobert-Medium',
        },
        coverMetadata: {
          flexDirection: 'row',
          alignItems: 'center',
        },
        coverLocation: {
          color: '#FFFFFF',
          fontSize: 14,
          marginRight: 8,
          fontFamily: 'Roobert-Regular',
        },
        coverDate: {
          color: '#FFFFFF',
          fontSize: 14,
          fontFamily: 'Roobert-Regular',
        },
        actionButtons: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: 16,
          borderBottomWidth: 1,
          borderBottomColor: isDark ? '#262626' : '#E5E5E5',
        },
        leftActions: {
          flexDirection: 'row',
          gap: 16,
        },
        actionButton: {
          padding: 8,
        },
        header: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: 16,
          borderBottomWidth: 1,
          borderBottomColor: isDark ? '#262626' : '#E5E5E5',
        },
        backButton: {
          padding: 8,
        },
        userInfo: {
          flexDirection: 'row',
          alignItems: 'center',
        },
        avatar: {
          marginRight: 8,
          borderRadius: 16,
        },
        username: {
          fontSize: 16,
          fontWeight: '600',
        },
        moreButton: {
          padding: 8,
        },
        scrollView: {
          flex: 1,
        },
        content: {
          padding: 16,
        },
        title: {
          fontSize: 24,
          fontWeight: '600',
          marginBottom: 16,
        },
        body: {
          fontSize: 16,
          lineHeight: 24,
        },
        comments: {
          padding: 16,
          paddingBottom: 100,
        },
        commentsHeader: {
          fontSize: 18,
          fontWeight: '600',
          marginBottom: 16,
        },
        comment: {
          flexDirection: 'row',
          marginBottom: 16,
        },
        commentAvatar: {
          marginRight: 12,
          borderRadius: 16,
        },
        commentContent: {
          flex: 1,
        },
        commentUsername: {
          fontSize: 14,
          fontWeight: '600',
          marginBottom: 4,
        },
        commentText: {
          fontSize: 14,
          lineHeight: 20,
        },
        gradient: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 100,
        },
        jumpButton: {
          position: 'absolute',
          bottom: 100,
          right: 16,
          width: 40,
          height: 40,
          borderRadius: 20,
          justifyContent: 'center',
          alignItems: 'center',
          ...Platform.select({
            ios: {
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.25,
              shadowRadius: 4,
            },
            android: {
              elevation: 4,
            },
          }),
        },
        commentInput: {
          flexDirection: 'row',
          alignItems: 'center',
          padding: 12,
          borderTopWidth: 1,
          borderTopColor: isDark ? '#262626' : '#E5E5E5',
        },
        input: {
          flex: 1,
          minHeight: 36,
          maxHeight: 100,
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: 18,
          marginRight: 8,
        },
        sendButton: {
          padding: 8,
        },
        sendButtonDisabled: {
          opacity: 0.5,
        },
        errorContainer: {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 16,
        },
        errorText: {
          fontSize: 16,
          textAlign: 'center',
          marginBottom: 16,
        },
        retryButton: {
          padding: 8,
        },
        retryText: {
          fontSize: 16,
        },
      }),
    [isDark]
  );

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: isDark ? '#000' : '#fff' },
        ]}
      >
        <ActivityIndicator size="large" color={isDark ? '#fff' : '#000'} />
      </View>
    );
  }

  if (error || !post || !isTextPost(post.content)) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: isDark ? '#000' : '#fff' },
        ]}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Ionicons
              name="arrow-back"
              size={24}
              color={isDark ? '#fff' : '#000'}
            />
          </TouchableOpacity>
        </View>
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: isDark ? '#fff' : '#000' }]}>
            {error || 'Post not found'}
          </Text>
          <TouchableOpacity onPress={loadPost} style={styles.retryButton}>
            <Text style={[styles.retryText, { color: '#007AFF' }]}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[styles.container, { backgroundColor: isDark ? '#000' : '#fff' }]}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons
            name="arrow-back"
            size={24}
            color={isDark ? '#fff' : '#000'}
          />
        </TouchableOpacity>
        <View style={styles.userInfo}>
          <ProfileAvatar
            username={post.user.username}
            profilePicture={post.user.profilePicture}
            updatedAt={null}
            size={32}
            containerStyle={styles.avatar}
          />
          <Text style={[styles.username, { color: isDark ? '#fff' : '#000' }]}>
            {post.user.username}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.moreButton}
          onPress={() => {
            Alert.alert('Post Options', '', [
              {
                text: 'Cancel',
                style: 'cancel',
              },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                  try {
                    if (post?._id) {
                      await postService.deletePost(post._id);
                      navigation.goBack();
                    }
                  } catch (error) {
                    console.error('Failed to delete post:', error);
                    Alert.alert('Error', 'Failed to delete post');
                  }
                },
              },
            ]);
          }}
        >
          <Ionicons
            name="ellipsis-horizontal"
            size={24}
            color={isDark ? '#fff' : '#000'}
          />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {/* Cover Image Section */}
        <View style={styles.coverSection}>
          {post.content.format === 'longform' && post.content.coverImage && (
            <>
              <Image
                source={{
                  uri: post.content.coverImage.variants.original.urls.jpeg,
                }}
                style={styles.coverImage}
                resizeMode="cover"
              />
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.7)']}
                style={styles.coverGradient}
              >
                <Text style={styles.coverTitle}>{post.content.title}</Text>
                <View style={styles.coverMetadata}>
                  {post.content.location && (
                    <Text style={styles.coverLocation}>
                      {post.content.location}
                    </Text>
                  )}
                  <Text style={styles.coverDate}>
                    {new Date(post.createdAt).toLocaleDateString()}
                  </Text>
                </View>
              </LinearGradient>
            </>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <View style={styles.leftActions}>
            <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
              <Ionicons
                name={post.liked ? 'heart' : 'heart-outline'}
                size={24}
                color={post.liked ? '#FF3B30' : isDark ? '#fff' : '#000'}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => setShowComments(true)}
            >
              <Ionicons
                name="chatbubble-outline"
                size={24}
                color={isDark ? '#fff' : '#000'}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
              <Ionicons
                name="share-outline"
                size={24}
                color={isDark ? '#fff' : '#000'}
              />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleBookmark}
          >
            <Ionicons
              name={post.bookmarked ? 'bookmark' : 'bookmark-outline'}
              size={24}
              color={isDark ? '#fff' : '#000'}
            />
          </TouchableOpacity>
        </View>

        {/* Post Content */}
        <View style={styles.content}>
          {!post.content.format || post.content.format === 'plain' ? (
            <>
              <Text style={[styles.title, { color: isDark ? '#fff' : '#000' }]}>
                {post.content.title}
              </Text>
              <Text style={[styles.body, { color: isDark ? '#999' : '#666' }]}>
                {post.content.body}
              </Text>
            </>
          ) : (
            <Text style={[styles.body, { color: isDark ? '#999' : '#666' }]}>
              {post.content.body}
            </Text>
          )}
        </View>

        {/* Comments */}
        <View style={styles.comments}>
          <Text
            style={[styles.commentsHeader, { color: isDark ? '#fff' : '#000' }]}
          >
            Comments ({post.commentsCount})
          </Text>
          {post.comments.map((comment) => (
            <View key={comment._id} style={styles.comment}>
              <ProfileAvatar
                username={comment.user.username}
                profilePicture={comment.user.profilePicture}
                updatedAt={null}
                size={32}
                containerStyle={styles.commentAvatar}
              />
              <View style={styles.commentContent}>
                <Text
                  style={[
                    styles.commentUsername,
                    { color: isDark ? '#fff' : '#000' },
                  ]}
                >
                  {comment.user.username}
                </Text>
                <Text
                  style={[
                    styles.commentText,
                    { color: isDark ? '#999' : '#666' },
                  ]}
                >
                  {comment.content}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Bottom Gradient */}
      <LinearGradient
        colors={[
          'transparent',
          isDark ? 'rgba(0,0,0,0.9)' : 'rgba(255,255,255,0.9)',
        ]}
        style={styles.gradient}
        pointerEvents="none"
      />

      {/* Jump to Bottom Button */}
      {showJumpButton && (
        <TouchableOpacity
          style={[
            styles.jumpButton,
            { backgroundColor: isDark ? '#222' : '#eee' },
          ]}
          onPress={jumpToBottom}
        >
          <Ionicons
            name="arrow-down"
            size={24}
            color={isDark ? '#fff' : '#000'}
          />
        </TouchableOpacity>
      )}

      {/* Comment Input */}
      <View
        style={[
          styles.commentInput,
          { backgroundColor: isDark ? '#111' : '#f5f5f5' },
        ]}
      >
        <TextInput
          style={[styles.input, { color: isDark ? '#fff' : '#000' }]}
          placeholder="Add a comment..."
          placeholderTextColor={isDark ? '#666' : '#999'}
          value={newComment}
          onChangeText={setNewComment}
          multiline
          editable={!submittingComment}
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            submittingComment && styles.sendButtonDisabled,
          ]}
          onPress={handleSubmitComment}
          disabled={submittingComment || !newComment.trim()}
        >
          <Ionicons
            name="send"
            size={24}
            color={submittingComment || !newComment.trim() ? '#666' : '#007AFF'}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default TextPostDetailScreen;

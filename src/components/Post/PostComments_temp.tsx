import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Modal,
  Platform,
  Keyboard,
  Dimensions,
  ActivityIndicator,
  SafeAreaView,
  FlatList,
} from 'react-native';
import { processComments } from '../../utils/commentUtils';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import postService from '../../services/postService';
import { Post, Comment, SimplifiedUser } from '../../types/post';
import ProfileAvatar from '../Common/ProfileAvatar';
import { MainStackParamList } from '../../types/navigation';
import { User } from '../../types/user';
import * as Haptics from 'expo-haptics';
import SwipeableComment from './SwipeableComment';
import LikeAvatarGroup from '../Common/LikeAvatarGroup';
import ContextMenu from '../Common/ContextMenu';
import HashtagText from '../Common/HashtagText';
import { router } from 'expo-router';

interface PostCommentsProps {
  post: Post & {
    likes: SimplifiedUser[];
    comments: Comment[];
  };
  onComment: (
    updatedPost: Post & {
      likes: SimplifiedUser[];
      comments: Comment[];
    }
  ) => void;
  currentUser: User | null;
  hideInput?: boolean;
  onReply?: (comment: Comment) => void;
  isInitialRender?: boolean;
}

const EMOJI_LIST = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
const SCREEN_HEIGHT = Dimensions.get('window').height;

// Define styles first
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  suggestionsContainer: {
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e5e5',
  },
  suggestionText: {
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    marginLeft: 10,
  },
  hashtagIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e5e5e5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  hashtagIcon: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000000',
  },
  inputContainer: {
    width: '100%',
  },
  replyToContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  replyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  replyText: {
    fontSize: 13,
    fontFamily: 'Roobert-Regular',
  },
  cancelReplyButton: {
    padding: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  emojiButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
    maxHeight: 100,
    marginRight: 8,
  },
  submitButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ae52e3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.5,
    backgroundColor: '#999999',
  },
  mainContainer: {
    flex: 1,
  },
  commentsList: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  loadingText: {
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    textAlign: 'center',
  },
  noCommentsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 32,
  },
  noCommentsText: {
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    textAlign: 'center',
  },
  commentBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  replyWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    position: 'relative',
    marginTop: 4,
    marginBottom: 4,
  },
  replyConnector: {
    position: 'absolute',
    left: -15,
    top: 16,
    width: 25,
    height: 20,
    borderLeftWidth: 2.5,
    borderBottomWidth: 2.5,
    borderBottomLeftRadius: 10,
  },
  replyConnectionContainer: {
    marginLeft: 30,
    marginTop: -4,
    paddingBottom: 8,
  },
  additionalRepliesContainer: {
    marginTop: 4,
  },
  toggleButton: {
    marginLeft: 15,
    marginTop: 12,
    marginBottom: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: 12,
    borderWidth: 1,
  },
  toggleButtonText: {
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: {
    fontFamily: 'Roobert-Medium',
    fontSize: 16,
    fontWeight: '600',
  },
  closeButton: {
    padding: 8,
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  likeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  likeUsername: {
    fontFamily: 'Roobert-Medium',
    marginLeft: 12,
    fontSize: 15,
  },
});

export const PostComments: React.FC<PostCommentsProps> = ({
  post,
  onComment,
  currentUser,
  hideInput = false,
  onReply,
  isInitialRender = false,
}) => {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const { themeMode } = useTheme();
  const { user } = useAuth();
  const isDarkMode = themeMode === 'dark';

  // State management
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [previousComments, setPreviousComments] = useState<Comment[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLikingComment, setIsLikingComment] = useState<{
    [key: string]: boolean;
  }>({});
  const [showEmojiPicker, setShowEmojiPicker] = useState<{
    commentId: string;
    isReply: boolean;
    parentCommentId?: string;
  } | null>(null);
  const [likeModalVisible, setLikeModalVisible] = useState(false);
  const [expandedComments, setExpandedComments] = useState<{
    [key: string]: boolean;
  }>({});
  // Add a force update counter to ensure re-renders
  const [forceUpdateCounter, setForceUpdateCounter] = useState(0);

  // States for @mention and hashtag functionality
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [filteredUsers, setFilteredUsers] = useState<SimplifiedUser[]>([]);
  const [hashtagQuery, setHashtagQuery] = useState<string | null>(null);
  const [recentHashtags] = useState<string[]>([
    'trending',
    'photography',
    'vestige',
  ]);

  const scrollViewRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);

  // A dedicated function to toggle comment expansion
  const toggleCommentExpansion = (commentId: string) => {
    console.log(`Toggle called for comment ${commentId}`);
    console.log('Current expanded state:', expandedComments);

    // Create a completely new object reference for React to detect the change
    const newExpandedState = { ...expandedComments };
    newExpandedState[commentId] = !newExpandedState[commentId];

    console.log(
      `Setting comment ${commentId} expanded to:`,
      newExpandedState[commentId]
    );

    // Set the new state
    setExpandedComments(newExpandedState);

    // Force a re-render
    setForceUpdateCounter((prev) => prev + 1);

    // Provide haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Initialize comments as collapsed by default when comments change
  useEffect(() => {
    if (post.comments && post.comments.length > 0) {
      // Reset expanded comments state completely on each comment change
      const initialState: Record<string, boolean> = {};

      // Initialize all comments as collapsed by default
      post.comments.forEach((comment) => {
        if (comment._id && comment.replies && comment.replies.length > 1) {
          initialState[comment._id] = false;
        }
      });

      console.log('Setting initial expanded state:', initialState);
      setExpandedComments(initialState);
    }
  }, [post.comments]);

  // Initialize the component and immediately begin loading comments
  useEffect(() => {
    console.log(
      'PostComments mounted with comments:',
      post.comments?.length || 0
    );

    // If this is an initial render and we already have comments, display them immediately
    if (isInitialRender && post.comments?.length > 0) {
      console.log('Initial render with comments, displaying immediately');
      setPreviousComments(post.comments);
      setIsLoadingComments(false);
      return;
    }

    // Initialize with existing comments and set loading to true
    setIsLoadingComments(true);
    setPreviousComments(post.comments || []);

    // Immediately fetch the latest comments
    const fetchComments = async () => {
      if (!post || !post._id) {
        setIsLoadingComments(false);
        return;
      }

      try {
        console.log('Fetching latest comments for post:', post._id);
        const fetchedPost = await postService.getPost(post._id);
        console.log('Fetched comments:', fetchedPost.comments?.length || 0);

        // Process comments to ensure replies are properly nested
        const processedComments = processComments(fetchedPost.comments || []);
        console.log(
          'Processed fetched comments with replies:',
          processedComments.reduce(
            (total, comment) => total + (comment.replies?.length || 0),
            0
          )
        );

        setPreviousComments(processedComments);
        onComment({
          ...post,
          comments: processedComments,
        });
      } catch (error) {
        console.error('Error fetching comments:', error);
      } finally {
        setIsLoadingComments(false);
      }
    };

    fetchComments();

    console.log('Comments initialization started:', {
      commentsCount: post.comments?.length || 0,
      isInitialized: true,
      isLoading: true,
    });
  }, []);

  // Update local comments state when post comments change
  useEffect(() => {
    if (post.comments) {
      console.log('Post comments updated:', {
        count: post.comments.length,
        hasReplies: post.comments.some(
          (c) => c.replies && c.replies.length > 0
        ),
        replyCount: post.comments.reduce(
          (total, comment) => total + (comment.replies?.length || 0),
          0
        ),
      });

      // Process comments to ensure replies are properly nested
      const processedComments = processComments(post.comments);
      console.log(
        'Processed comments with replies:',
        processedComments.reduce(
          (total, comment) => total + (comment.replies?.length || 0),
          0
        )
      );

      setPreviousComments(processedComments);
      setIsLoadingComments(false);
    }
  }, [post.comments]);

  // Scroll to bottom when keyboard appears
  useEffect(() => {
    const keyboardDidShow = () => {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    };

    const showSubscription = Keyboard.addListener(
      'keyboardDidShow',
      keyboardDidShow
    );

    return () => {
      showSubscription.remove();
    };
  }, []);

  // Check for @ or # symbol in the comment
  useEffect(() => {
    if (!newComment) {
      setMentionQuery(null);
      setHashtagQuery(null);
      setFilteredUsers([]);
      return;
    }

    // Extract and handle @mentions
    const mentionMatch = newComment.match(/(?:^|\s)@(\w+)$/);
    if (mentionMatch && mentionMatch[1]) {
      setMentionQuery(mentionMatch[1]);
      setHashtagQuery(null);

      // Filter users based on the mention query
      if (post && post.likes && post.comments) {
        const uniqueUsers = new Map<string, SimplifiedUser>();

        // Add post likes
        post.likes.forEach((user) => {
          if (user._id && user.username && !uniqueUsers.has(user._id)) {
            uniqueUsers.set(user._id, user);
          }
        });

        // Add comment authors
        post.comments.forEach((comment) => {
          if (
            comment.user &&
            comment.user._id &&
            !uniqueUsers.has(comment.user._id)
          ) {
            uniqueUsers.set(comment.user._id, {
              _id: comment.user._id,
              username: comment.user.username,
              profilePicture: comment.user.profilePicture,
            });
          }

          // Add reply authors
          comment.replies?.forEach((reply) => {
            if (
              reply.user &&
              reply.user._id &&
              !uniqueUsers.has(reply.user._id)
            ) {
              uniqueUsers.set(reply.user._id, {
                _id: reply.user._id,
                username: reply.user.username,
                profilePicture: reply.user.profilePicture,
              });
            }
          });
        });

        // Filter users by matching username
        const query = mentionMatch[1].toLowerCase();
        const filtered = Array.from(uniqueUsers.values()).filter(
          (user) => user.username && user.username.toLowerCase().includes(query)
        );

        setFilteredUsers(filtered.slice(0, 5)); // Limit to 5 suggestions
      }
    } else {
      setMentionQuery(null);
      setFilteredUsers([]);
    }

    // Extract and handle #hashtags
    const hashtagMatch = newComment.match(/(?:^|\s)#(\w+)$/);
    if (hashtagMatch && hashtagMatch[1]) {
      setHashtagQuery(hashtagMatch[1]);
      setMentionQuery(null);
    } else {
      setHashtagQuery(null);
    }
  }, [newComment, post]);

  const handleSubmit = async () => {
    const trimmedComment = newComment.trim();
    if (
      !trimmedComment ||
      !post?._id ||
      isSubmitting ||
      !user?.id ||
      !user?.username
    )
      return;

    setIsSubmitting(true);
    const savedComment = trimmedComment; // Save for retry
    setNewComment('');
    Keyboard.dismiss();

    // Maximum number of retry attempts for comment submission
    const MAX_RETRIES = 2;
    let retries = 0;
    let success = false;

    while (retries <= MAX_RETRIES && !success) {
      try {
        console.log(
          `Submitting comment [attempt ${retries + 1}/${MAX_RETRIES + 1}]:`,
          {
            postId: post._id,
            replyToId: replyTo?._id,
            contentLength: trimmedComment.length,
            isReply: !!replyTo,
          }
        );

        // Add the comment or reply with timeout
        const updatedPost = (await Promise.race([
          postService.addComment(post._id, trimmedComment, replyTo?._id),
          new Promise((_, reject) =>
            setTimeout(
              () => reject(new Error('Comment submission timeout')),
              15000
            )
          ),
        ])) as Post & { likes: SimplifiedUser[]; comments: Comment[] };

        console.log('Comment submitted successfully');
        success = true;

        // Special handling for replies - make sure they appear under parent comments correctly
        if (replyTo?._id) {
          console.log('Processing reply to comment:', replyTo._id);
          // Find the newly added reply in the response
          const newReply = updatedPost.comments.find(
            (c) =>
              c.user?._id === user.id &&
              c.content === trimmedComment &&
              !previousComments.some((pc) => pc._id === c._id)
          );

          if (newReply) {
            console.log('Found new reply comment:', newReply._id);
            // Create a modified comments array where replies are properly nested
            const modifiedComments = updatedPost.comments
              .map((c) => {
                // If this is the parent comment that was replied to
                if (c._id === replyTo._id) {
                  return {
                    ...c,
                    replies: [
                      ...(c.replies || []),
                      {
                        ...newReply,
                        parentCommentId: replyTo._id,
                      },
                    ],
                  };
                }
                // Skip the loose reply comment that should be nested
                if (newReply && c._id === newReply._id) {
                  return null;
                }
                return c;
              })
              .filter(Boolean) as Comment[];

            // Update with our modified comments structure
            onComment({
              ...updatedPost,
              comments: modifiedComments,
            });
          } else {
            onComment(updatedPost);
          }
        } else {
          // For regular comments (not replies), just pass the updated post
          onComment(updatedPost);
        }

        // Try to send notifications for comments, but handle errors gracefully
        try {
          // Send notification for reply
          if (replyTo?.user?._id && replyTo.user._id !== user.id) {
            console.log('Sending reply notification to:', replyTo.user._id);
            await postService.sendNotification({
              type: 'comment_reply',
              commentId: replyTo._id,
              userId: replyTo.user._id, // Using userId as expected by the API
            });
          }
          // Send notification for comment to post owner
          else if (!replyTo && post.user?._id && post.user._id !== user.id) {
            // Make sure there are comments before trying to access the last one
            const lastComment =
              updatedPost.comments && updatedPost.comments.length > 0
                ? updatedPost.comments[updatedPost.comments.length - 1]
                : null;

            if (lastComment && lastComment._id) {
              console.log(
                'Sending comment notification to post owner:',
                post.user._id
              );
              await postService.sendNotification({
                type: 'new_comment',
                commentId: lastComment._id,
                userId: post.user._id, // Using userId as expected by the API
              });
            }
          }
        } catch (notificationError: any) {
          // Just log notification errors but don't block the comment from being posted
          console.log(
            'Notification failed but comment was posted:',
            notificationError.message || 'Unknown error'
          );
        }

        setReplyTo(null);

        // Scroll to bottom after a short delay to ensure the keyboard is dismissed
        setTimeout(
          () => {
            scrollViewRef.current?.scrollToEnd({ animated: true });
          },
          Platform.OS === 'ios' ? 300 : 150
        );

        break; // Exit the retry loop on success
      } catch (error: any) {
        console.error(
          `Error submitting comment [attempt ${retries + 1}/${MAX_RETRIES + 1}]:`,
          {
            error: error.message,
            code: error.code,
            status: error.response?.status,
            responseData: error.response?.data,
          }
        );

        // If this is the last retry, show error and restore comment
        if (retries === MAX_RETRIES) {
          Alert.alert(
            'Comment Error',
            "Your comment couldn't be posted. Would you like to try again?",
            [
              {
                text: 'Cancel',
                style: 'cancel',
              },
              {
                text: 'Try Again',
                onPress: () => {
                  setNewComment(savedComment);
                  setIsSubmitting(false);
                },
              },
            ]
          );
        } else {
          // Wait before retry with exponential backoff
          const delay = 1000 * Math.pow(2, retries);
          console.log(`Retrying in ${delay}ms...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
          retries++;
        }
      }
    }

    setIsSubmitting(false);
  };

  const handleReport = async (commentId: string) => {
    try {
      await postService.reportComment(post._id, commentId);
      Alert.alert('Success', 'Comment reported successfully');
    } catch (error) {
      console.error('Error reporting comment:', error);
      Alert.alert('Error', 'Failed to report comment. Please try again.');
    }
  };

  const handleLikeComment = async (
    commentId: string,
    isReply: boolean = false,
    parentCommentId: string | null = null,
    emoji?: string
  ): Promise<void> => {
    const likeKey = isReply ? `${parentCommentId}-${commentId}` : commentId;
    if (isLikingComment[likeKey] || !user?.id) return;

    try {
      setIsLikingComment((prev) => ({ ...prev, [likeKey]: true }));

      const updatedComments = previousComments.map((comment) => {
        if (isReply && comment._id === parentCommentId) {
          return {
            ...comment,
            replies: comment.replies?.map((reply) => {
              if (reply._id === commentId) {
                const currentLikes = reply.likes || [];
                const isLiked = currentLikes.some(
                  (like) => like._id === user.id
                );
                return {
                  ...reply,
                  likes: isLiked
                    ? currentLikes.filter((like) => like._id !== user.id)
                    : [
                        ...currentLikes,
                        {
                          _id: user.id,
                          username: user.username,
                          profilePicture: user.profilePicture,
                        } as SimplifiedUser,
                      ],
                  emoji: emoji || '❤️',
                };
              }
              return reply;
            }),
          };
        } else if (!isReply && comment._id === commentId) {
          const currentLikes = comment.likes || [];
          const isLiked = currentLikes.some((like) => like._id === user.id);
          return {
            ...comment,
            likes: isLiked
              ? currentLikes.filter((like) => like._id !== user.id)
              : [
                  ...currentLikes,
                  {
                    _id: user.id,
                    username: user.username,
                    profilePicture: user.profilePicture,
                  } as SimplifiedUser,
                ],
            emoji: emoji || '❤️',
          };
        }
        return comment;
      });

      onComment({
        ...post,
        comments: updatedComments,
      });

      // Send notification to comment owner
      const comment = isReply
        ? previousComments
            .find((c) => c._id === parentCommentId)
            ?.replies?.find((r) => r._id === commentId)
        : previousComments.find((c) => c._id === commentId);

      if (comment?.user?._id && user && comment.user._id !== user.id) {
        try {
          await postService.sendNotification({
            type: 'comment_reaction',
            commentId: commentId,
            userId: comment.user._id,
          });
        } catch (error) {
          console.log(
            'Failed to send like notification, but like was registered:',
            error
          );
        }
      }
    } catch (error) {
      console.error('Error liking comment:', error);
      Alert.alert('Error', 'Failed to like comment. Please try again.');
    } finally {
      setIsLikingComment((prev) => ({ ...prev, [likeKey]: false }));
    }
  };

  const handleEmojiSelect = async (emoji: string) => {
    if (!showEmojiPicker || !user?.id) return;

    const { commentId, isReply, parentCommentId } = showEmojiPicker;
    await handleLikeComment(commentId, isReply, parentCommentId || null, emoji);
    setShowEmojiPicker(null);
  };

  const handleReply = (comment: Comment) => {
    if (!comment?.user?._id || !comment?.user?.username || !user?.id) return;

    console.log(
      'PostComments: Handling reply to',
      comment.user.username,
      comment.parentCommentId ? '(nested reply)' : '(top-level comment)'
    );

    // Provide immediate haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Call the parent's onReply if provided, otherwise handle internally
    if (onReply) {
      // Make sure we force an update by creating a new object
      onReply({ ...comment });
    } else {
      // Update the reply context without clearing the comment text
      // Force a state update by creating a new object
      setReplyTo({ ...comment });

      // Ensure the parent comment is expanded if replying to a nested reply
      if (comment.parentCommentId) {
        console.log(
          'Expanding parent comment for nested reply:',
          comment.parentCommentId
        );
        setExpandedComments((prev) => ({
          ...prev,
          [comment.parentCommentId as string]: true, // Force parent comment to expand
        }));
      }

      // Focus the input field with minimal delay
      setTimeout(() => {
        inputRef.current?.focus();
      }, 10);
    }
  };

  // Insert mention into comment
  const handleMentionSelect = (username: string) => {
    if (!mentionQuery) return;

    const regex = new RegExp(`@${mentionQuery}$`);
    const updatedComment = newComment.replace(regex, `@${username} `);
    setNewComment(updatedComment);
    setMentionQuery(null);
    setFilteredUsers([]);

    // Focus the input after selection
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  // Insert hashtag into comment
  const handleHashtagSelect = (hashtag: string) => {
    if (!hashtagQuery) return;

    const regex = new RegExp(`#${hashtagQuery}$`);
    const updatedComment = newComment.replace(regex, `#${hashtag} `);
    setNewComment(updatedComment);
    setHashtagQuery(null);

    // Focus the input after selection
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  const handleDeleteComment = async (
    commentId: string,
    isReply: boolean = false,
    parentCommentId?: string
  ) => {
    try {
      console.log('Deleting comment:', { commentId, isReply, parentCommentId });

      // If this is a parent comment, add a confirmation dialog since it will delete all replies too
      const commentWithReplies = post.comments?.find(
        (c) => c._id === commentId
      );
      if (
        !isReply &&
        commentWithReplies?.replies &&
        commentWithReplies.replies.length > 0
      ) {
        Alert.alert(
          'Delete Comment',
          'This will also delete all replies. Are you sure?',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: async () => {
                const updatedPost = await postService.deleteComment(
                  post._id,
                  commentId
                );
                onComment(updatedPost);
              },
            },
          ]
        );
      } else {
        // For replies or comments without replies, delete directly
        const updatedPost = await postService.deleteComment(
          post._id,
          commentId
        );
        onComment(updatedPost);
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
      Alert.alert('Error', 'Failed to delete comment');
    }
  };

  // Render suggestion UI for hashtags
  const renderHashtagSuggestions = () => {
    if (!hashtagQuery) return null;

    // Filter hashtags based on query
    const filteredTags = recentHashtags.filter((tag) =>
      tag.toLowerCase().includes(hashtagQuery.toLowerCase())
    );

    if (filteredTags.length === 0) return null;

    return (
      <View style={styles.suggestionsContainer}>
        <FlatList
          data={filteredTags}
          keyExtractor={(item, index) => `hashtag-${item}-${index}`}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.suggestionItem}
              onPress={() => handleHashtagSelect(item)}
            >
              <View style={styles.hashtagIconContainer}>
                <Text style={styles.hashtagIcon}>#</Text>
              </View>
              <Text
                style={[
                  styles.suggestionText,
                  { color: isDarkMode ? '#ffffff' : '#000000' },
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          )}
          style={{ maxHeight: 200 }}
        />
      </View>
    );
  };

  // Render suggestion UI for mentions
  const renderMentionSuggestions = () => {
    if (!mentionQuery || filteredUsers.length === 0) return null;

    return (
      <View style={styles.suggestionsContainer}>
        <FlatList
          data={filteredUsers}
          keyExtractor={(item, index) =>
            `mention-${item._id || item.username || index}`
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.suggestionItem}
              onPress={() => handleMentionSelect(item.username || '')}
            >
              <ProfileAvatar
                username={item.username || 'unknown'}
                profilePicture={item.profilePicture}
                size={32}
                rounded
                updatedAt={new Date().toISOString()}
              />
              <Text
                style={[
                  styles.suggestionText,
                  { color: isDarkMode ? '#ffffff' : '#000000' },
                ]}
              >
                {item.username}
              </Text>
            </TouchableOpacity>
          )}
          style={{ maxHeight: 200 }}
        />
      </View>
    );
  };

  // Input component (extract it for clarity)
  const renderInputArea = () => {
    return (
      <View style={styles.inputContainer}>
        {replyTo && replyTo.user && (
          <View style={styles.replyToContainer}>
            <View style={styles.replyInfo}>
              <Ionicons
                name="return-down-back-outline"
                size={14}
                color={isDarkMode ? '#ffffff99' : '#00000099'}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.replyText,
                  { color: isDarkMode ? '#ffffff99' : '#00000099' },
                ]}
              >
                Replying to{' '}
                <Text style={{ color: '#ae52e3', fontWeight: '600' }}>
                  @{replyTo.user.username || 'unknown'}
                </Text>
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setReplyTo(null)}
              style={styles.cancelReplyButton}
            >
              <Ionicons
                name="close"
                size={18}
                color={isDarkMode ? '#ffffff99' : '#00000099'}
              />
            </TouchableOpacity>
          </View>
        )}

        {/* Mention or hashtag suggestions */}
        {mentionQuery && renderMentionSuggestions()}
        {hashtagQuery && renderHashtagSuggestions()}

        <View style={styles.inputWrapper}>
          {/* Emoji button - opens native keyboard emoji selector */}
          <TouchableOpacity
            onPress={() => {
              inputRef.current?.focus();
              // This helps show the emoji keyboard on iOS
              if (Platform.OS === 'ios') {
                setTimeout(() => {
                  Keyboard.dismiss();
                  setTimeout(() => {
                    inputRef.current?.focus();
                  }, 100);
                }, 100);
              }
            }}
            style={styles.emojiButton}
          >
            <Ionicons
              name="happy-outline"
              size={24}
              color={isDarkMode ? '#ffffff99' : '#00000099'}
            />
          </TouchableOpacity>

          <TextInput
            ref={inputRef}
            value={newComment}
            onChangeText={setNewComment}
            placeholder={
              replyTo
                ? `Reply to @${replyTo.user?.username || 'user'}...`
                : 'Add a comment...'
            }
            placeholderTextColor={isDarkMode ? '#ffffff66' : '#00000066'}
            style={[
              styles.input,
              {
                color: isDarkMode ? '#ffffff' : '#000000',
                backgroundColor: isDarkMode ? '#1a1a1a' : '#f3f4f6',
              },
            ]}
            multiline={true}
            maxLength={1000}
            returnKeyType="default"
          />

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={isSubmitting || !newComment.trim()}
            style={[
              styles.submitButton,
              (!newComment.trim() || isSubmitting) && styles.disabledButton,
            ]}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Ionicons name="send" size={20} color="#ffffff" />
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Render a comment and its replies
  const renderComment = (item: Comment, index: number): JSX.Element | null => {
    if (!item?.user?._id || !item?.user?.username || !user?.id) {
      return null;
    }

    // Check if this comment has replies
    const hasReplies = Boolean(item.replies && item.replies.length > 0);
    // Check if it has multiple replies (more than 1)
    const hasMultipleReplies = Boolean(item.replies && item.replies.length > 1);

    // Is this comment expanded?
    const commentId = item._id || '';
    const isExpanded = expandedComments[commentId] ?? false;

    // Debug logging with force counter to track state
    console.log(`Rendering comment ${commentId}:`, {
      hasReplies,
      hasMultipleReplies,
      isExpanded,
      replyCount: item.replies?.length || 0,
      forceCounter: forceUpdateCounter,
    });

    return (
      <View key={`comment-${commentId}-${index}-${forceUpdateCounter}`}>
        <SwipeableComment
          comment={item}
          isReply={false}
          onReply={handleReply}
          onReport={handleReport}
          onDelete={handleDeleteComment}
          onLike={handleLikeComment}
          currentUserId={user.id}
          postOwnerId={post.user?._id}
          isDarkMode={isDarkMode}
        />

        {hasReplies && (
          <View style={styles.replyConnectionContainer}>
            {/* Always show the first reply */}
            {item.replies && item.replies.length > 0 && item.replies[0] && (
              <View
                key={`reply-${item.replies[0]._id}-0`}
                style={styles.replyWrapper}
              >
                <View
                  style={[
                    styles.replyConnector,
                    {
                      borderLeftColor: isDarkMode ? '#4B4B4B' : '#c0c0c0',
                      borderBottomColor: isDarkMode ? '#4B4B4B' : '#c0c0c0',
                    },
                  ]}
                />
                <View style={{ flex: 1 }}>
                  <SwipeableComment
                    comment={item.replies[0]}
                    isReply={true}
                    parentCommentId={commentId}
                    onReply={handleReply}
                    onReport={handleReport}
                    onDelete={handleDeleteComment}
                    onLike={handleLikeComment}
                    currentUserId={user.id}
                    postOwnerId={post.user?._id}
                    isDarkMode={isDarkMode}
                  />
                </View>
              </View>
            )}

            {/* Show additional replies only if expanded */}
            {isExpanded && hasMultipleReplies && item.replies && (
              <View style={styles.additionalRepliesContainer}>
                {item.replies.slice(1).map((reply, replyIndex) => {
                  if (!reply?.user?._id || !reply?.user?.username) {
                    return null;
                  }

                  return (
                    <View
                      key={`reply-${reply._id}-${replyIndex + 1}`}
                      style={styles.replyWrapper}
                    >
                      <View
                        style={[
                          styles.replyConnector,
                          {
                            borderLeftColor: isDarkMode ? '#4B4B4B' : '#c0c0c0',
                            borderBottomColor: isDarkMode
                              ? '#4B4B4B'
                              : '#c0c0c0',
                          },
                        ]}
                      />

                      <View style={{ flex: 1 }}>
                        <SwipeableComment
                          comment={reply}
                          isReply={true}
                          parentCommentId={commentId}
                          onReply={handleReply}
                          onReport={handleReport}
                          onDelete={handleDeleteComment}
                          onLike={handleLikeComment}
                          currentUserId={user.id}
                          postOwnerId={post.user?._id}
                          isDarkMode={isDarkMode}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Show toggle button only if there are more than 1 reply */}
            {hasMultipleReplies && (
              <TouchableOpacity
                onPress={() => toggleCommentExpansion(commentId)}
                style={[
                  styles.toggleButton,
                  {
                    backgroundColor: isDarkMode
                      ? isExpanded
                        ? 'rgba(75, 151, 255, 0.15)'
                        : 'rgba(75, 151, 255, 0.25)'
                      : isExpanded
                        ? 'rgba(15, 98, 254, 0.12)'
                        : 'rgba(15, 98, 254, 0.18)',
                    borderColor: isDarkMode
                      ? 'rgba(75, 151, 255, 0.3)'
                      : 'rgba(15, 98, 254, 0.2)',
                  },
                ]}
              >
                <Ionicons
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={isDarkMode ? '#4B97FF' : '#0F62FE'}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.toggleButtonText,
                    { color: isDarkMode ? '#5BA4FF' : '#0F62FE' },
                  ]}
                >
                  {isExpanded
                    ? 'Show less'
                    : `Show ${(item.replies?.length || 0) - 1} more ${(item.replies?.length || 0) - 1 === 1 ? 'reply' : 'replies'}`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
  };

  // Render likes modal
  const renderLikesModal = () => {
    return (
      <Modal
        visible={likeModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setLikeModalVisible(false)}
      >
        <SafeAreaView
          style={[
            styles.modalContainer,
            { backgroundColor: isDarkMode ? '#000000' : '#ffffff' },
          ]}
        >
          <View
            style={[
              styles.modalHeader,
              { borderBottomColor: isDarkMode ? '#333333' : '#e5e5e5' },
            ]}
          >
            <Text
              style={[
                styles.modalTitle,
                { color: isDarkMode ? '#ffffff' : '#000000' },
              ]}
            >
              Likes
            </Text>
            <TouchableOpacity
              onPress={() => setLikeModalVisible(false)}
              style={styles.closeButton}
            >
              <Ionicons
                name="close"
                size={24}
                color={isDarkMode ? '#ffffff' : '#000000'}
              />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {post.likes && post.likes.length > 0 ? (
              post.likes.map((like, index) => (
                <TouchableOpacity
                  key={`like-${like._id || index}`}
                  style={styles.likeItem}
                  onPress={() => {
                    setLikeModalVisible(false);
                    router.push(`/profile?userId=${like._id}`);
                    // navigation.navigate('Profile', { userId: like._id });
                  }}
                >
                  <ProfileAvatar
                    username={like.username || 'Unknown'}
                    profilePicture={like.profilePicture}
                    size={40}
                    updatedAt={new Date().toISOString()}
                    rounded={true}
                  />
                  <Text
                    style={[
                      styles.likeUsername,
                      { color: isDarkMode ? '#ffffff' : '#000000' },
                    ]}
                  >
                    {like.username}
                  </Text>
                </TouchableOpacity>
              ))
            ) : (
              <Text
                style={{
                  fontFamily: 'Roobert-Regular',
                  fontSize: 14,
                  textAlign: 'center',
                  marginTop: 20,
                  color: isDarkMode ? '#ffffff99' : '#00000099',
                }}
              >
                No likes yet
              </Text>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  };

  // Improved rendering logic for comments
  // Always prioritize showing post.comments first, then fall back to previousComments
  const commentsToDisplay =
    post.comments?.length > 0
      ? post.comments
      : previousComments?.length > 0
        ? previousComments
        : [];

  // Log state for debugging
  console.log('PostComments render state:', {
    commentsCount: post.comments?.length || 0,
    isLoading: isLoadingComments,
    previousCommentsCount: previousComments?.length || 0,
    displayCount: commentsToDisplay.length,
    postId: post._id,
    forceUpdateCounter,
  });

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#000000' : '#ffffff' },
      ]}
    >
      {/* Comments List with improved loading state */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.commentsList}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 150, minHeight: 200 }}
        keyboardShouldPersistTaps="handled"
        onScrollBeginDrag={Keyboard.dismiss}
      >
        {isLoadingComments && commentsToDisplay.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator
              size="small"
              color={isDarkMode ? '#ffffff' : '#000000'}
              style={{ marginBottom: 10 }}
            />
            <Text
              style={[
                styles.loadingText,
                { color: isDarkMode ? '#ffffff99' : '#00000099' },
              ]}
            >
              Loading comments...
            </Text>
          </View>
        ) : commentsToDisplay.length > 0 ? (
          commentsToDisplay.map((comment, index) =>
            renderComment(comment, index)
          )
        ) : (
          <View style={styles.noCommentsContainer}>
            <Text
              style={[
                styles.noCommentsText,
                { color: isDarkMode ? '#ffffff99' : '#00000099' },
              ]}
            >
              No comments yet. Be the first to comment!
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Comment input field - fixed position at bottom */}
      {!hideInput && (
        <View
          style={[
            styles.commentBottom,
            {
              backgroundColor: isDarkMode ? '#000000' : '#ffffff',
              borderTopColor: isDarkMode ? '#333333' : '#e5e5e5',
              paddingBottom: Platform.OS === 'ios' ? 20 : 10,
            },
          ]}
        >
          {renderInputArea()}
        </View>
      )}

      {/* Likes modal */}
      {renderLikesModal()}
    </View>
  );
};

export default PostComments;

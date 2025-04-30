import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { MainStackParamList } from '../../types/navigation';
import ProfileAvatar from '../Common/ProfileAvatar';
import { Comment } from '../../types/post';
import * as Haptics from 'expo-haptics';
import { format, formatDistanceToNow } from 'date-fns';
import HashtagText from '../Common/HashtagText';
import SwipeableItem, { SwipeableItemRef } from '../Common/SwipeableItem';
import PopUpModal from '../Common/PopUpModal';
import { router } from 'expo-router';

interface SwipeableCommentProps {
  comment: Comment;
  isReply?: boolean;
  parentCommentId?: string;
  onReply: (comment: Comment) => void;
  onReport: (commentId: string) => void;
  onDelete: (
    commentId: string,
    isReply?: boolean,
    parentCommentId?: string
  ) => void;
  onLike: (
    commentId: string,
    isReply?: boolean,
    parentCommentId?: string | null,
    emoji?: string
  ) => void;
  currentUserId: string | undefined;
  postOwnerId?: string | undefined; // ID of the post owner
  isDarkMode: boolean;
}

const SwipeableComment: React.FC<SwipeableCommentProps> = ({
  comment,
  isReply = false,
  parentCommentId,
  onReply,
  onReport,
  onDelete,
  onLike,
  currentUserId,
  postOwnerId,
  isDarkMode,
}) => {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const swipeableRef = useRef<SwipeableItemRef>(null);
  const isLiked =
    comment.likes?.some((like) => like._id === currentUserId) || false;
  const isCommentOwner = comment.user?._id === currentUserId;

  // State for modals
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  const handleDelete = () => {
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    onDelete(comment._id, isReply, parentCommentId);
    setShowDeleteModal(false);
  };

  const handleReport = () => {
    setShowReportModal(true);
  };

  const confirmReport = () => {
    onReport(comment._id);
    setShowReportModal(false);
  };

  const getFormattedTime = (timestamp: string) => {
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diffInHours = Math.abs(now.getTime() - date.getTime()) / 36e5;

      if (diffInHours < 24) {
        // Remove the "about" prefix from the formatted time
        const formattedTime = formatDistanceToNow(date, { addSuffix: true });
        return formattedTime.replace('about ', '');
      } else {
        return format(date, 'MMM d');
      }
    } catch (error) {
      return '';
    }
  };

  // The main content of the comment that will be inside the SwipeableItem
  const renderCommentContent = () => (
    <View
      style={[
        styles(isDarkMode).commentContainer,
        { backgroundColor: isDarkMode ? '#000000' : '#ffffff' },
      ]}
    >
      <View style={styles(isDarkMode).userInfo}>
        <Pressable
          onPress={() => {
            if (comment.user?._id) {
              router.push({
                pathname: '/profile',
                params: { userId: comment.user._id },
              });
            }
          }}
        >
          <ProfileAvatar
            username={comment.user?.username || 'Unknown'}
            profilePicture={comment.user?.profilePicture}
            size={isReply ? 24 : 30}
            updatedAt={new Date().toISOString()}
            rounded={false}
          />
        </Pressable>

        <View style={styles(isDarkMode).commentContent}>
          <View style={styles(isDarkMode).commentRow}>
            <View
              style={[
                styles(isDarkMode).commentBubble,
                { backgroundColor: isDarkMode ? '#1a1a1a' : '#f3f4f6' },
              ]}
            >
              <View
                style={[
                  styles(isDarkMode).commentRow,
                  { alignItems: 'center' },
                ]}
              >
                <Pressable
                  onPress={() => {
                    if (comment.user?._id) {
                      router.push({
                        pathname: '/profile',
                        params: { userId: comment.user._id },
                      });
                      // navigation.navigate('Profile', {
                      //   userId: comment.user._id,
                      // });
                    }
                  }}
                >
                  <Text
                    style={[
                      styles(isDarkMode).username,
                      {
                        color: isDarkMode ? '#ffffff' : '#000000',
                        fontSize: isReply ? 14 : 14,
                      },
                    ]}
                  >
                    {comment.user?.username || 'Unknown'}
                    {'\u00A0\u00A0\u00A0'}
                  </Text>
                </Pressable>

                <HashtagText
                  text={comment.content}
                  style={{
                    ...styles(isDarkMode).commentText,
                    color: isDarkMode ? '#ffffffDD' : '#000000DD', // Improved contrast
                    fontSize: isReply ? 14 : 14,
                  }}
                  hashtagStyle={{
                    color: isDarkMode ? '#4B97FF' : '#0F62FE',
                    fontWeight: '600',
                  }}
                  onHashtagPress={(tag) =>
                    router.push({
                      pathname: '/hashtag-results',
                      params: { tag },
                    })
                  }
                />
              </View>
            </View>

            <View style={styles(isDarkMode).rightContainer}>
              {/* Like button in top right corner */}
              {currentUserId !== comment.user?._id && (
                <TouchableOpacity
                  onPress={() =>
                    onLike(comment._id, isReply, parentCommentId || null)
                  }
                  onLongPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  }}
                  style={styles(isDarkMode).likeButton}
                >
                  <Ionicons
                    name={isLiked ? 'heart' : 'heart-outline'}
                    size={isReply ? 16 : 16}
                    color={
                      isLiked ? '#FF3B80' : isDarkMode ? '#ffffff' : '#000000'
                    }
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Comment actions and likes */}
          <View style={styles(isDarkMode).commentFooter}>
            <View style={styles(isDarkMode).commentActions}>
              {/* First show likes count */}
              {comment.likes && comment.likes.length > 0 && (
                <Text
                  style={[
                    styles(isDarkMode).actionText,
                    { color: isDarkMode ? '#ffffff66' : '#00000066' },
                  ]}
                >
                  {comment.likes.length}{' '}
                  {comment.likes.length === 1 ? 'like' : 'likes'}
                </Text>
              )}

              {/* Then show timestamp */}
              {comment.createdAt && (
                <Text
                  style={[
                    styles(isDarkMode).timestamp,
                    {
                      color: isDarkMode ? '#ffffff66' : '#00000066',
                      marginLeft: 8,
                    },
                  ]}
                >
                  {getFormattedTime(comment.createdAt)}
                </Text>
              )}

              {/* Reply button next to the date */}
              <TouchableOpacity
                onPress={() => {
                  // Provide immediate haptic feedback
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

                  // Force a new object to ensure state update
                  const commentCopy = { ...comment };

                  // Call the reply handler immediately
                  onReply(commentCopy);
                }}
                delayPressIn={0} // Remove delay before recognizing press
                activeOpacity={0.5}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={[
                  styles(isDarkMode).actionButton,
                  { paddingVertical: 8, paddingHorizontal: 8, marginLeft: 8 }, // Larger touch target with left margin
                ]}
              >
                <Text
                  style={[
                    styles(isDarkMode).actionText,
                    { color: isDarkMode ? '#ffffff99' : '#00000099' },
                  ]}
                >
                  Reply
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles(isDarkMode).container}>
      <SwipeableItem
        ref={swipeableRef}
        onDelete={isCommentOwner ? handleDelete : undefined}
        onAction={isCommentOwner ? undefined : handleReport}
        showDeleteAction={isCommentOwner}
        showCustomAction={!isCommentOwner}
        deleteIconName="trash-can-outline"
        deleteLabel="Delete"
        deleteColor="#FF3B30"
        actionIconName="flag-outline"
        actionLabel="Report"
        actionColor="#FF9500"
        containerStyle={{
          borderRadius: isReply ? 10 : 12,
          marginBottom: isReply ? 6 : 12,
        }}
        friction={2}
        rightThreshold={30}
        overshootRight={false}
      >
        {renderCommentContent()}
      </SwipeableItem>

      {/* Delete Confirmation Modal */}
      <PopUpModal
        visible={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
      >
        <View>
          <Text
            style={[
              styles(isDarkMode).modalTitle,
              { color: isDarkMode ? '#ffffff' : '#000000' },
            ]}
          >
            Delete Comment
          </Text>
          <Text
            style={[
              styles(isDarkMode).modalMessage,
              { color: isDarkMode ? '#ffffff99' : '#00000099' },
            ]}
          >
            Are you sure you want to delete this comment?
          </Text>
          <View style={styles(isDarkMode).modalButtonsContainer}>
            <TouchableOpacity
              style={[
                styles(isDarkMode).modalButton,
                styles(isDarkMode).cancelButton,
              ]}
              onPress={() => setShowDeleteModal(false)}
            >
              <Text style={styles(isDarkMode).cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles(isDarkMode).modalButton,
                styles(isDarkMode).deleteButton,
              ]}
              onPress={confirmDelete}
            >
              <Text style={styles(isDarkMode).deleteButtonText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </PopUpModal>

      {/* Report Confirmation Modal */}
      <PopUpModal
        visible={showReportModal}
        onClose={() => setShowReportModal(false)}
      >
        <View>
          <Text
            style={[
              styles(isDarkMode).modalTitle,
              { color: isDarkMode ? '#ffffff' : '#000000' },
            ]}
          >
            Report Comment
          </Text>
          <Text
            style={[
              styles(isDarkMode).modalMessage,
              { color: isDarkMode ? '#ffffff99' : '#00000099' },
            ]}
          >
            Do you want to report this comment?
          </Text>
          <View style={styles(isDarkMode).modalButtonsContainer}>
            <TouchableOpacity
              style={[
                styles(isDarkMode).modalButton,
                styles(isDarkMode).cancelButton,
              ]}
              onPress={() => setShowReportModal(false)}
            >
              <Text style={styles(isDarkMode).cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles(isDarkMode).modalButton,
                styles(isDarkMode).reportButton,
              ]}
              onPress={confirmReport}
            >
              <Text style={styles(isDarkMode).reportButtonText}>Report</Text>
            </TouchableOpacity>
          </View>
        </View>
      </PopUpModal>
    </View>
  );
};

const styles = (isDarkMode: boolean) =>
  StyleSheet.create({
    container: {
      position: 'relative',
      marginBottom: 0, // Margin handled by the SwipeableItem
    },
    commentContainer: {
      position: 'relative',
      paddingVertical: 0,
      paddingHorizontal: 14,
    },
    userInfo: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    commentContent: {
      flex: 1,
      marginLeft: 8,
    },
    rightContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 6,
      marginLeft: 8,
    },
    commentHeader: {
      marginBottom: 0,
    },
    commentRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
    },
    commentBubble: {
      padding: 10,
      borderRadius: 14,
      maxWidth: '90%',
    },
    username: {
      fontWeight: '600',
      fontFamily: 'Roobert-Medium',
    },
    timestamp: {
      fontSize: 11,
      fontFamily: 'Roobert-Regular',
      marginRight: 6,
    },
    commentText: {
      fontFamily: 'Roobert-Regular',
      lineHeight: 20,
    },
    commentFooter: {
      marginTop: 1,
    },
    likeButton: {
      padding: 4,
      alignSelf: 'flex-start',
    },
    emojiButton: {
      fontSize: 13,
    },
    commentActions: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    actionButton: {
      padding: 4,
    },
    actionText: {
      fontSize: 11,
      fontWeight: '600',
      fontFamily: 'Roobert-Regular',
    },
    likesContainer: {
      marginTop: 6,
    },
    // Modal styles
    modalTitle: {
      fontSize: 18,
      fontWeight: '600',
      marginBottom: 12,
      textAlign: 'center',
      fontFamily: 'Roobert-Medium',
    },
    modalMessage: {
      fontSize: 16,
      marginBottom: 20,
      textAlign: 'center',
      fontFamily: 'Roobert-Regular',
    },
    modalButtonsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 10,
    },
    modalButton: {
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 8,
      flex: 1,
      marginHorizontal: 8,
      alignItems: 'center',
    },
    cancelButton: {
      backgroundColor: isDarkMode ? '#3a3a3c' : '#e5e5ea',
    },
    deleteButton: {
      backgroundColor: '#FF3B30',
    },
    reportButton: {
      backgroundColor: '#FF9500',
    },
    cancelButtonText: {
      color: isDarkMode ? '#ffffff' : '#000000',
      fontWeight: '500',
      fontSize: 16,
      fontFamily: 'Roobert-Medium',
    },
    deleteButtonText: {
      color: '#ffffff',
      fontWeight: '500',
      fontSize: 16,
      fontFamily: 'Roobert-Medium',
    },
    reportButtonText: {
      color: '#ffffff',
      fontWeight: '500',
      fontSize: 16,
      fontFamily: 'Roobert-Medium',
    },
  });

export default SwipeableComment;

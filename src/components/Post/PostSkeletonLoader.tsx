import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import SkeletonLoader from '../Common/SkeletonLoader';
import { useTheme } from '../../context/ThemeContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * Skeleton loader specifically for the PostScreen
 * Shows loading placeholders for user info, image/media, actions, caption and comments
 */
const PostSkeletonLoader: React.FC = () => {
  const { isDarkMode } = useTheme();
  
  return (
    <View style={[styles.container, { backgroundColor: isDarkMode ? '#000000' : '#ffffff' }]}>
      {/* Empty Header with menu button */}
      <View style={[styles.emptyHeader, { backgroundColor: isDarkMode ? '#000000' : '#ffffff' }]}>
        <View style={styles.headerContent}>
          <View style={{ flex: 1 }} />
          <SkeletonLoader width={24} height={24} borderRadius={12} style={styles.menuButton} />
        </View>
      </View>
      
      {/* Media Content */}
      <SkeletonLoader width={SCREEN_WIDTH} height={SCREEN_WIDTH} borderRadius={0} />
      
      {/* User Info and Actions Row */}
      <View style={styles.userInfoActionsRow}>
        <View style={styles.userInfo}>
          <SkeletonLoader width={35} height={35} borderRadius={10} style={styles.avatar} />
          <View style={styles.userMetadata}>
            <SkeletonLoader width={120} height={16} style={styles.usernameLoader} />
            <SkeletonLoader width={80} height={12} style={styles.metadataLoader} />
          </View>
        </View>
        
        <View style={styles.actions}>
          <SkeletonLoader width={24} height={24} borderRadius={12} style={styles.actionButton} />
          <SkeletonLoader width={20} height={20} borderRadius={10} style={styles.actionButton} />
          <SkeletonLoader width={23} height={23} borderRadius={11.5} style={styles.actionButton} />
        </View>
      </View>
      
      {/* Post Details */}
      <View style={styles.postDetails}>
        <SkeletonLoader width={180} height={13} style={styles.likesLabel} />
        <SkeletonLoader width="90%" height={15} style={styles.captionLine} />
        <SkeletonLoader width="75%" height={15} style={styles.captionLine} />
        <SkeletonLoader width="40%" height={15} style={styles.captionLine} />
      </View>
      
      {/* Comments Section */}
      <View style={styles.commentsContainer}>
        <View style={styles.commentItem}>
          <SkeletonLoader width={30} height={30} borderRadius={15} style={styles.commentAvatar} />
          <View style={styles.commentContent}>
            <SkeletonLoader width={100} height={14} style={styles.commentUsername} />
            <SkeletonLoader width="85%" height={12} style={styles.commentText} />
            <SkeletonLoader width="40%" height={12} style={styles.commentText} />
          </View>
        </View>
        
        <View style={styles.commentItem}>
          <SkeletonLoader width={30} height={30} borderRadius={15} style={styles.commentAvatar} />
          <View style={styles.commentContent}>
            <SkeletonLoader width={120} height={14} style={styles.commentUsername} />
            <SkeletonLoader width="70%" height={12} style={styles.commentText} />
          </View>
        </View>
        
        <View style={styles.commentItem}>
          <SkeletonLoader width={30} height={30} borderRadius={15} style={styles.commentAvatar} />
          <View style={styles.commentContent}>
            <SkeletonLoader width={90} height={14} style={styles.commentUsername} />
            <SkeletonLoader width="90%" height={12} style={styles.commentText} />
            <SkeletonLoader width="50%" height={12} style={styles.commentText} />
          </View>
        </View>
      </View>
      
      {/* Fixed Comment Input */}
      <View style={[styles.fixedCommentInput, { backgroundColor: isDarkMode ? '#000000' : '#ffffff' }]}>
        <View style={styles.fixedInputWrapper}>
          <SkeletonLoader width={36} height={36} borderRadius={18} style={styles.emojiButton} />
          <SkeletonLoader 
            width="75%" 
            height={40} 
            borderRadius={20} 
            style={{
              ...styles.fixedInput, 
              backgroundColor: isDarkMode ? '#1a1a1a' : '#f3f4f6'
            }} 
          />
          <SkeletonLoader width={36} height={36} borderRadius={18} style={styles.fixedSubmitButton} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyHeader: {
    height: 70,
    width: '100%',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#33333333',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 30,
    height: '100%',
  },
  menuButton: {
    marginRight: 8,
  },
  userInfoActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    marginRight: 12,
  },
  userMetadata: {
    flex: 1,
    justifyContent: 'center',
  },
  usernameLoader: {
    marginBottom: 4,
  },
  metadataLoader: {
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  actionButton: {
    marginLeft: 12,
  },
  postDetails: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#33333333',
  },
  likesLabel: {
    marginBottom: 12,
  },
  captionLine: {
    marginBottom: 8,
  },
  commentsContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 80,
  },
  commentItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  commentAvatar: {
    marginRight: 10,
  },
  commentContent: {
    flex: 1,
  },
  commentUsername: {
    marginBottom: 4,
  },
  commentText: {
    marginBottom: 2,
  },
  fixedCommentInput: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 10,
    zIndex: 1000,
    minHeight: 60,
  },
  fixedInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  emojiButton: {
    marginRight: 8,
  },
  fixedInput: {
    flex: 1,
    marginRight: 8,
  },
  fixedSubmitButton: {
    marginLeft: 4,
  },
});

export default PostSkeletonLoader;

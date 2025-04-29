import React, { useState, useEffect, useRef } from 'react';
import { formatDistanceToNow } from 'date-fns';
import ParsedText from 'react-native-parsed-text';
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
  Linking,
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

interface PostCommentsProps {
  post: Post & {
    likes: SimplifiedUser[];
    comments: Comment[];
  };
  onComment: (updatedPost: Post & { 
    likes: SimplifiedUser[];
    comments: Comment[];
  }) => void;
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
    backgroundColor: 'transparent'
  },
  suggestionsContainer: {
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e5e5'
  },
  suggestionText: {
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    marginLeft: 10
  },
  hashtagIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e5e5e5',
    justifyContent: 'center',
    alignItems: 'center'
  },
  hashtagIcon: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000000'
  },
  inputContainer: {
    width: '100%'
  },
  replyToContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8
  },
  replyInfo: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  replyText: {
    fontSize: 13,
    fontFamily: 'Roobert-Regular'
  },
  cancelReplyButton: {
    padding: 4
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%'
  },
  emojiButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center'
  },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
    maxHeight: 100,
    marginRight: 8
  },
  submitButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ae52e3',
    justifyContent: 'center',
    alignItems: 'center'
  },
  disabledButton: {
    opacity: 0.5,
    backgroundColor: '#999999'
  },
  mainContainer: {
    flex: 1,
  },
  commentsList: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24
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
    paddingVertical: 32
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
    elevation: 3
  },
  replyWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    position: 'relative',
    marginTop: 4,
    marginBottom: 4
  },
  replyConnector: {
    position: 'absolute',
    left: -15,
    top: 16,
    width: 25,
    height: 20,
    borderLeftWidth: 2.5,
    borderBottomWidth: 2.5,
    borderBottomLeftRadius: 10
  },
  replyConnectionContainer: {
    marginLeft: 30,
    marginTop: -4,
    paddingBottom: 8,
  },
  additionalRepliesContainer: {
    marginTop: 4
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
    fontWeight: '600'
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
    padding: 8
  },
  modalContent: {
    flex: 1,
    padding: 16
  },
  likeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8
  },
  likeUsername: {
    fontFamily: 'Roobert-Medium',
    marginLeft: 12,
    fontSize: 15,
  },
  loadingIndicator: {
    marginVertical: 20
  },
  commentContainer: {
    marginVertical: 8,
  },
  replyContainer: {
    marginLeft: 16,
    paddingLeft: 12,
    borderLeftWidth: 1,
    borderLeftColor: '#dddddd33',
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatarContainer: {
    marginRight: 8,
  },
  commentContent: {
    flex: 1,
  },
  commentMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  username: {
    fontWeight: '600',
    fontSize: 14,
    flex: 1,
  },
  deleteButton: {
    padding: 6,
  },
  commentText: {
    fontSize: 15,
    marginTop: 2,
    lineHeight: 20,
  },
  commentFooter: {
    flexDirection: 'row',
    marginTop: 4,
    alignItems: 'center',
  },
  timestamp: {
    fontSize: 12,
    color: '#888888',
    marginRight: 12,
  },
  replyButton: {
    marginLeft: 'auto',
  },
  replyButtonText: {
    fontSize: 12,
    color: '#ae52e3',
    fontWeight: '500',
  },
  repliesContainer: {
    marginTop: 4,
    marginLeft: 24,
  },
  showMoreButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginVertical: 4,
  },
  showMoreText: {
    fontSize: 13,
    color: '#ae52e3',
    fontWeight: '500',
  },
  mention: {
    color: '#ae52e3',
    fontWeight: '500',
  },
  hashtag: {
    color: '#ae52e3',
    fontWeight: '500',
  },
  link: {
    color: '#3b82f6',
    textDecorationLine: 'underline',
  },
  noCommentsSubtext: {
    fontSize: 14,
    marginTop: 4,
  }
});

// IMPORTANT FIX: Changed from const PostComments to export const PostComments
// This is a named export which should match how it's imported in PostCommentsDrawer
export const PostComments: React.FC<PostCommentsProps> = ({
    post,
    onComment,
    currentUser,
    hideInput = false,
    onReply,
    isInitialRender = false
  }) => {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const { themeMode } = useTheme();
  const { user } = useAuth();
  // Check if user is admin (or post owner) as a fallback
  const isUserAdmin = user?.id === post.user?._id;
  const isDarkMode = themeMode === 'dark';

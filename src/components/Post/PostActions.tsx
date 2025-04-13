import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Share,
  Animated,
  Dimensions,
  StatusBar,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import postService from '../../services/postService';
import { Post } from '../../types/post';
import LikeAvatarGroup from '../Common/LikeAvatarGroup';
import PostComments from './PostComments';
import { SafeAreaView } from 'react-native-safe-area-context';

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');

interface PostActionsProps {
  post: Post;
  user: any; // Using any for now, should match your user type
  isDark: boolean;
  onPostUpdate?: (updatedPost: Partial<Post>) => void;
}

const PostActions: React.FC<PostActionsProps> = ({
  post,
  user,
  isDark,
  onPostUpdate,
}) => {
  const [isLiking, setIsLiking] = useState(false);
  const [commentsVisible, setCommentsVisible] = useState(false);
  const commentsHeight = React.useRef(new Animated.Value(0)).current;

  const handleLike = async () => {
    if (isLiking || !post?._id || !user?.id) return;
    try {
      setIsLiking(true);
      const updatedPost = await postService.likePost(post._id);
      onPostUpdate?.({
        liked: updatedPost.liked,
        likesCount: updatedPost.likesCount,
        likes: updatedPost.likes
      });
    } catch (error) {
      console.error('Error liking post:', error);
    } finally {
      setIsLiking(false);
    }
  };

  const handleShare = async () => {
    try {
      const postUrl = `https://vestigeapp.com/post/${post._id}`;
      await Share.share({
        message: postUrl,
        url: postUrl,
      });
    } catch (error) {
      console.error('Error sharing post:', error);
    }
  };

  return (
    <>
      <View style={styles.actions}>
        <TouchableOpacity 
          onPress={handleLike}
          style={styles.actionButton}
          disabled={isLiking}
        >
          <MaterialCommunityIcons 
            name={post.liked ? "heart" : "heart-outline"}
            size={24} 
            color={post.liked ? '#EF4444' : (isDark ? '#FFFFFF' : '#000000')}
          />
          {post.likesCount > 0 && (
            <Text style={[styles.actionCount, { color: isDark ? '#FFFFFF' : '#000000' }]}>
              {post.likesCount}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => {
            setCommentsVisible(true);
            Animated.spring(commentsHeight, {
              toValue: 1,
              useNativeDriver: true,
            }).start();
          }}
          style={styles.actionButton}
        >
          <MaterialCommunityIcons 
            name="comment-outline" 
            size={24} 
            color={isDark ? '#FFFFFF' : '#000000'} 
          />
          {post.commentsCount > 0 && (
            <Text style={[styles.actionCount, { color: isDark ? '#FFFFFF' : '#000000' }]}>
              {post.commentsCount}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={handleShare}
          style={styles.actionButton}
        >
          <MaterialCommunityIcons 
            name="share-variant" 
            size={24} 
            color={isDark ? '#FFFFFF' : '#000000'} 
          />
        </TouchableOpacity>
      </View>

      {commentsVisible && (
        <Animated.View
          style={[
            styles.commentsOverlay,
            {
              opacity: commentsHeight.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 1],
              }),
            },
          ]}
        >
          <StatusBar barStyle="light-content" />
          <SafeAreaView style={styles.commentsContent} edges={['top']}>
            <View style={styles.commentsHeader}>
              <Text style={[styles.commentsTitle, { color: isDark ? '#FFFFFF' : '#000000' }]}>Comments</Text>
              <TouchableOpacity 
                style={styles.chevronButton}
                onPress={() => {
                  setCommentsVisible(false);
                  Animated.spring(commentsHeight, {
                    toValue: 0,
                    useNativeDriver: true,
                  }).start();
                }}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={24}
                  color={isDark ? '#FFFFFF' : '#000000'}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.likesContainer}>
              <View>
                {post.likes && post.likes.length > 0 ? (
                  <LikeAvatarGroup 
                    likes={post.likes} 
                    maxDisplay={8} 
                    isDarkMode={isDark}
                  />
                ) : (
                  <Text style={[styles.noLikesText, { color: isDark ? '#FFFFFF' : '#000000' }]}>
                    Nobody has liked this yet
                  </Text>
                )}
              </View>
            </View>

            <PostComments
              post={post}
              onComment={(updatedPost) => {
                onPostUpdate?.({
                  ...updatedPost,
                  user: post.user
                });
              }}
              currentUser={user}
              insideScrollView={true} // Fix for nested VirtualizedLists error
            />
          </SafeAreaView>
        </Animated.View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  actionCount: {
    marginLeft: 4,
    fontSize: 18,
    fontFamily: 'Roobert-Regular',
  },
  commentsOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.95)',
    zIndex: 20,
  },
  commentsContent: {
    flex: 1,
    backgroundColor: '#000',
  },
  commentsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#000',
  },
  commentsTitle: {
    fontFamily: 'Roobert-Medium',
    fontSize: 20,
    fontWeight: '600',
  },
  chevronButton: {
    padding: 8,
  },
  likesContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  noLikesText: {
    fontFamily: 'Roobert-Regular',
    fontSize: 16,
    paddingVertical: 8,
  },
});

export default PostActions;

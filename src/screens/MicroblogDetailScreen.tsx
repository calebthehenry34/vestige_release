import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  Text,
  TouchableOpacity,
  Platform,
  Animated,
  Share,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { MainStackScreenProps } from '../types/navigation';
import {
  Post as PostType,
  isMicroblogPost,
  isMicroblogPreviewPost,
} from '../types/post';
import ProfileAvatar from '../components/Common/ProfileAvatar';
import { format } from 'date-fns';
import PostComments from '../components/Post/PostComments';
import LikeAvatarGroup from '../components/Common/LikeAvatarGroup';
import postService from '../services/postService';
import { LinearGradient } from 'expo-linear-gradient';
import ContextMenu from '../components/Common/ContextMenu';
import { router } from 'expo-router';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

type Props = MainStackScreenProps<'MicroblogDetail'>;

const MicroblogDetailScreen: React.FC<Props> = ({ route }) => {
  const { themeMode } = useTheme();
  const { user } = useAuth();
  const isDark = themeMode === 'dark';
  const [post, setPost] = useState<PostType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentsVisible, setCommentsVisible] = useState(false);
  const [isLiking, setIsLiking] = useState(false);

  const [showContextMenu, setShowContextMenu] = useState(false);
  const [showReturnToTop, setShowReturnToTop] = useState(false);
  const commentsHeight = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef<ScrollView>(null);

  const isOwner = post?.user?._id === user?.id;
  const isAdmin = user?.isAdmin === true;

  useEffect(() => {
    const fetchPost = async () => {
      try {
        setLoading(true);
        const fetchedPost = await postService.getPost(route.params.postId);
        setPost(fetchedPost);
        setError(null);
      } catch (err: any) {
        console.error('Error fetching post:', err);
        setError(err.message || 'Failed to load post');
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [route.params.postId]);

  const handleDelete = async () => {
    try {
      await postService.deletePost(post!._id);
      router.back();
    } catch (error) {
      console.error('Error deleting post:', error);
      Alert.alert('Error', 'Failed to delete post');
    }
  };

  const handleReport = () => {
    Alert.alert('Report', 'Post has been reported');
  };

  const menuItems =
    isOwner || isAdmin
      ? [
          {
            icon: 'delete-outline' as const,
            label: 'Delete Post',
            onPress: handleDelete,
            destructive: true,
          },
        ]
      : [
          {
            icon: 'flag-outline' as const,
            label: 'Report Post',
            onPress: handleReport,
            destructive: true,
          },
        ];

  if (loading) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
        ]}
      >
        <View style={styles.centered}>
          <ActivityIndicator
            size="large"
            color={isDark ? '#FFFFFF' : '#000000'}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !post) {
    return (
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
        ]}
      >
        <View style={styles.centered}>
          <Text
            style={[
              styles.errorText,
              { color: isDark ? '#FFFFFF' : '#000000' },
            ]}
          >
            {error || 'Post not found'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const getCoverImage = () => {
    if (!post.content) return null;
    if (isMicroblogPreviewPost(post.content)) {
      return post.content.coverImage || post.content.previewImage;
    }
    if (isMicroblogPost(post.content)) {
      return post.content.coverImage;
    }
    return null;
  };

  const getTitle = () => {
    if (post.content) {
      if (
        isMicroblogPreviewPost(post.content) ||
        isMicroblogPost(post.content)
      ) {
        return post.content.title || null;
      }
    }
    if (
      post.mediaType === 'microblog' ||
      post.mediaType === 'microblog_preview'
    ) {
      return post.title || null;
    }
    return null;
  };

  const coverImage = getCoverImage();
  const title = getTitle();

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <View style={styles.headerButtons}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={[
            styles.iconButton,
            {
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
            },
          ]}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setShowContextMenu(true)}
          style={[
            styles.iconButton,
            {
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
            },
          ]}
        >
          <MaterialCommunityIcons
            name="dots-vertical"
            size={18}
            color="#FFFFFF"
          />
        </TouchableOpacity>
      </View>
      <View style={{ flex: 1 }}>
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          onScroll={({ nativeEvent }) => {
            const scrollPosition = nativeEvent.contentOffset.y;
            const contentHeight = nativeEvent.contentSize.height;
            const screenHeight = nativeEvent.layoutMeasurement.height;

            // Show return to top button when scrolled down 25% of content height
            setShowReturnToTop(scrollPosition > contentHeight * 0.25);
          }}
          scrollEventThrottle={16}
        >
          {coverImage && (
            <View style={styles.coverImageContainer}>
              {/* AutoScaleImage removed, consider replacing with standard Image component if needed */}
              {/* Example using standard Image: */}
              {/* <Image 
              source={{ uri: coverImage.variants.original.urls.jpeg }} 
              style={[styles.coverImage, { width: SCREEN_WIDTH, height: undefined, aspectRatio: 1 }]} // Adjust style as needed
              resizeMode="contain" // Or other resizeMode
            /> */}
              <View
                style={[
                  styles.loadingContainer,
                  { backgroundColor: isDark ? '#262626' : '#F5F5F5' },
                ]}
              >
                <Text style={{ color: isDark ? '#FFF' : '#000' }}>
                  Image component removed
                </Text>
              </View>
              {title && (
                <LinearGradient
                  colors={['#00000000', '#00000099']}
                  style={styles.titleGradient}
                >
                  <Text style={styles.title}>{title}</Text>
                </LinearGradient>
              )}
            </View>
          )}

          <View style={styles.metadataContainer}>
            <TouchableOpacity
              style={styles.userInfo}
              onPress={() =>
                router.push({
                  pathname: '/profile',
                  params: { userId: post.user._id },
                })
              }
            >
              <ProfileAvatar
                username={post.user.username}
                profilePicture={post.user.profilePicture || null}
                updatedAt={post.updatedAt}
                avatarStyle={styles.avatar}
              />
              <View style={styles.userMetadata}>
                <Text
                  style={[
                    styles.username,
                    { color: isDark ? '#FFFFFF' : '#000000' },
                  ]}
                >
                  {post.user.username}
                </Text>
                <View style={styles.postMetadata}>
                  <Text
                    style={[
                      styles.metadataText,
                      { color: isDark ? '#A1A1AA' : '#71717A' },
                    ]}
                  >
                    {format(new Date(post.createdAt), 'MMM d, yyyy')}
                  </Text>
                  {post.content?.location && (
                    <>
                      <Text
                        style={[
                          styles.metadataDot,
                          { color: isDark ? '#A1A1AA' : '#71717A' },
                        ]}
                      >
                        •
                      </Text>
                      <Text
                        style={[
                          styles.metadataText,
                          { color: isDark ? '#A1A1AA' : '#71717A' },
                        ]}
                      >
                        {post.content.location}
                      </Text>
                    </>
                  )}
                </View>
              </View>
            </TouchableOpacity>

            <View style={styles.actions}>
              <TouchableOpacity
                onPress={async () => {
                  if (isLiking || !post?._id || !user?.id) return;
                  try {
                    setIsLiking(true);
                    const updatedPost = await postService.likePost(post._id);
                    setPost((prev) => ({
                      ...prev!,
                      liked: updatedPost.liked,
                      likesCount: updatedPost.likesCount,
                      likes: updatedPost.likes,
                    }));
                  } catch (error) {
                    console.error('Error liking post:', error);
                  } finally {
                    setIsLiking(false);
                  }
                }}
                style={styles.actionButton}
                disabled={isLiking}
              >
                <MaterialCommunityIcons
                  name={post.liked ? 'heart' : 'heart-outline'}
                  size={15}
                  color={
                    post.liked ? '#EF4444' : isDark ? '#FFFFFF' : '#000000'
                  }
                />
                {post.likesCount > 0 && (
                  <Text
                    style={[
                      styles.actionCount,
                      { color: isDark ? '#FFFFFF' : '#000000' },
                    ]}
                  >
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
                  size={15}
                  color={isDark ? '#FFFFFF' : '#000000'}
                />
                {post.commentsCount > 0 && (
                  <Text
                    style={[
                      styles.actionCount,
                      { color: isDark ? '#FFFFFF' : '#000000' },
                    ]}
                  >
                    {post.commentsCount}
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={async () => {
                  try {
                    const postUrl = `https://vestigeapp.com/post/${post._id}`;
                    await Share.share({
                      message: postUrl,
                      url: postUrl,
                    });
                  } catch (error) {
                    console.error('Error sharing post:', error);
                  }
                }}
                style={styles.actionButton}
              >
                <MaterialCommunityIcons
                  name="share-variant"
                  size={15}
                  color={isDark ? '#FFFFFF' : '#000000'}
                />
              </TouchableOpacity>
            </View>
          </View>

          {(() => {
            let body = null;
            if (
              post.content &&
              (isMicroblogPost(post.content) ||
                isMicroblogPreviewPost(post.content))
            ) {
              body = post.content.body;
            } else if (
              (post.mediaType === 'microblog' ||
                post.mediaType === 'microblog_preview') &&
              post.body
            ) {
              body = post.body;
            }

            if (body) {
              return (
                <View style={styles.bodyContainer}>
                  <Text
                    style={[
                      styles.bodyText,
                      { color: isDark ? '#FFFFFF' : '#000000' },
                    ]}
                  >
                    {body}
                  </Text>
                  <Text
                    style={[
                      styles.finText,
                      { color: isDark ? '#A1A1AA' : '#71717A' },
                    ]}
                  >
                    / fin /
                  </Text>
                </View>
              );
            }
            return null;
          })()}
        </ScrollView>

        <LinearGradient
          colors={[
            'rgb(0, 0, 0)',
            'rgba(0, 0, 0, 0.5)',
            'rgba(0, 0, 0, 0.2)',
            'rgba(0, 0, 0, 0)',
          ]}
          start={{ x: 0, y: 1 }}
          end={{ x: 0, y: 0 }}
          style={{
            position: 'absolute',
            left: -40,
            right: -40,
            bottom: 0,
            height: 110,
            zIndex: 1,
            overflow: 'hidden',
            borderRadius: 60,
          }}
        >
          <LinearGradient
            colors={[
              'rgba(0, 0, 0, 0)',
              'rgba(0, 0, 0, 0)',
              'rgba(0, 0, 0, 0)',
            ]}
            start={{ x: 0, y: 1 }}
            end={{ x: 0, y: 0 }}
            style={{
              position: 'absolute',
              left: -40,
              right: -40,
              bottom: 40,
              height: 60,
              zIndex: 1,
              overflow: 'hidden',
              borderRadius: 60,
            }}
          >
            <LinearGradient
              colors={[
                'rgba(0, 0, 0, 0)',
                'rgba(0, 0, 0, 0)',
                'rgba(0, 0, 0, 0)',
              ]}
              start={{ x: 0, y: 1 }}
              end={{ x: 0, y: 0 }}
              style={{
                position: 'absolute',
                left: -40,
                right: -40,
                bottom: 60,
                height: 80,
                zIndex: 1,
                overflow: 'hidden',
                borderRadius: 60,
              }}
            />
          </LinearGradient>
        </LinearGradient>
        {showReturnToTop && (
          <TouchableOpacity
            style={styles.returnToTopButton}
            onPress={() => {
              scrollViewRef.current?.scrollTo({ y: 0, animated: true });
            }}
          >
            <MaterialCommunityIcons name="arrow-up" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        )}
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
          <Animated.View
            style={[
              styles.commentsContent,
              {
                transform: [
                  {
                    translateY: commentsHeight.interpolate({
                      inputRange: [0, 1],
                      outputRange: [SCREEN_HEIGHT * 0.3, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.commentsHeader}>
              <Text
                style={[
                  styles.commentsTitle,
                  { color: isDark ? '#FFFFFF' : '#000000' },
                ]}
              >
                Comments
              </Text>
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
                  size={20}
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
                  <Text
                    style={[
                      styles.noLikesText,
                      { color: isDark ? '#FFFFFF' : '#000000' },
                    ]}
                  >
                    Nobody has liked this yet
                  </Text>
                )}
              </View>
            </View>

            <PostComments
              post={post}
              onComment={(updatedPost) => {
                setPost((prev) => ({
                  ...prev!,
                  ...updatedPost,
                  user: prev!.user,
                }));
              }}
              currentUser={user}
              insideScrollView={true} // Fix for nested VirtualizedLists error
            />
          </Animated.View>
        </Animated.View>
      )}

      <ContextMenu
        visible={showContextMenu}
        onClose={() => setShowContextMenu(false)}
        items={menuItems}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  headerButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  returnToTopButton: {
    position: 'absolute',
    right: 16,
    bottom: 90,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 10,
  },
  safeArea: {
    flex: 1,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  actionCount: {
    marginLeft: 2,
    fontSize: 16,
    fontFamily: 'Roobert-Regular',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Platform.OS === 'android' ? 8 : 0,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
    fontFamily: 'Roobert-Regular',
  },
  coverImageContainer: {
    width: '100%',
    aspectRatio: 4 / 5,
    position: 'relative',
    backgroundColor: '#000000',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  titleGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingTop: 40,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 35,
    fontFamily: 'Roobert-Medium',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  metadataContainer: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgb(54, 54, 54)',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderColor: '#ae25e3',
    borderWidth: 1,
  },
  userMetadata: {
    marginLeft: 4,
    flex: 1,
  },
  username: {
    fontSize: 15,
    fontFamily: 'Roobert-Medium',
    marginBottom: 2,
  },
  postMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metadataText: {
    fontSize: 13,
    fontFamily: 'Roobert-Regular',
  },
  metadataDot: {
    marginHorizontal: 6,
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  bodyContainer: {
    padding: 16,
    paddingTop: 24,
    paddingBottom: 80,
  },
  bodyText: {
    fontSize: 18,
    lineHeight: 28,
    fontFamily: 'Roobert-Regular',
  },
  commentsOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: SCREEN_HEIGHT,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingTop: SCREEN_HEIGHT * 0.3,
    zIndex: 20,
  },
  commentsContent: {
    flex: 1,
    backgroundColor: '#000',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  commentsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: '#000',
  },
  commentsTitle: {
    fontFamily: 'Roobert-Medium',
    fontSize: 18,
    fontWeight: '500',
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
    fontSize: 14,
    paddingVertical: 8,
  },
  finText: {
    fontFamily: 'Roobert-Regular',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 32,
  },
});

export default MicroblogDetailScreen;

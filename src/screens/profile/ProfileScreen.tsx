import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from 'react';
import FollowersModal from './components/FollowersModal';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  FlatList,
  Dimensions,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  Animated,
  Easing,
  ViewStyle,
  TextStyle,
  ImageStyle,
  LayoutChangeEvent,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import userService from '../../services/userService';
import postService from '../../services/postService';
import settingsService from '../../services/settingsService';
import notificationService from '../../services/notificationService';
import { api } from '../../services/AxiosService';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Post as PostType,
  isTextPost,
  isMediaPost,
  isMicroblogPost,
  isMicroblogPreviewPost,
  MediaItem,
} from '../../types/post'; // Added MediaItem
import { NotificationType } from '../../types/notification';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TabParamList, MainStackParamList } from '../../types/navigation';
import { User } from '../../types/user';
import Icon from 'react-native-vector-icons/Ionicons';
import { getMediaUrl, DEFAULT_AVATAR } from '../../utils/imageUtils';
import FollowButtonWithOptions from '../../components/Common/FollowButtonWithOptions';

import { Post as PostComponent } from '../../components/Post/Post';

import GridPostPreview from './components/GridPostPreview';

import Skeleton from '../../components/Common/Skeleton';
import { router, useLocalSearchParams, useRouter } from 'expo-router';

const { width } = Dimensions.get('window');
const GRID_SPACING = 8;
const NUM_COLUMNS = 2;
const PROFILE_IMAGE_HEIGHT = (width * 14) / 9;

const FILTERS = ['photos', 'text', 'videos'] as const;
type FilterType = (typeof FILTERS)[number];

const FilterIcon: React.FC<{
  type: FilterType;
  selected: boolean;
  onPress: () => void;
  isDark: boolean;
}> = ({ type, selected, onPress, isDark }) => {
  const iconName = {
    photos: 'image',
    text: 'document-text',
    videos: 'videocam',
  }[type];

  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 12,
        opacity: selected ? 1 : 0.5,
      }}
    >
      <Icon name={iconName} size={18} color={isDark ? '#FFFFFF' : '#333333'} />
    </TouchableOpacity>
  );
};

const GridSkeleton: React.FC = () => {
  const numItems = 6; // Show 6 skeleton items
  const itemWidth = (width - GRID_SPACING * (NUM_COLUMNS + 1)) / NUM_COLUMNS;

  return (
    <View
      style={{ flexDirection: 'row', flexWrap: 'wrap', padding: GRID_SPACING }}
    >
      {Array.from({ length: numItems }).map((_, index) => (
        <View
          key={index}
          style={{
            width: itemWidth,
            height: itemWidth,
            marginBottom: GRID_SPACING,
          }}
        >
          <Skeleton.PostSkeleton />
        </View>
      ))}
    </View>
  );
};

type Props = {};

const createStyles = (isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#000000' : '#FFFFFF',
    },
    profileImageContainer: {
      width: width,
      height: PROFILE_IMAGE_HEIGHT,
      position: 'relative',
      backgroundColor: isDark ? '#000000' : '#FFFFFF',
    },
    profileImage: {
      width: '100%',
      height: '100%',
      resizeMode: 'cover',
    },
    overlay: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 200,
      padding: 20,
      justifyContent: 'flex-end',
    },
    userInfoContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
    },
    userInfo: {
      flex: 1,
      marginRight: 24,
    },
    usernameContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    username: {
      fontFamily: 'Roobert-Medium',
      fontSize: 26,
      fontWeight: '700',
      color: '#FFFFFF',
      textShadowColor: 'rgba(0,0,0,0.3)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    lockIcon: {
      marginLeft: 8,
      textShadowColor: 'rgba(0,0,0,0.3)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    bio: {
      fontSize: 15,
      color: '#FFFFFF',
      opacity: 0.95,
      lineHeight: 20,
      textShadowColor: 'rgba(0,0,0,0.3)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    stats: {
      alignItems: 'flex-end',
      justifyContent: 'flex-end',
      height: 80,
    },
    statText: {
      fontSize: 14,
      color: '#FFFFFF',
      marginBottom: 8,
      fontWeight: '500',
      textShadowColor: 'rgba(0,0,0,0.3)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    centered: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    errorText: {
      color: '#FF4444',
      fontSize: 16,
    },
    filterContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      backgroundColor: isDark ? '#000000' : '#FFFFFF',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#EEEEEE',
    },
    filterIcons: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    statsContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingRight: 12,
    },
    statsText: {
      fontSize: 14,
      color: isDark ? '#FFFFFF' : '#333333',
      marginLeft: 12,
      fontWeight: '500',
    },
    emptyContainer: {
      padding: 20,
      alignItems: 'center',
      justifyContent: 'center',
      height: 200,
    },
    emptyText: {
      fontSize: 16,
      color: isDark ? '#FFFFFF' : '#333333',
      opacity: 0.6,
    },
    backButton: {
      position: 'absolute',
      top: 44,
      left: 16,
      zIndex: 1,
      padding: 8,
      backgroundColor: 'rgba(0, 0, 0, 0.27)',
      borderRadius: 5,
    },
    topFollowButton: {
      position: 'absolute',
      top: 44,
      right: 16,
      zIndex: 1,
    },
  });

// Use default export
export default function ProfileScreen({}: Props) {
  const { user } = useAuth();
  const { isDarkMode } = useTheme();
  const params = useLocalSearchParams();
  const styles = useMemo(() => createStyles(isDarkMode), [isDarkMode]);

  const initialTargetUserId = params?.userId;
  const initialTargetUsername = params?.username;

  const isOwnProfile =
    !initialTargetUserId ||
    initialTargetUserId === user?.id ||
    initialTargetUsername === user?.username;

  const targetUserId = isOwnProfile ? user?.id : initialTargetUserId;
  const targetUsername = isOwnProfile ? user?.username : initialTargetUsername;

  const [profileData, setProfileData] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [allPosts, setAllPosts] = useState<PostType[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<PostType[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('photos');
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [followersModalVisible, setFollowersModalVisible] = useState(false);
  const [activeFollowTab, setActiveFollowTab] = useState<
    'followers' | 'following'
  >('followers');
  const [canViewFollowers, setCanViewFollowers] = useState(true);

  const loadPrivacySettings = useCallback(async () => {
    try {
      const settings = await settingsService.getPrivacySettings();
      setIsPrivate(settings.isPrivate || false);

      if (!isOwnProfile) {
        try {
          const userProfile = await userService.getProfile(
            targetUsername || ''
          );
          const showFollowers =
            (userProfile?.settings as any)?.privacy?.showFollowersFollowing !==
            false;
          setCanViewFollowers(showFollowers);
        } catch (error) {
          console.error('Error checking followers visibility:', error);
          setCanViewFollowers(true);
        }
      } else {
        setCanViewFollowers(true);
      }
    } catch (error) {
      console.error('Error loading privacy settings:', error);
    }
  }, [isOwnProfile, targetUsername]);

  const filterPosts = useCallback((posts: PostType[], filter: FilterType) => {
    let filtered = posts;
    switch (filter) {
      case 'photos':
        filtered = posts.filter((post) => {
          const hasImages = (post: PostType): boolean => {
            if (post.content && isTextPost(post.content)) {
              if (post.content.coverImage?.variants) return true;
              if (
                post.content.format === 'longform' &&
                post.content.body?.includes('![')
              )
                return true;
            }
            if (post.content && isMicroblogPost(post.content)) {
              if (post.content.coverImage?.variants) return true;
            }
            if (post.content && isMicroblogPreviewPost(post.content)) {
              if (
                post.content.coverImage?.variants ||
                post.content.previewImage?.variants
              )
                return true;
            }
            if (post.content && isMediaPost(post.content)) {
              if (
                post.content.media?.type === 'image' &&
                post.content.media.variants
              )
                return true;
              if (
                post.content.mediaItems?.some(
                  (item) => item.type === 'image' && item.variants
                )
              )
                return true;
            }
            if (
              post.mediaItems?.some(
                (item) => item.type === 'image' && item.variants
              )
            )
              return true;
            return false;
          };
          return hasImages(post);
        });
        break;
      case 'text':
        filtered = posts.filter((post) => {
          if (post.content && isTextPost(post.content)) return true;
          if (post.content && isMicroblogPost(post.content)) return true;
          if (post.content && isMicroblogPreviewPost(post.content)) return true;
          if (
            post.title ||
            post.body ||
            post.mediaType === 'microblog' ||
            post.mediaType === 'microblog_preview'
          )
            return true;
          return false;
        });
        break;
      case 'videos':
        filtered = posts.filter((post) => {
          if (post.content?.type === 'video') return true;
          if (post.content && isMediaPost(post.content)) {
            if (
              post.content.mediaType === 'video' ||
              post.content.mediaType === 'youtube' ||
              post.content.mediaItems?.some((item) => item.type === 'video')
            )
              return true;
          }
          if (post.content && isTextPost(post.content)) {
            if (
              post.content.body?.includes('youtube.com') ||
              post.content.body?.includes('youtu.be')
            )
              return true;
          }
          if (
            post.mediaType === 'video' ||
            post.mediaItems?.some((item) => item.type === 'video')
          )
            return true;
          return false;
        });
        break;
    }
    setFilteredPosts(filtered);
    setLoadingPosts(false);
  }, []);

  const animatedOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(animatedOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(animatedOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
    setLoadingPosts(true);
    filterPosts(allPosts, selectedFilter);
  }, [selectedFilter, allPosts, filterPosts, animatedOpacity]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);
        if (!user) throw new Error('User not logged in');

        let profile;
        if (isOwnProfile) {
          profile = user;
          setProfileData(user);
          await loadPrivacySettings();
        } else if (targetUsername) {
          profile = await userService.getProfile(targetUsername);
          setProfileData(profile);
          setIsPrivate(profile?.settings?.privacy?.isPrivate || false);
          try {
            const isFollowingStatus = await userService.checkFollowStatus(
              profile._id || profile.id
            );
            setIsFollowing(isFollowingStatus);
          } catch (err) {
            setIsFollowing(false);
          }
        } else {
          profile = user;
          setProfileData(user);
        }

        const postsData = await postService.getUserPosts(profile.username);
        if (!postsData) throw new Error('Failed to load posts');
        const posts = postsData.posts || [];
        const sortedPosts = posts.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setAllPosts(sortedPosts);
        filterPosts(sortedPosts, selectedFilter);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
        setAllPosts([]);
        setFilteredPosts([]);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [
    targetUsername,
    isOwnProfile,
    user,
    loadPrivacySettings,
    filterPosts,
    selectedFilter,
  ]);

  const onRefresh = useCallback(async () => {
    if (!targetUsername && !user?.username) {
      setRefreshing(false);
      return;
    }
    setRefreshing(true);
    setError(null);
    try {
      const username = targetUsername || user?.username;
      if (!username) throw new Error('No username available for refresh');
      const profile = await userService.getProfile(username);
      if (!profile) throw new Error('Failed to load profile data');
      setProfileData(profile);
      setIsPrivate(
        profile?.settings?.privacy?.profileVisibility === 'private' || false
      );
      if (!isOwnProfile && profile._id) {
        try {
          const isFollowingStatus = await userService.checkFollowStatus(
            profile._id
          );
          setIsFollowing(isFollowingStatus);
        } catch (err) {
          /* Ignore follow status error on refresh */
        }
      }
      const postsData = await postService.getUserPosts(profile.username);
      if (!postsData) throw new Error('Failed to load posts');
      const posts = postsData.posts || [];
      const sortedPosts = posts.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setAllPosts(sortedPosts);
      filterPosts(sortedPosts, selectedFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh');
      setAllPosts([]);
      setFilteredPosts([]);
    } finally {
      setRefreshing(false);
    }
  }, [targetUsername, user, selectedFilter, filterPosts, isOwnProfile]); // Added isOwnProfile

  const handleFollowPress = async () => {
    setIsFollowLoading(true);
    try {
      if (targetUsername) {
        const result = await userService.followUser(
          targetUsername,
          !isFollowing
        );
        if (
          profileData &&
          (result.followersCount !== undefined ||
            result.followingCount !== undefined)
        ) {
          setProfileData((prevData) =>
            prevData
              ? {
                  ...prevData,
                  followersCount:
                    result.followersCount ?? prevData.followersCount,
                  followingCount:
                    result.followingCount ?? prevData.followingCount,
                }
              : null
          );
        }
        if (!isFollowing && profileData?._id) {
          try {
            await notificationService.sendNotification(
              'follow',
              profileData._id,
              {}
            );
          } catch (err) {
            console.error('Error sending notification:', err);
          }
        }
        setIsFollowing(!isFollowing);
      }
    } catch (err: any) {
      if (err.message?.includes('Already following')) setIsFollowing(true);
      else if (err.message?.includes('Not following')) setIsFollowing(false);
    } finally {
      setIsFollowLoading(false);
    }
  };

  const renderHeader = () => (
    <View>
      <View style={styles.profileImageContainer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Icon name="chevron-back" size={15} color="#FFFFFF" />
        </TouchableOpacity>
        {!isOwnProfile && (
          <View style={styles.topFollowButton}>
            <FollowButtonWithOptions
              isFollowing={isFollowing}
              isFollowLoading={isFollowLoading}
              onPress={handleFollowPress}
              userId={profileData?._id}
              username={profileData?.username}
            />
          </View>
        )}
        <Image
          source={
            profileData?.profilePicture
              ? { uri: getMediaUrl(profileData.profilePicture) }
              : DEFAULT_AVATAR
          }
          style={styles.profileImage}
        />
        <LinearGradient
          colors={[
            'transparent',
            'rgba(0,0,0,0.2)',
            'rgba(0,0,0,0.4)',
            'rgba(0,0,0,0.6)',
            'rgba(0,0,0,0.8)',
          ]}
          locations={[0, 0.4, 0.6, 0.8, 1]}
          style={styles.overlay}
        >
          <View style={styles.userInfoContainer}>
            <View style={styles.userInfo}>
              <View style={styles.usernameContainer}>
                <Text style={styles.username}>
                  {profileData?.username ?? ''}
                </Text>
                {isPrivate && (
                  <Icon
                    name="lock-closed"
                    size={16}
                    color="#FFFFFF"
                    style={styles.lockIcon}
                  />
                )}
              </View>
              <Text style={styles.bio} numberOfLines={2}>
                {profileData?.bio ?? 'No bio yet'}
              </Text>
            </View>
          </View>
        </LinearGradient>
      </View>
      <View style={styles.filterContainer}>
        <View style={styles.filterIcons}>
          {FILTERS.map((filter) => (
            <FilterIcon
              key={filter}
              type={filter}
              selected={selectedFilter === filter}
              onPress={() => setSelectedFilter(filter)}
              isDark={isDarkMode}
            />
          ))}
        </View>
        <View style={styles.statsContainer}>
          {canViewFollowers || isOwnProfile ? (
            <>
              <TouchableOpacity
                onPress={() => {
                  setActiveFollowTab('followers');
                  setFollowersModalVisible(true);
                }}
              >
                <Text style={styles.statsText}>
                  {profileData?.followersCount || 0} followers
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setActiveFollowTab('following');
                  setFollowersModalVisible(true);
                }}
              >
                <Text style={styles.statsText}>
                  {profileData?.followingCount || 0} following
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={[styles.statsText, { opacity: 0.5 }]}>
                {profileData?.followersCount || 0} followers
              </Text>
              <Text style={[styles.statsText, { opacity: 0.5 }]}>
                {profileData?.followingCount || 0} following
              </Text>
            </>
          )}
        </View>
      </View>
    </View>
  );

  const renderEmptyState = () => {
    if (loadingPosts) return <GridSkeleton />;
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No posts yet</Text>
      </View>
    );
  };

  const renderContent = () => {
    if (loading)
      return (
        <View style={[styles.container, styles.centered]}>
          <GridSkeleton />
        </View>
      );
    if (error)
      return (
        <View style={[styles.container, styles.centered]}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      );

    return (
      <FlatList
        data={filteredPosts}
        renderItem={({ item }) => {
          // Removed index as it's not used
          if (selectedFilter === 'photos') {
            return (
              <GridPostPreview
                post={item}
                onPress={
                  () => router.push(`/(app)/(main)/post?postId=${item._id}`)
                  // navigation.navigate('Post', { postId: item._id })
                }
              />
            );
          }
          return (
            <PostComponent
              post={item}
              onClick={() =>
                router.push(`/(app)/(main)/post?postId=${item._id}`)
              }
              onRefresh={(updatedPost: PostType) => {
                if (!updatedPost?._id) return;
                setAllPosts((prevPosts) => {
                  const postIndex = prevPosts.findIndex(
                    (p) => p._id === updatedPost._id
                  );
                  if (postIndex === -1) return prevPosts;
                  const newPosts = [...prevPosts];
                  newPosts[postIndex] = {
                    ...newPosts[postIndex],
                    ...updatedPost,
                    user: newPosts[postIndex]?.user || updatedPost.user,
                  };
                  return newPosts;
                });
              }}
            />
          );
        }}
        key={selectedFilter}
        numColumns={selectedFilter === 'photos' ? NUM_COLUMNS : 1}
        keyExtractor={(item) => item._id}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={isDarkMode ? '#FFFFFF' : '#000000'}
          />
        }
        contentContainerStyle={
          selectedFilter === 'photos'
            ? {
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'flex-start',
                paddingBottom: 20,
                backgroundColor: isDarkMode ? '#000000' : '#FFFFFF',
              }
            : {
                paddingBottom: 0,
                backgroundColor: isDarkMode ? '#000000' : '#FFFFFF',
              } // Corrected paddingBottom
        }
      />
    );
  };

  return (
    <View style={styles.container}>
      {renderContent()}
      <FollowersModal
        visible={followersModalVisible}
        onClose={() => setFollowersModalVisible(false)}
        initialTab={activeFollowTab}
        username={profileData?.username || ''}
        isOwnProfile={isOwnProfile}
      />
    </View>
  );
}

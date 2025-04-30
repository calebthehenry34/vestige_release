import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  BackHandler,
} from 'react-native';
import { User } from '../../../types/user';
import ProfileAvatar from '../../../components/Common/ProfileAvatar';
import Icon from 'react-native-vector-icons/Ionicons';
import userService from '../../../services/userService';
import settingsService from '../../../services/settingsService';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import { api } from '../../../services/AxiosService';
import Skeleton from '../../../components/Common/Skeleton';
import { router } from 'expo-router';

const { height } = Dimensions.get('window');

type FollowType = 'followers' | 'following';

interface FollowersModalProps {
  visible: boolean;
  onClose: () => void;
  initialTab: FollowType;
  username: string;
  isOwnProfile: boolean;
}

const FollowersModal: React.FC<FollowersModalProps> = ({
  visible,
  onClose,
  initialTab,
  username,
  isOwnProfile,
}) => {
  const [activeTab, setActiveTab] = useState<FollowType>(initialTab);
  const [followers, setFollowers] = useState<User[]>([]);
  const [following, setFollowing] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [canViewFollowers, setCanViewFollowers] = useState(true);
  const { user } = useAuth();
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const styles = useMemo(() => createStyles(isDark), [isDark]);
  const navigation =
    useNavigation<NativeStackNavigationProp<MainStackParamList>>();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(height)).current;

  // Animate modal in and out
  useEffect(() => {
    if (visible) {
      // Fade in background overlay
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      // Slide up content
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 70,
        friction: 13,
        useNativeDriver: true,
      }).start();

      // Handle back button press
      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          handleClose();
          return true;
        }
      );

      return () => backHandler.remove();
    } else {
      // Reset animations when hidden
      fadeAnim.setValue(0);
      slideAnim.setValue(height);
    }
  }, [visible]);

  // Handle closing with animation
  const handleClose = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: height,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  // Check if the current user can view followers/following
  const checkFollowersVisibility = useCallback(async () => {
    if (isOwnProfile) {
      // User can always see their own followers/following
      setCanViewFollowers(true);
      return true;
    }

    try {
      // Get the profile user's settings
      const userProfile = await userService.getProfile(username);
      // Use type assertion to access the property that TypeScript doesn't know about
      const showFollowers =
        (userProfile?.settings as any)?.privacy?.showFollowersFollowing !==
        false;
      setCanViewFollowers(showFollowers);
      return showFollowers;
    } catch (error) {
      console.error('Error checking followers visibility:', error);
      // Default to allowing view if there's an error
      setCanViewFollowers(true);
      return true;
    }
  }, [isOwnProfile, username]);

  useEffect(() => {
    if (visible) {
      checkFollowersVisibility().then((canView) => {
        if (canView) {
          loadFollowData();
        } else {
          setLoading(false);
        }
      });
    }
  }, [visible, activeTab, username, checkFollowersVisibility]);

  const loadFollowData = async () => {
    try {
      setLoading(true);
      setError(null);

      let users: User[] = [];

      // Use userService methods to fetch followers/following data
      if (activeTab === 'followers') {
        users = await userService.getFollowers(username);
        setFollowers(users);
      } else {
        users = await userService.getFollowing(username);
        setFollowing(users);
      }

      console.log(`[FollowersModal] Loaded ${users.length} ${activeTab}`);
    } catch (err) {
      console.error('Error loading follow data:', err);
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUserPress = (user: User) => {
    // Navigate to the user's profile
    handleClose();
    router.push({
      pathname: '/profile',
      params: {
        userId: user._id || user.id || '',
        username: user.username,
      },
    });
    // navigation.navigate('Profile', {
    //   userId: user._id || user.id || '',
    //   username: user.username,
    // });
  };

  const handleUnfollow = async (user: User) => {
    try {
      await userService.followUser(user.username, false);
      // Update the following list
      setFollowing((prev) => prev.filter((u) => u._id !== user._id));
    } catch (err) {
      console.error('Error unfollowing user:', err);
      Alert.alert('Error', 'Failed to unfollow user. Please try again.');
    }
  };

  const handleRemoveFollower = async (user: User) => {
    try {
      // Use userService method to remove follower
      await userService.removeFollower(user._id || user.id || '');
      // Update the followers list
      setFollowers((prev) => prev.filter((u) => u._id !== user._id));
    } catch (err) {
      console.error('Error removing follower:', err);
      Alert.alert('Error', 'Failed to remove follower. Please try again.');
    }
  };

  const renderUser = ({ item }: { item: User }) => (
    <View style={styles.userContainer}>
      <TouchableOpacity
        style={styles.userInfo}
        onPress={() => handleUserPress(item)}
      >
        <ProfileAvatar
          profilePicture={item.profilePicture}
          size={50}
          username={item.username}
          updatedAt={item.updatedAt || null}
        />
        <View style={styles.usernameContainer}>
          <Text style={styles.username}>@{item.username}</Text>
          <Text style={styles.name}>
            {item.firstName} {item.lastName}
          </Text>
        </View>
      </TouchableOpacity>

      {isOwnProfile && (
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => {
            if (activeTab === 'following') {
              Alert.alert(
                'Unfollow User',
                `Are you sure you want to unfollow @${item.username}?`,
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Unfollow',
                    style: 'destructive',
                    onPress: () => handleUnfollow(item),
                  },
                ]
              );
            } else {
              Alert.alert(
                'Remove Follower',
                `Are you sure you want to remove @${item.username} from your followers?`,
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: () => handleRemoveFollower(item),
                  },
                ]
              );
            }
          }}
        >
          <Text style={styles.actionText}>
            {activeTab === 'following' ? 'Unfollow' : 'Remove'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderContent = () => {
    if (!canViewFollowers && !isOwnProfile) {
      return (
        <View style={styles.centerContent}>
          <Icon
            name="lock-closed"
            size={40}
            color={isDark ? '#AAAAAA' : '#888888'}
            style={styles.lockIcon}
          />
          <Text style={styles.emptyText}>
            This user's followers and following lists are private
          </Text>
        </View>
      );
    }

    if (loading) {
      return (
        <View style={styles.centerContent}>
          <ActivityIndicator
            size="large"
            color={isDark ? '#FFFFFF' : '#333333'}
          />
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.centerContent}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadFollowData}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    const data = activeTab === 'followers' ? followers : following;

    if (data.length === 0) {
      return (
        <View style={styles.centerContent}>
          <Text style={styles.emptyText}>
            {activeTab === 'followers'
              ? 'No followers yet'
              : 'Not following anyone yet'}
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={data}
        renderItem={renderUser}
        keyExtractor={(item) =>
          item._id || `user-${Math.random().toString(36).substr(2, 9)}`
        }
        contentContainerStyle={styles.listContent}
      />
    );
  };

  if (!visible) return null;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.modalBackdrop, { opacity: fadeAnim }]}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleClose}
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.modalContent,
          { transform: [{ translateY: slideAnim }] },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.dragIndicator} />
          <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
            <Icon
              name="close"
              size={22}
              color={isDark ? '#FFFFFF' : '#333333'}
            />
          </TouchableOpacity>
          <View style={styles.tabs}>
            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'followers' && styles.activeTab,
              ]}
              onPress={() => setActiveTab('followers')}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'followers' && styles.activeTabText,
                ]}
              >
                Followers
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'following' && styles.activeTab,
              ]}
              onPress={() => setActiveTab('following')}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'following' && styles.activeTabText,
                ]}
              >
                Following
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {renderContent()}
      </Animated.View>
    </View>
  );
};

const createStyles = (isDark: boolean) =>
  StyleSheet.create({
    modalBackdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
    },
    modalContent: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: '80%',
      backgroundColor: isDark ? '#000000' : '#FFFFFF',
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingBottom: 20,
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: -2,
      },
      shadowOpacity: 0.23,
      shadowRadius: 2.62,
      elevation: 4,
    },
    header: {
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#EEEEEE',
      alignItems: 'center',
    },
    dragIndicator: {
      width: 40,
      height: 5,
      borderRadius: 3,
      backgroundColor: isDark ? '#555555' : '#DDDDDD',
      marginVertical: 8,
    },
    closeButton: {
      position: 'absolute',
      top: 16,
      right: 16,
      zIndex: 1,
      padding: 4,
    },
    tabs: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginTop: 10,
    },
    tab: {
      paddingHorizontal: 20,
      paddingVertical: 10,
      marginHorizontal: 10,
    },
    activeTab: {
      borderBottomWidth: 2,
      borderBottomColor: isDark ? '#FFFFFF' : '#333333',
    },
    tabText: {
      color: isDark ? '#AAAAAA' : '#888888',
      fontSize: 16,
      fontWeight: '600',
    },
    activeTabText: {
      color: isDark ? '#FFFFFF' : '#333333',
      fontWeight: '700',
    },
    userContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#EEEEEE',
    },
    userInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    usernameContainer: {
      marginLeft: 12,
    },
    username: {
      color: isDark ? '#FFFFFF' : '#333333',
      fontSize: 15,
      fontWeight: '600',
    },
    name: {
      color: isDark ? '#AAAAAA' : '#888888',
      fontSize: 13,
    },
    actionButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 6,
      backgroundColor: isDark ? '#333333' : '#EEEEEE',
    },
    actionText: {
      color: isDark ? '#FFFFFF' : '#333333',
      fontSize: 14,
    },
    centerContent: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    errorText: {
      color: '#FF4444',
      fontSize: 16,
      marginBottom: 16,
      textAlign: 'center',
    },
    retryButton: {
      paddingHorizontal: 20,
      paddingVertical: 10,
      backgroundColor: isDark ? '#333333' : '#EEEEEE',
      borderRadius: 10,
    },
    retryText: {
      color: isDark ? '#FFFFFF' : '#333333',
      fontSize: 14,
      fontWeight: '600',
    },
    emptyText: {
      color: isDark ? '#AAAAAA' : '#888888',
      fontSize: 16,
      textAlign: 'center',
    },
    listContent: {
      paddingBottom: 20,
    },
    lockIcon: {
      marginBottom: 16,
    },
  });

export default FollowersModal;

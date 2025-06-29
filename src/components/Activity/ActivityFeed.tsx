import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Text,
  RefreshControl,
} from "react-native";
import {  Icon } from '@rneui/themed';
import type { Notification } from '../../types/notification';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../context/NotificationContext';
import { getApiUrl, getImageUrl } from '../../config/config';
import userService from '../../services/userService';
import authService from '../../services/authService';
import ProfileAvatar from '../Common/ProfileAvatar';
import FollowButton from '../Common/FollowButton';
import { NotificationSkeleton } from '../Common/Skeleton';
import { router } from 'expo-router';

const ActivityFeed: React.FC = () => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const { notifications, markAllAsRead: contextMarkAllAsRead } =
    useNotifications();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [followLoading, setFollowLoading] = useState<{
    [key: string]: boolean;
  }>({});
  const [followingStatus, setFollowingStatus] = useState<{
    [key: string]: boolean;
  }>({});

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(getApiUrl('notifications'), {
        headers: {
          Authorization: `Bearer ${authService.getToken()}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch notifications');
      }
      await contextMarkAllAsRead();
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  }, [contextMarkAllAsRead]);

  const handleMarkAllAsRead = async () => {
    try {
      const response = await fetch(getApiUrl('notifications/read-all'), {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${authService.getToken()}`,
        },
      });
      if (response.ok) {
        contextMarkAllAsRead();
      }
    } catch (error) {
      console.error('Error marking notifications as read:', error);
    }
  };

  const getTimeAgo = (timestamp: string) => {
    const now = new Date();
    const date = new Date(timestamp);
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d`;
    if (hours > 0) return `${hours}h`;
    if (minutes > 0) return `${minutes}m`;
    return `${seconds}s`;
  };

  const handleNotificationClick = async (notification: Notification) => {
    try {
      const response = await fetch(
        getApiUrl(`notifications/${notification._id}/read`),
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${authService.getToken()}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to mark notification as read');
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }

    if (notification.post) {
      router.push(`/post?postId=${notification.post?._id}`);
      // navigation.navigate('Post', { postId: notification.post._id });
    } else if (notification.type === 'follow' && notification.sender) {
      router.push(`/profile?userId=${notification.sender._id}`);
      // navigation.navigate('Profile', { userId: notification.sender._id });
    }
  };

  const getNotificationText = (notification: Notification) => {
    switch (notification.type) {
      case 'follow':
        return 'started following you';
      case 'like':
        return 'liked your post';
      case 'comment':
        return 'commented on your post';
      case 'reply':
        return 'replied to your comment';
      case 'commentLike':
        return 'liked your comment';
      case 'tag':
        return 'tagged you in a post';
      default:
        return '';
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchNotifications();
    setRefreshing(false);
  }, [fetchNotifications]);

  const handleFollow = async (userId: string) => {
    if (!userId) return;

    try {
      setFollowLoading((prev) => ({ ...prev, [userId]: true }));
      const isCurrentlyFollowing = followingStatus[userId] || false;
      await userService.followUser(userId, !isCurrentlyFollowing);
      setFollowingStatus((prev) => ({
        ...prev,
        [userId]: !isCurrentlyFollowing,
      }));
    } catch (error) {
      console.error('Error following user:', error);
    } finally {
      setFollowLoading((prev) => ({ ...prev, [userId]: false }));
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#121212' : '#FFFFFF',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    title: {
      fontSize: 20,
      fontFamily: 'Roobert-Medium',
      color: isDark ? '#F4F4F5' : '#262626',
      marginRight: 16,
    },
    dismissAllButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      backgroundColor: isDark ? '#262626' : '#F5F5F5',
    },
    dismissAllText: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
    },
    notificationItem: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
    },
    unreadNotification: {
      backgroundColor: isDark
        ? 'rgba(15, 98, 254, 0.1)'
        : 'rgba(15, 98, 254, 0.05)',
    },
    notificationContent: {
      flex: 1,
      marginLeft: 12,
    },
    username: {
      fontSize: 14,
      fontFamily: 'Roobert-Medium',
      color: isDark ? '#F4F4F5' : '#262626',
      marginBottom: 4,
    },
    notificationText: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
      marginBottom: 4,
    },
    timeAgo: {
      fontSize: 12,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#737373' : '#A3A3A3',
    },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 12,
    },
    postImage: {
      width: 48,
      height: 48,
      borderRadius: 12,
      marginLeft: 12,
    },
    emptyContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    emptyIcon: {
      marginBottom: 16,
    },
    emptyTitle: {
      fontSize: 16,
      fontFamily: 'Roobert-Medium',
      color: isDark ? '#F4F4F5' : '#262626',
      marginBottom: 8,
    },
    emptyText: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
      textAlign: 'center',
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>Activity</Text>
          {notifications.length > 0 && (
            <TouchableOpacity
              onPress={handleMarkAllAsRead}
              style={styles.dismissAllButton}
            >
              <Text style={styles.dismissAllText}>Dismiss all</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={isDark ? '#F4F4F5' : '#262626'}
          />
        }
      >
        {loading ? (
          <>
            <NotificationSkeleton />
            <NotificationSkeleton />
            <NotificationSkeleton />
          </>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Icon
              name="heart-outline"
              type="material-community"
              size={48}
              color={isDark ? '#404040' : '#E5E5E5'}
              style={styles.emptyIcon}
            />
            <Text style={styles.emptyTitle}>No notifications yet</Text>
            <Text style={styles.emptyText}>
              When you get notifications, they'll show up here
            </Text>
          </View>
        ) : (
          notifications.map((notification: Notification) => (
            <TouchableOpacity
              key={notification._id}
              style={[
                styles.notificationItem,
                !notification.read && styles.unreadNotification,
              ]}
              onPress={() => handleNotificationClick(notification)}
            >
              {notification.sender ? (
                <>
                  <TouchableOpacity
                    onPress={
                      () =>
                        router.push(
                          `/profile?userId=${notification.sender?._id}`
                        )
                      // navigation.navigate('Profile', {
                      //   userId: notification.sender?._id,
                      // })
                    }
                  >
                    <ProfileAvatar
                      username={notification.sender.username}
                      profilePicture={notification.sender.profilePicture}
                      size={40}
                      containerStyle={styles.avatar}
                    />
                  </TouchableOpacity>
                  <View style={styles.notificationContent}>
                    <Text style={styles.username}>
                      {notification.sender.username}
                    </Text>
                    <Text style={styles.notificationText}>
                      {getNotificationText(notification)}
                    </Text>
                    <Text style={styles.timeAgo}>
                      {getTimeAgo(notification.createdAt)}
                    </Text>
                  </View>
                  {notification.type === 'follow' &&
                    notification.sender._id && (
                      <FollowButton
                        isFollowing={
                          followingStatus[notification.sender._id] || false
                        }
                        isFollowLoading={
                          followLoading[notification.sender._id] || false
                        }
                        onPress={() => handleFollow(notification.sender._id)}
                      />
                    )}
                  {notification.post?.media?.url && (
                    <Image
                      source={{ uri: getImageUrl(notification.post.media.url) }}
                      style={styles.postImage}
                    />
                  )}
                </>
              ) : (
                <View style={styles.notificationContent}>
                  <Text style={[styles.username, { opacity: 0.5 }]}>
                    Deleted User
                  </Text>
                  <Text style={styles.timeAgo}>
                    {getTimeAgo(notification.createdAt)}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
};

export default ActivityFeed;

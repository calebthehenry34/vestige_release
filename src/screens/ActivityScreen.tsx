import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  BackHandler,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { ActivitySkeletonList } from "../components/Activity/ActivitySkeletonLoader";
import SwipeableNotification from "../components/Activity/SwipeableNotification";
import { showConfirmationDialog } from "../components/Common/ConfirmationDialog";
import SkeletonLoader from "../components/Common/SkeletonLoader";
import { getImageUrl } from "../config/config";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import useSocket from "../hooks/useSocket";
import FollowRequestService from "../services/followRequestService";
import NotificationService from "../services/notificationService";
import subscriptionService from "../services/subscriptionService";
import { TabScreenProps } from "../types/navigation";
import { FormattedNotification, Notification } from "../types/notification";

type Props = TabScreenProps<"Activity">;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#000",
  },
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#2c2c2c",
  },
  headerTitle: {
    fontFamily: "Roobert-Bold",
    fontSize: 18,
    color: "#fff",
  },
  manageText: {
    fontFamily: "Roobert",
    color: "#3498db",
    fontSize: 14,
  },
  dropdownMenu: {
    position: "absolute",
    top: 50,
    right: 16,
    backgroundColor: "#262626",
    borderRadius: 8,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    zIndex: 1000,
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  dropdownItemText: {
    fontFamily: "Roobert",
    color: "#fff",
    fontSize: 14,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    color: "#888",
    textAlign: "center",
  },
  listContent: {
    flexGrow: 1,
    padding: 8,
  },
  notificationItem: {
    flexDirection: "row",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#1c1c1c",
    alignItems: "center",
  },
  notificationContent: {
    flex: 1,
    marginLeft: 12,
  },
  notificationText: {
    fontFamily: "Roobert",
    fontSize: 14,
    color: "#fff",
  },
  username: {
    fontFamily: "Roobert-Bold",
    color: "#fff",
  },
  timeAgo: {
    fontFamily: "Roobert",
    fontSize: 12,
    color: "#888",
    marginTop: 4,
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 10,
  },
  avatarWithBadge: {
    width: 50,
    height: 50,
    position: "relative",
  },
  notificationTypeBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  thumbnailContainer: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  thumbnail: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: "#333",
  },
  paymentBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EF4444",
    padding: 12,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    borderRadius: 8,
  },
  paymentBannerContent: {
    flex: 1,
    marginHorizontal: 10,
  },
  paymentBannerTitle: {
    fontSize: 15,
    fontFamily: "Roobert-Medium",
    color: "#FFFFFF",
    marginBottom: 2,
  },
  paymentBannerText: {
    fontSize: 12,
    fontFamily: "Roobert-Regular",
    color: "#FFFFFF",
    opacity: 0.9,
  },
});

// Enhanced avatar component with better error handling
const UserAvatar = ({
  profilePicture,
  size = 50,
  userId,
}: {
  profilePicture?: string;
  size?: number;
  userId?: string;
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { isDarkMode } = useTheme();

  // Reset states when profilePicture changes
  useEffect(() => {
    setHasError(false);
    setIsLoading(true);
  }, [profilePicture]);

  if (profilePicture === undefined && !userId) {
    return (
      <View
        style={[
          styles.avatarContainer,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: isDarkMode ? "#333" : "#e0e0e0",
          },
        ]}
      >
        <MaterialCommunityIcons
          name="account"
          size={size * 0.6}
          color={isDarkMode ? "#FFFFFF" : "#666666"}
        />
      </View>
    );
  }

  if (!profilePicture && userId) {
    profilePicture = `users/${userId}/profile.jpg`;
  }

  if (!profilePicture && hasError) {
    return (
      <View
        style={[
          styles.avatarContainer,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: isDarkMode ? "#333" : "#e0e0e0",
          },
        ]}
      >
        <MaterialCommunityIcons
          name="account"
          size={size * 0.6}
          color={isDarkMode ? "#FFFFFF" : "#666666"}
        />
      </View>
    );
  }

  let imageUrl = profilePicture || "";
  if (imageUrl && !imageUrl.startsWith("http")) {
    imageUrl = getImageUrl(imageUrl);
  }

  return (
    <View style={{ width: size, height: size }}>
      {isLoading && (
        <SkeletonLoader
          width={size}
          height={size}
          borderRadius={size / 2}
          style={{ position: "absolute" }}
        />
      )}
      <Image
        source={{ uri: imageUrl }}
        style={[
          styles.avatar,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
        onError={() => setHasError(true)}
        onLoad={() => setIsLoading(false)}
      />
    </View>
  );
};

const PostThumbnail = ({ item }: { item: FormattedNotification }) => {
  const [isLoading, setIsLoading] = useState(true);

  const getThumbnailUrl = () => {
    if (item.postData?.mediaItems?.length) {
      const firstItem = item.postData.mediaItems[0];
      if (firstItem?.variants?.thumbnail?.urls?.jpeg) {
        return firstItem.variants.thumbnail.urls.jpeg;
      }
      if (firstItem?.variants?.medium?.urls?.jpeg) {
        return firstItem.variants.medium.urls.jpeg;
      }
    }

    const coverImage = item.postData?.content?.coverImage;
    if (coverImage?.variants?.thumbnail?.urls?.jpeg) {
      return coverImage.variants.thumbnail.urls.jpeg;
    }
    if (coverImage?.variants?.medium?.urls?.jpeg) {
      return coverImage.variants.medium.urls.jpeg;
    }

    if (item.postData?.thumbnail) {
      return item.postData.thumbnail;
    }

    if (item.post) {
      return getImageUrl(`posts/${item.post}/thumbnail.jpg`);
    }

    return null;
  };

  const thumbnailUrl = getThumbnailUrl();
  if (!thumbnailUrl) {
    return null;
  }

  return (
    <View style={styles.thumbnailContainer}>
      {isLoading && (
        <SkeletonLoader
          width={50}
          height={50}
          borderRadius={8}
          style={{ position: "absolute" }}
        />
      )}
      <Image
        source={{ uri: thumbnailUrl }}
        style={styles.thumbnail}
        onLoad={() => setIsLoading(false)}
      />
    </View>
  );
};

const NotificationContent = ({
  item,
}: {
  item: FormattedNotification;
}): React.ReactElement => {
  const { isDarkMode } = useTheme();

  const renderLeftImage = () => {
    switch (item.type) {
      case "follow":
        return (
          <View style={styles.avatarWithBadge}>
            {item.sender && (
              <UserAvatar
                profilePicture={item.sender.profilePicture}
                userId={item.sender._id}
                size={50}
              />
            )}
            <View
              style={[
                styles.notificationTypeBadge,
                { backgroundColor: "#0d0d0d" },
              ]}
            >
              <MaterialCommunityIcons
                name="account-plus"
                size={12}
                color="#FFFFFF"
              />
            </View>
          </View>
        );

      case "followRequest":
        return (
          <View style={styles.avatarWithBadge}>
            {item.sender && (
              <UserAvatar
                profilePicture={item.sender.profilePicture}
                userId={item.sender._id}
                size={50}
              />
            )}
            <View
              style={[
                styles.notificationTypeBadge,
                { backgroundColor: "#FF9800" },
              ]}
            >
              <MaterialCommunityIcons
                name="account-clock"
                size={12}
                color="#FFFFFF"
              />
            </View>
          </View>
        );

      case "followApproved":
        return (
          <View style={styles.avatarWithBadge}>
            {item.sender && (
              <UserAvatar
                profilePicture={item.sender.profilePicture}
                userId={item.sender._id}
                size={50}
              />
            )}
            <View
              style={[
                styles.notificationTypeBadge,
                { backgroundColor: "#2196F3" },
              ]}
            >
              <MaterialCommunityIcons
                name="check-circle"
                size={12}
                color="#FFFFFF"
              />
            </View>
          </View>
        );

      case "like":
      case "comment":
      case "reply":
      case "commentLike":
      case "tag":
        return (
          <View style={styles.avatarWithBadge}>
            {item.postData?.mediaType === "text" ? (
              <UserAvatar
                profilePicture={item.sender?.profilePicture}
                userId={item.sender?._id}
                size={50}
              />
            ) : (
              <PostThumbnail item={item} />
            )}
            <View
              style={[
                styles.notificationTypeBadge,
                { backgroundColor: "#0d0d0d" },
              ]}
            >
              <MaterialCommunityIcons
                name={
                  item.type === "like"
                    ? "heart"
                    : item.type === "comment"
                    ? "comment"
                    : item.type === "reply"
                    ? "reply"
                    : item.type === "commentLike"
                    ? "comment-text-outline"
                    : "at"
                }
                size={10}
                color="#FFFFFF"
              />
            </View>
          </View>
        );

      default:
        return item.sender ? (
          <UserAvatar
            profilePicture={item.sender.profilePicture}
            userId={item.sender._id}
            size={50}
          />
        ) : (
          <UserAvatar profilePicture={undefined} />
        );
    }
  };

  return (
    <View
      style={[
        styles.notificationItem,
        {
          backgroundColor: isDarkMode ? "#000000" : "#ffffff",
          borderBottomColor: isDarkMode ? "#1c1c1c" : "#e0e0e0",
        },
        !item.read && {
          backgroundColor: isDarkMode
            ? "rgba(52, 152, 219, 0.1)"
            : "rgba(52, 152, 219, 0.05)",
        },
      ]}
    >
      {renderLeftImage()}
      <View style={styles.notificationContent}>
        <Text
          style={[
            styles.notificationText,
            { color: isDarkMode ? "#fff" : "#000" },
          ]}
        >
          <Text
            style={[styles.username, { color: isDarkMode ? "#fff" : "#000" }]}
          >
            {item.sender?.username}
          </Text>{" "}
          {item.message}
        </Text>
        <Text style={[styles.timeAgo, { color: isDarkMode ? "#888" : "#666" }]}>
          {item.timeAgo}
        </Text>
      </View>
    </View>
  );
};

const formatNotification = (
  notification: Notification
): FormattedNotification => {
  let message = "";

  switch (notification.type) {
    case "follow":
      message = "started following you";
      break;
    case "followRequest":
      message = "requested to follow you";
      break;
    case "followApproved":
      message = "approved your follow request";
      break;
    case "like":
      message = "liked your post";
      break;
    case "comment":
      message = "commented on your post";
      break;
    case "reply":
      message = "replied to your comment";
      break;
    case "commentLike":
      message = "liked your comment";
      break;
    case "tag":
      message = "mentioned you in a post";
      break;
    default:
      message = "interacted with your content";
  }

  return {
    ...notification,
    message,
    timeAgo: formatDistanceToNow(new Date(notification.createdAt), {
      addSuffix: true,
    }),
  };
};

const ActivityScreen = ({ navigation }: Props) => {
  const [dropdownVisible, setDropdownVisible] = useState(false);
  const { isAuthenticated } = useAuth();
  const { isDarkMode } = useTheme();
  const queryClient = useQueryClient();
  const { onNotification } = useSocket();

  // React Query for notifications
  const {
    data: notifications = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const data = await NotificationService.getNotifications();
      return data.map(formatNotification);
    },
    enabled: isAuthenticated,
    staleTime: 30000, // 30 seconds
  });

  // React Query for unread count
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ["notifications", "unreadCount"],
    queryFn: () => NotificationService.getUnreadCount(),
    enabled: isAuthenticated,
    staleTime: 30000,
  });

  // React Query for subscription status
  const { data: paymentPastDue = false } = useQuery({
    queryKey: ["subscription", "pastDue"],
    queryFn: async () => {
      const subscription = await subscriptionService.getCurrentSubscription();
      return subscription?.status === "past_due";
    },
    enabled: isAuthenticated,
    staleTime: 60000, // 1 minute
  });

  // Delete notification mutation
  const deleteNotificationMutation = useMutation({
    mutationFn: (notificationId: string) =>
      NotificationService.deleteNotification(notificationId),
    onMutate: async (notificationId: string) => {
      await queryClient.cancelQueries({ queryKey: ["notifications"] });

      const previousNotifications = queryClient.getQueryData(["notifications"]);

      queryClient.setQueryData(
        ["notifications"],
        (old: FormattedNotification[] = []) =>
          old.filter((n) => n._id !== notificationId)
      );

      return { previousNotifications };
    },
    onError: (err, notificationId, context) => {
      if (context?.previousNotifications) {
        queryClient.setQueryData(
          ["notifications"],
          context.previousNotifications
        );
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unreadCount"],
      });
    },
  });

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: (notificationId: string) =>
      NotificationService.markAsRead(notificationId),
    onMutate: async (notificationId: string) => {
      await queryClient.cancelQueries({ queryKey: ["notifications"] });

      const previousNotifications = queryClient.getQueryData(["notifications"]);

      queryClient.setQueryData(
        ["notifications"],
        (old: FormattedNotification[] = []) =>
          old.map((n) => (n._id === notificationId ? { ...n, read: true } : n))
      );

      return { previousNotifications };
    },
    onError: (err, notificationId, context) => {
      if (context?.previousNotifications) {
        queryClient.setQueryData(
          ["notifications"],
          context.previousNotifications
        );
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unreadCount"],
      });
    },
  });

  // Mark all as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: () => NotificationService.markAllAsRead(),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["notifications"] });

      const previousNotifications = queryClient.getQueryData(["notifications"]);

      queryClient.setQueryData(
        ["notifications"],
        (old: FormattedNotification[] = []) =>
          old.map((n) => ({ ...n, read: true }))
      );

      return { previousNotifications };
    },
    onError: (err, _, context) => {
      if (context?.previousNotifications) {
        queryClient.setQueryData(
          ["notifications"],
          context.previousNotifications
        );
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unreadCount"],
      });
    },
  });

  // Listen for real-time notifications
  useEffect(() => {
    const unsubscribe = onNotification((newNotification) => {
      const formattedNotification = formatNotification(newNotification);

      // Add new notification to the beginning of the list
      queryClient.setQueryData(
        ["notifications"],
        (old: FormattedNotification[] = []) => [formattedNotification, ...old]
      );

      // Update unread count
      queryClient.invalidateQueries({
        queryKey: ["notifications", "unreadCount"],
      });
    });

    return unsubscribe;
  }, [onNotification, queryClient]);

  const handleDeleteNotification = (notificationId: string) => {
    deleteNotificationMutation.mutate(notificationId);
  };

  const handleFollowRequestAction = async (
    notification: FormattedNotification,
    approve: boolean
  ) => {
    if (!isAuthenticated) return;

    try {
      const requestId = (notification as any).requestId;
      if (!requestId) return;

      if (approve) {
        await FollowRequestService.approveRequest(requestId);
      } else {
        await FollowRequestService.rejectRequest(requestId);
      }

      deleteNotificationMutation.mutate(notification._id);
    } catch (error) {
      console.error("Error handling follow request:", error);
    }
  };

  const handleNotificationPress = async (
    notification: FormattedNotification
  ) => {
    if (!isAuthenticated) return;

    try {
      if (!notification.read) {
        markAsReadMutation.mutate(notification._id);
      }

      switch (notification.type) {
        case "follow":
        case "followApproved":
          if (notification.sender?._id) {
            (navigation as any).navigate("Profile", {
              userId: notification.sender._id,
              username: notification.sender.username,
            });
          }
          break;

        case "followRequest":
          if (notification.sender && notification.sender.username) {
            Alert.alert(
              "Follow Request",
              `${notification.sender.username} wants to follow you`,
              [
                { text: "Ignore", style: "cancel" },
                {
                  text: "Reject",
                  onPress: () => handleFollowRequestAction(notification, false),
                },
                {
                  text: "Approve",
                  onPress: () => handleFollowRequestAction(notification, true),
                },
              ]
            );
          }
          break;

        case "like":
        case "comment":
        case "tag":
          if (notification.post) {
            (navigation as any).navigate("Post", { postId: notification.post });
          }
          break;

        case "reply":
        case "commentLike":
          if (notification.post) {
            (navigation as any).navigate("Post", {
              postId: notification.post,
              commentId: notification.comment,
            });
          }
          break;
      }
    } catch (error) {
      console.error("Error handling notification:", error);
    }
  };

  const handleMarkAllAsRead = () => {
    markAllAsReadMutation.mutate();
  };

  const handlePaymentIssue = () => {
    (navigation as any).navigate("Settings", { screen: "Subscription" });
  };

  const handleDeleteAll = () => {
    if (!isAuthenticated) return;

    showConfirmationDialog({
      title: "Delete All Notifications",
      message:
        "Are you sure you want to delete all notifications? This cannot be undone.",
      confirmText: "Delete All",
      confirmStyle: "destructive",
      onCancel: () => setDropdownVisible(false),
      onConfirm: async () => {
        const notificationIds = notifications.map((n) => n._id);

        queryClient.setQueryData(["notifications"], []);
        queryClient.setQueryData(["notifications", "unreadCount"], 0);

        for (const id of notificationIds) {
          try {
            await NotificationService.deleteNotification(id);
          } catch (error) {
            console.error(`Error deleting notification ${id}:`, error);
          }
        }

        setDropdownVisible(false);
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
      },
    });
  };

  // Close dropdown when touching outside
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (dropdownVisible) {
          setDropdownVisible(false);
          return true;
        }
        return false;
      }
    );

    return () => backHandler.remove();
  }, [dropdownVisible]);

  // Refetch notifications when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated) {
        refetch();
      }
    }, [isAuthenticated, refetch])
  );

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDarkMode ? "#000" : "#fff" },
      ]}
    >
      <View
        style={[
          styles.header,
          { borderBottomColor: isDarkMode ? "#2c2c2c" : "#e0e0e0" },
        ]}
      >
        <Text
          style={[styles.headerTitle, { color: isDarkMode ? "#fff" : "#000" }]}
        >
          Activity
        </Text>

        {notifications.length > 0 && (
          <>
            <TouchableOpacity
              onPress={() => setDropdownVisible(!dropdownVisible)}
              onLongPress={() => setDropdownVisible(true)}
              delayLongPress={300}
            >
              <Text style={styles.manageText}>Manage</Text>
            </TouchableOpacity>

            {dropdownVisible && (
              <View style={styles.dropdownMenu}>
                {notifications.some((n) => !n.read) && (
                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => {
                      handleMarkAllAsRead();
                      setDropdownVisible(false);
                    }}
                  >
                    <Text style={styles.dropdownItemText}>
                      Mark all as read
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.dropdownItem, { borderBottomWidth: 0 }]}
                  onPress={handleDeleteAll}
                >
                  <Text style={[styles.dropdownItemText, { color: "#ff4d4d" }]}>
                    Delete All
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        )}
      </View>

      {paymentPastDue && (
        <Pressable style={styles.paymentBanner} onPress={handlePaymentIssue}>
          <MaterialCommunityIcons
            name="alert-circle"
            size={22}
            color="#FFFFFF"
          />
          <View style={styles.paymentBannerContent}>
            <Text style={styles.paymentBannerTitle}>Payment Past Due</Text>
            <Text style={styles.paymentBannerText}>
              Please update your payment method to continue your subscription.
            </Text>
          </View>
          <MaterialCommunityIcons
            name="chevron-right"
            size={22}
            color="#FFFFFF"
          />
        </Pressable>
      )}

      {isLoading ? (
        <View
          style={[
            styles.loadingContainer,
            { backgroundColor: isDarkMode ? "#000" : "#fff" },
          ]}
        >
          <ActivitySkeletonList />
        </View>
      ) : notifications.length === 0 ? (
        <View
          style={[
            styles.emptyContainer,
            { backgroundColor: isDarkMode ? "#000" : "#fff" },
          ]}
        >
          <Text
            style={[styles.emptyText, { color: isDarkMode ? "#888" : "#666" }]}
          >
            No notifications yet
          </Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          renderItem={({ item }) => (
            <SwipeableNotification
              item={item}
              onPress={handleNotificationPress}
              onDelete={handleDeleteNotification}
              renderContent={(item) => <NotificationContent item={item} />}
            />
          )}
          keyExtractor={(item) => item._id}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refetch}
              colors={["#3498db"]}
              tintColor={isDarkMode ? "#3498db" : "#000"}
            />
          }
          contentContainerStyle={styles.listContent}
        />
      )}
    </SafeAreaView>
  );
};

export default ActivityScreen;

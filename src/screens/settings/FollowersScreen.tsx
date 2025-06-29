import LoadingSpinner from "@/src/components/Common/LoadingSpinner.native";
import { useFocusEffect } from "@react-navigation/native";
import { Button, CheckBox, Icon, Switch } from "@rneui/themed";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet, // Added Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { showMessage } from "react-native-flash-message";
import ProfileAvatar from "../../components/Common/ProfileAvatar";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import userService, { User } from "../../services/userService";

type FollowerWithAction = User & {
  isSelected?: boolean;
  isRemoving?: boolean;
  isUnfollowing?: boolean;
};

type ScreenMode = "following" | "followers";

const FollowersScreen = () => {
  // Correctly use isDarkMode from the context
  const { isDarkMode } = useTheme();
  const isDark = isDarkMode; // Assign the boolean directly
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [followers, setFollowers] = useState<FollowerWithAction[]>([]);
  const [following, setFollowing] = useState<FollowerWithAction[]>([]);
  const [mode, setMode] = useState<ScreenMode>("followers");
  const [batchMode, setBatchMode] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<Record<string, boolean>>(
    {}
  );

  const loadFollowers = async () => {
    if (!user?.username) return;
    try {
      setLoading(true);
      const followersData = await userService.getFollowers(user.username);
      setFollowers(
        followersData.map((f) => ({
          ...f,
          isSelected: false,
          isRemoving: false,
        }))
      );

      const followingData = await userService.getFollowing(user.username);
      setFollowing(
        followingData.map((f) => ({
          ...f,
          isSelected: false,
          isUnfollowing: false,
        }))
      );
    } catch (error) {
      showMessage({
        message: "Error loading followers",
        type: "danger",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadFollowers();
  }, [user?.username]);

  useFocusEffect(
    useCallback(() => {
      loadFollowers();
    }, [user?.username])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadFollowers();
  };

  const handleRemoveFollower = async (userId: string) => {
    try {
      // Update UI state
      setFollowers((prevFollowers) =>
        prevFollowers.map((f) =>
          f.id === userId ? { ...f, isRemoving: true } : f
        )
      );

      // Call API
      await userService.removeFollower(userId);

      // Update followers list
      setFollowers((prevFollowers) =>
        prevFollowers.filter((follower) => follower.id !== userId)
      );

      showMessage({
        message: "Follower removed successfully",
        type: "success",
      });
    } catch (error) {
      showMessage({
        message: "Failed to remove follower",
        type: "danger",
      });

      // Reset UI state
      setFollowers((prevFollowers) =>
        prevFollowers.map((f) =>
          f.id === userId ? { ...f, isRemoving: false } : f
        )
      );
    }
  };

  const handleUnfollow = async (userId: string) => {
    try {
      // Update UI state
      setFollowing((prevFollowing) =>
        prevFollowing.map((f) =>
          f.id === userId ? { ...f, isUnfollowing: true } : f
        )
      );

      // Call API
      await userService.followUser(userId, false);

      // Update following list
      setFollowing((prevFollowing) =>
        prevFollowing.filter((user) => user.id !== userId)
      );

      showMessage({
        message: "Unfollowed successfully",
        type: "success",
      });
    } catch (error) {
      showMessage({
        message: "Failed to unfollow",
        type: "danger",
      });

      // Reset UI state
      setFollowing((prevFollowing) =>
        prevFollowing.map((f) =>
          f.id === userId ? { ...f, isUnfollowing: false } : f
        )
      );
    }
  };

  const toggleSelectUser = (userId: string) => {
    setSelectedUsers((prev) => ({
      ...prev,
      [userId]: !prev[userId],
    }));
  };

  const handleBatchRemoveFollowers = async () => {
    const usersToRemove = followers.filter((f) => selectedUsers[f.id]);
    if (usersToRemove.length === 0) {
      showMessage({
        message: "No followers selected",
        type: "info",
      });
      return;
    }

    try {
      for (const user of usersToRemove) {
        await handleRemoveFollower(user.id);
      }

      setSelectedUsers({});
      setBatchMode(false);

      showMessage({
        message: `Removed ${usersToRemove.length} follower(s)`,
        type: "success",
      });
    } catch (error) {
      showMessage({
        message: "Failed to remove some followers",
        type: "danger",
      });
    }
  };

  const handleBatchUnfollow = async () => {
    const usersToUnfollow = following.filter((f) => selectedUsers[f.id]);
    if (usersToUnfollow.length === 0) {
      showMessage({
        message: "No users selected",
        type: "info",
      });
      return;
    }

    try {
      for (const user of usersToUnfollow) {
        await handleUnfollow(user.id);
      }

      setSelectedUsers({});
      setBatchMode(false);

      showMessage({
        message: `Unfollowed ${usersToUnfollow.length} user(s)`,
        type: "success",
      });
    } catch (error) {
      showMessage({
        message: "Failed to unfollow some users",
        type: "danger",
      });
    }
  };

  const selectAll = () => {
    const users = mode === "followers" ? followers : following;
    const newSelected: Record<string, boolean> = {};
    users.forEach((user) => {
      newSelected[user.id] = true;
    });
    setSelectedUsers(newSelected);
  };

  const deselectAll = () => {
    setSelectedUsers({});
  };

  const handleBatchAction = () => {
    if (mode === "followers") {
      handleBatchRemoveFollowers();
    } else {
      handleBatchUnfollow();
    }
  };

  const toggleBatchMode = () => {
    setBatchMode(!batchMode);
    if (batchMode) {
      // Clear selections when exiting batch mode
      setSelectedUsers({});
    }
  };

  if (loading && !refreshing) {
    return <LoadingSpinner />;
  }

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? "#121212" : "#FFFFFF",
      alignItems: "center", // Center the contentWrapper on web
    },
    contentWrapper: {
      flex: 1,
      width: "100%",
      ...(Platform.OS === "web" && {
        // Apply maxWidth only on web
        maxWidth: 900,
      }),
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? "#262626" : "#E5E5E5",
    },
    backButton: {
      padding: 8,
      marginRight: 12,
    },
    headerTitle: {
      fontFamily: "Roobert-Medium",
      fontSize: 20,
      color: isDark ? "#F4F4F5" : "#262626",
    },
    rightPlaceholder: {
      width: 40,
    },
    infoSection: {
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? "#262626" : "#E5E5E5",
    },
    headerText: {
      fontSize: 16,
      fontFamily: "Roobert-Medium",
      color: isDark ? "#F4F4F5" : "#262626",
    },
    description: {
      fontSize: 14,
      fontFamily: "Roobert-Regular",
      color: isDark ? "#A3A3A3" : "#525252",
      marginTop: 8,
    },
    userItem: {
      flexDirection: "row",
      alignItems: "center",
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? "#262626" : "#E5E5E5",
    },
    userInfo: {
      flex: 1,
      marginLeft: 12,
    },
    username: {
      fontSize: 14,
      fontFamily: "Roobert-Medium",
      color: isDark ? "#F4F4F5" : "#262626",
    },
    actionButton: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: isDark ? "#2a2a2a" : "#F4F4F5",
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
    },
    actionText: {
      fontSize: 14,
      fontFamily: "Roobert-Regular",
      color: "#EF4444",
      marginLeft: 4,
    },
    emptyContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    emptyText: {
      fontSize: 16,
      fontFamily: "Roobert-Regular",
      color: isDark ? "#A3A3A3" : "#525252",
      textAlign: "center",
    },
    tabs: {
      flexDirection: "row",
      borderBottomWidth: 1,
      borderBottomColor: isDark ? "#262626" : "#E5E5E5",
    },
    tab: {
      flex: 1,
      paddingVertical: 12,
      alignItems: "center",
    },
    activeTab: {
      borderBottomWidth: 2,
      borderBottomColor: isDark ? "#F4F4F5" : "#262626",
    },
    tabText: {
      fontSize: 14,
      fontFamily: "Roobert-Medium",
      color: isDark ? "#A3A3A3" : "#525252",
    },
    activeTabText: {
      color: isDark ? "#F4F4F5" : "#262626",
    },
    batchControls: {
      flexDirection: "row",
      justifyContent: "space-between",
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? "#262626" : "#E5E5E5",
    },
    batchModeRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? "#262626" : "#E5E5E5",
    },
    batchModeLabel: {
      fontSize: 14,
      fontFamily: "Roobert-Medium",
      color: isDark ? "#F4F4F5" : "#262626",
    },
    buttonGroup: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    button: {
      flex: 1,
      marginHorizontal: 4,
      borderRadius: 8,
    },
    buttonText: {
      fontSize: 14,
      fontFamily: "Roobert-Medium",
    },
  });

  const renderFollowerItem = ({ item }: { item: FollowerWithAction }) => (
    <View style={styles.userItem}>
      {batchMode && (
        <CheckBox
          checked={!!selectedUsers[item.id]}
          onPress={() => toggleSelectUser(item.id)}
          containerStyle={{
            marginLeft: 0,
            marginRight: 0,
            padding: 0,
            backgroundColor: "transparent",
            borderWidth: 0,
          }}
        />
      )}
      <ProfileAvatar
        username={item.username}
        profilePicture={item.profilePicture}
        updatedAt={item.updatedAt}
        size={40}
        rounded
      />
      <View style={styles.userInfo}>
        <Text style={styles.username}>@{item.username}</Text>
      </View>
      {!batchMode && (
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleRemoveFollower(item.id)}
          disabled={item.isRemoving}
        >
          {item.isRemoving ? (
            <ActivityIndicator size="small" color="#EF4444" />
          ) : (
            <>
              <Icon
                name="account-remove"
                type="material-community"
                size={16}
                color="#EF4444"
              />
              <Text style={styles.actionText}>Remove</Text>
            </>
          )}
        </TouchableOpacity>
      )}
    </View>
  );

  const renderFollowingItem = ({ item }: { item: FollowerWithAction }) => (
    <View style={styles.userItem}>
      {batchMode && (
        <CheckBox
          checked={!!selectedUsers[item.id]}
          onPress={() => toggleSelectUser(item.id)}
          containerStyle={{
            marginLeft: 0,
            marginRight: 0,
            padding: 0,
            backgroundColor: "transparent",
            borderWidth: 0,
          }}
        />
      )}
      <ProfileAvatar
        username={item.username}
        profilePicture={item.profilePicture}
        updatedAt={item.updatedAt}
        size={40}
        rounded
      />
      <View style={styles.userInfo}>
        <Text style={styles.username}>@{item.username}</Text>
      </View>
      {!batchMode && (
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleUnfollow(item.id)}
          disabled={item.isUnfollowing}
        >
          {item.isUnfollowing ? (
            <ActivityIndicator size="small" color="#EF4444" />
          ) : (
            <>
              <Icon
                name="account-remove"
                type="material-community"
                size={16}
                color="#EF4444"
              />
              <Text style={styles.actionText}>Unfollow</Text>
            </>
          )}
        </TouchableOpacity>
      )}
    </View>
  );

  const currentData = mode === "followers" ? followers : following;
  const renderItem =
    mode === "followers" ? renderFollowerItem : renderFollowingItem;
  const emptyText =
    mode === "followers"
      ? "You don't have any followers yet"
      : "You're not following anyone yet";

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Icon
            name="arrow-left"
            type="material-community"
            size={24}
            color={isDark ? "#ffffff" : "#000000"}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Manage Followers</Text>
        <View style={styles.rightPlaceholder} />
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, mode === "followers" && styles.activeTab]}
          onPress={() => {
            setMode("followers");
            setBatchMode(false);
            setSelectedUsers({});
          }}
        >
          <Text
            style={[
              styles.tabText,
              mode === "followers" && styles.activeTabText,
            ]}
          >
            Followers
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, mode === "following" && styles.activeTab]}
          onPress={() => {
            setMode("following");
            setBatchMode(false);
            setSelectedUsers({});
          }}
        >
          <Text
            style={[
              styles.tabText,
              mode === "following" && styles.activeTabText,
            ]}
          >
            Following
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.batchModeRow}>
        <Text style={styles.batchModeLabel}>Batch Edit</Text>
        <Switch
          value={batchMode}
          onValueChange={toggleBatchMode}
          color="#007AFF"
          style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
        />
      </View>

      {batchMode && (
        <View style={styles.buttonGroup}>
          <Button
            title="Select All"
            type="outline"
            containerStyle={styles.button}
            titleStyle={styles.buttonText}
            onPress={selectAll}
          />
          <Button
            title="Deselect All"
            type="outline"
            containerStyle={styles.button}
            titleStyle={styles.buttonText}
            onPress={deselectAll}
          />
          <Button
            title={
              mode === "followers" ? "Remove Selected" : "Unfollow Selected"
            }
            buttonStyle={{ backgroundColor: "#EF4444" }}
            containerStyle={styles.button}
            titleStyle={styles.buttonText}
            onPress={handleBatchAction}
          />
        </View>
      )}

      {/* Wrapper View for Max Width on Web */}
      <View style={styles.contentWrapper}>
        {currentData.length > 0 ? (
          <FlatList
            data={currentData}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          />
        ) : (
          <ScrollView
            contentContainerStyle={styles.emptyContainer}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          >
            <Text style={styles.emptyText}>{emptyText}</Text>
          </ScrollView>
        )}
      </View>
      {/* End Wrapper View */}
    </SafeAreaView>
  );
};

export default FollowersScreen;

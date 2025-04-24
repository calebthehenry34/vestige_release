import React from "react";
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Text,
  Animated,
} from "react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "../../context/ThemeContext";
import { useNotifications } from "../../context/NotificationContext";
import { usePostCreator } from "../../context/PostCreatorContext";
import { useScroll } from "../../context/ScrollContext";
import { Ionicons, Feather } from "@expo/vector-icons"; // Removed MaterialCommunityIcons as it's replaced

import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
// Removed unused TabParamList import

interface MobileNavProps extends BottomTabBarProps {
  isHidden?: boolean;
}

const MobileNav = ({
  isHidden,
  state,
  descriptors,
  navigation,
}: MobileNavProps) => {
  const translateY = React.useRef(new Animated.Value(0)).current;
  const { isNavbarVisible } = useScroll();
  const { isDarkMode } = useTheme(); // Use isDarkMode directly
  const { unreadCount } = useNotifications();
  const { isMenuVisible, setIsMenuVisible } = usePostCreator();

  React.useEffect(() => {
    Animated.spring(translateY, {
      toValue: isNavbarVisible ? 0 : 100,
      tension: 180,
      friction: 12,
      useNativeDriver: true,
    }).start();
  }, [isNavbarVisible, translateY]);

  React.useEffect(() => {
    console.log("Menu visibility changed in MobileNav:", isMenuVisible);
  }, [isMenuVisible]);

  if (isHidden) return null;

  // Use isDarkMode from context
  const iconColor = isDarkMode ? "#FFFFFF" : "#000000";
  const backgroundColor = isDarkMode ? "#000000" : "#FFFFFF";

  const styles = StyleSheet.create({
    container: {
      position: "absolute",
      bottom: 0, // Set to 0 to remove margin below the nav bar
      backgroundColor,
      zIndex: 1000,
      overflow: "hidden",
      paddingVertical: 8,
      paddingHorizontal: 16,
      paddingBottom: 16, // Added more padding at the bottom
      marginBottom: 0,
      ...Platform.select({
        web: {
          width: "100%",
          maxWidth: 480, // Match the container width in WebContentContainer
          left: 0,
          right: 0,
          borderBottomLeftRadius: 0,
          borderBottomRightRadius: 0,
          borderTopLeftRadius: 0,
          borderTopRightRadius: 0,
          boxShadow: "none", // Remove shadow on web
          zIndex: 2000, // Ensure navbar stays on top
        },
        default: {
          left: 8,
          right: 8,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
        },
      }),
    },
    content: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      height: 56,
      width: "100%",
    },
    button: {
      padding: 8,
      borderWidth: 0,
    },
    badge: {
      position: "absolute",
      top: -4,
      right: -4,
      backgroundColor: "#EF4444",
      borderRadius: 8,
      minWidth: 16,
      height: 16,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 4,
    },
    badgeText: {
      color: "#FFFFFF",
      fontSize: 10,
      fontWeight: "bold",
    },
    shadow: {
      shadowColor: "#000",
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 5,
    },
  });

  return (
    <Animated.View
      style={[
        styles.container,
        styles.shadow,
        {
          transform: [{ translateY }],
        },
      ]}
    >
      <View style={styles.content}>
        {/* Home Button */}
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate("index")} // Corrected screen name
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons
            name={state.index === 0 ? "home" : "home-outline"}
            size={24}
            color={iconColor}
          />
        </TouchableOpacity>

        {/* Explore Button */}
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate("explore")} // Corrected screen name
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons
            name={state.index === 1 ? "search" : "search-outline"}
            size={24}
            color={iconColor}
          />
        </TouchableOpacity>

        {/* Plus Button (Post Creator) */}
        <TouchableOpacity
          style={[styles.button, { zIndex: 1000 }]}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          onPress={React.useCallback(async () => {
            console.log("Plus icon pressed");
            try {
              await Haptics.selectionAsync();
              // Toggle post creator menu visibility
              setIsMenuVisible(true);
              // Add back navigation to createPost - it's needed for the image editor flow
              // The app is likely using a mix of Expo Router and React Navigation
              navigation.navigate("createPost");
            } catch (error) {
              console.error("Error handling plus icon press:", error);
            }
          }, [setIsMenuVisible, navigation])}
        >
          <Ionicons name="add-circle-outline" size={28} color={iconColor} />
          {/* Changed icon slightly */}
        </TouchableOpacity>

        {/* Activity Button */}
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate("activity")}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          {unreadCount > 0 ? (
            <View>
              <Ionicons
                name={
                  state.index === 3 ? "notifications" : "notifications-outline"
                }
                size={24}
                color={iconColor}
              />
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            </View>
          ) : (
            <Ionicons
              name={
                state.index === 3 ? "notifications" : "notifications-outline"
              }
              size={24}
              color={iconColor}
            />
          )}
        </TouchableOpacity>

        {/* Video Button */}
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate("VideoFeed")}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons
            name={state.index === 4 ? "play-circle" : "play-circle-outline"}
            size={24}
            color={iconColor}
          />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

export default MobileNav;

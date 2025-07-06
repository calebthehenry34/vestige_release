import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../../context/ThemeContext";
import sixesService from "../../../services/sixesService";
import { MainStackParamList } from "../../../types/navigation";
import { Six } from "../../../types/six";
import SixTile from "./SixTile";
import SixTileSkeleton from "./SixTileSkeleton";

interface SixesListProps {
  onError?: (error: Error) => void;
}

const SixesList: React.FC<SixesListProps> = ({ onError }) => {
  const navigation =
    useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { themeMode } = useTheme();
  const isDark = themeMode === "dark";

  const {
    data: sixes = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["sixes", "feed"],
    queryFn: () => sixesService.getFeedSixes(),
    select: (data) => {
      if (error) {
        console.error("Error loading sixes:", error);
        onError?.(error);
      }
      return data;
    },
  });

  // Handle error callback using useEffect
  // useEffect(() => {
  //   if (error) {
  //     console.error("Error loading sixes:", error);
  //     onError?.(error);
  //   }
  // }, [error, onError]);

  const handleSixPress = (six: Six) => {
    const parentNav = navigation.getParent();
    if (parentNav) {
      router.push(
        `/sixes-viewer?userId=${six.user._id}&initialSixId=${six._id}`
      );
    } else {
      console.error(
        "Could not find parent navigator to navigate to SixesViewer"
      );
      router.push({
        pathname: "/sixes-viewer",
        params: { userId: six.user._id, initialSixId: six._id },
      });
    }
  };

  const handleRetry = () => {
    refetch();
  };

  // If there are no sixes and we're not loading, don't render anything
  if (!isLoading && sixes.length === 0 && !error) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <Text
          style={[
            styles.sectionTitle,
            { color: isDark ? "#FFFFFF" : "#000000" },
          ]}
        >
          Sixes
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/sixes-screen")}
          style={styles.seeAllButton}
        >
          <Text
            style={[styles.seeAllText, { color: isDark ? "#999" : "#666" }]}
          >
            See all
          </Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          scrollEnabled={false}
        >
          {[...Array(3)].map((_, index) => (
            <SixTileSkeleton
              key={`six-skeleton-${index}`}
              width={150}
              height={250}
            />
          ))}
        </ScrollView>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text
            style={[
              styles.errorText,
              { color: isDark ? "#FF6B6B" : "#D32F2F" },
            ]}
          >
            Failed to load sixes
          </Text>
          <TouchableOpacity onPress={handleRetry} style={styles.retryButton}>
            <MaterialCommunityIcons
              name="reload"
              size={16}
              color={isDark ? "#FFFFFF" : "#000000"}
            />
            <Text
              style={[
                styles.retryText,
                { color: isDark ? "#FFFFFF" : "#000000" },
              ]}
            >
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {sixes.map((six) => (
            <SixTile
              key={six._id}
              six={six}
              onPress={() => handleSixPress(six)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    // Remove marginBottom: 16 - Let parent control vertical spacing
  },
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 20,
    paddingBottom: 12,
    fontWeight: "600",
    fontFamily: "Roobert-Medium",
    marginBottom: 12,
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  seeAllButton: {
    padding: 4,
  },
  seeAllText: {
    fontSize: 14,
    fontFamily: "Roobert-Regular",
    color: "#444",
  },
  scrollContent: {
    paddingLeft: 16,
    paddingRight: 8,
  },
  errorContainer: {
    height: 180,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  errorText: {
    marginBottom: 8,
    fontSize: 14,
    fontFamily: "Roobert-Regular",
    textAlign: "center",
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  retryText: {
    marginLeft: 4,
    fontSize: 14,
    fontFamily: "Roobert-Regular",
  },
});

export default SixesList;

import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../context/ThemeContext";

const RoadmapScreen = () => {
  const { themeMode } = useTheme();
  const isDark = themeMode === "dark";

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: isDark ? "#121212" : "#FFFFFF",
    },
    text: {
      fontFamily: "Roobert-Regular",
      fontSize: 16,
      color: isDark ? "#F4F4F5" : "#262626",
    },
  });

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Roadmap Screen</Text>
    </View>
  );
};

export default RoadmapScreen;

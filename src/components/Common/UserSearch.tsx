import { Icon, ListItem } from "@rneui/themed";
import axios from "axios";
import { debounce } from "lodash";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { getApiUrl } from "../../config/config";
import { useTheme } from "../../context/ThemeContext";
import ProfileAvatar from "./ProfileAvatar";

interface User {
  _id: string;
  username: string;
  profilePicture?: string;
}

interface Props {
  onTagUser: (user: User) => void;
  onRemoveTag: (userId: string) => void;
  taggedUsers: User[];
  placeholder?: string;
}

const UserSearch: React.FC<Props> = ({
  onTagUser,
  onRemoveTag,
  taggedUsers,
  placeholder = "Tag people...",
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { themeMode } = useTheme();
  const isDark = themeMode === "dark";

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce(async (term: string) => {
      if (!term.trim()) {
        setSearchResults([]);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const response = await axios.get<{ users: User[] }>(
          getApiUrl(`users/search?q=${encodeURIComponent(term)}`)
        );
        setSearchResults(
          response.data.users.filter(
            (user) => !taggedUsers.some((tagged) => tagged._id === user._id)
          )
        );
      } catch (err) {
        console.error("Error searching users:", err);
        setError("Failed to search users");
        setSearchResults([]);
      } finally {
        setLoading(false);
      }
    }, 300),
    [taggedUsers]
  );

  const handleSearch = (text: string) => {
    setSearchTerm(text);
    debouncedSearch(text);
  };

  const handleSelectUser = (user: User) => {
    onTagUser(user);
    setSearchTerm("");
    setSearchResults([]);
  };

  const styles = StyleSheet.create({
    container: {
      width: "100%",
    },
    inputContainer: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: isDark ? "#404040" : "#E5E5E5",
      borderRadius: 8,
      backgroundColor: isDark ? "#262626" : "#FFFFFF",
      paddingHorizontal: 16,
      marginBottom: taggedUsers.length > 0 ? 12 : 0,
    },
    icon: {
      marginRight: 8,
    },
    input: {
      flex: 1,
      paddingVertical: 12,
      fontFamily: "Roobert-Regular",
      fontSize: 16,
      color: isDark ? "#F4F4F5" : "#262626",
    },
    tagsContainer: {
      flexDirection: "row",
      flexWrap: "wrap",
      marginHorizontal: -4,
      marginBottom: searchResults.length > 0 ? 12 : 0,
    },
    searchResults: {
      maxHeight: 200,
      borderWidth: 1,
      borderColor: isDark ? "#404040" : "#E5E5E5",
      borderRadius: 8,
      backgroundColor: isDark ? "#262626" : "#FFFFFF",
    },
    searchResultItem: {
      backgroundColor: "transparent",
      paddingVertical: 8,
    },
    noResults: {
      padding: 16,
      alignItems: "center",
    },
    noResultsText: {
      color: isDark ? "#A3A3A3" : "#737373",
      fontFamily: "Roobert-Regular",
      fontSize: 14,
    },
    errorText: {
      color: "#DC2626",
      fontFamily: "Roobert-Regular",
      fontSize: 14,
      textAlign: "center",
      padding: 16,
    },
    tagWrapper: {
      margin: 4,
    },
    tag: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: isDark ? "#1D4ED8" : "#DBEAFE",
      borderRadius: 16,
      paddingVertical: 6,
      paddingHorizontal: 12,
    },
    tagText: {
      color: isDark ? "#FFFFFF" : "#1E40AF",
      fontFamily: "Roobert-Medium",
      fontSize: 14,
      marginRight: 6,
    },
    removeButton: {
      padding: 2,
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.inputContainer}>
        <Icon
          name="account"
          type="material-community"
          size={20}
          color={isDark ? "#A3A3A3" : "#737373"}
          style={styles.icon}
        />
        <TextInput
          value={searchTerm}
          onChangeText={handleSearch}
          placeholder={placeholder}
          placeholderTextColor={isDark ? "#A3A3A3" : "#737373"}
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
        {loading && (
          <ActivityIndicator
            size="small"
            color={isDark ? "#A3A3A3" : "#737373"}
          />
        )}
      </View>

      {/* Tagged Users */}
      {taggedUsers.length > 0 && (
        <ScrollView
          horizontal={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.tagsContainer}
        >
          {taggedUsers.map((user) => (
            <View key={user._id} style={styles.tagWrapper}>
              <View style={styles.tag}>
                <Text style={styles.tagText}>{user.username}</Text>
                <TouchableOpacity
                  onPress={() => onRemoveTag(user._id)}
                  style={styles.removeButton}
                  hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
                >
                  <Icon
                    name="close-circle"
                    type="material-community"
                    size={16}
                    color={isDark ? "#FFFFFF" : "#1E40AF"}
                  />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Search Results */}
      {searchTerm.length > 0 && (
        <View style={styles.searchResults}>
          {error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : searchResults.length > 0 ? (
            <FlatList
              data={searchResults}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => (
                <ListItem
                  Component={TouchableOpacity as any}
                  onPress={() => handleSelectUser(item)}
                  containerStyle={[
                    styles.searchResultItem,
                    { borderBottomColor: isDark ? "#404040" : "#E5E5E5" },
                  ]}
                >
                  <ProfileAvatar
                    rounded
                    size={32}
                    username={item.username}
                    profilePicture={item.profilePicture}
                  />
                  <ListItem.Content>
                    <ListItem.Title
                      style={{
                        color: isDark ? "#F4F4F5" : "#262626",
                        fontFamily: "Roobert-Medium",
                      }}
                    >
                      {item.username}
                    </ListItem.Title>
                  </ListItem.Content>
                </ListItem>
              )}
            />
          ) : (
            !loading && (
              <View style={styles.noResults}>
                <Text style={styles.noResultsText}>No users found</Text>
              </View>
            )
          )}
        </View>
      )}
    </View>
  );
};

export default UserSearch;

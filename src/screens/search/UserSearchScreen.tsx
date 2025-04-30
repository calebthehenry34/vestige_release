import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Dimensions,
  ImageBackground,
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { useTheme } from '../../context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import userService from '../../services/userService';
import { api } from '../../services/AxiosService';
import { User } from '../../types/user';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList, AuthStackParamList } from '../../types/navigation'; // Import AuthStackParamList if needed for navigation type
import { RouteProp } from '@react-navigation/native';
import { getMediaUrl, DEFAULT_AVATAR } from '../../utils/imageUtils';
import { LinearGradient } from 'expo-linear-gradient';
import { debounce } from 'lodash';
import ProfileAvatar from '../../components/Common/ProfileAvatar';
import { router } from 'expo-router';

type UserSearchScreenNavigationProp = NativeStackNavigationProp<
  MainStackParamList,
  'UserSearch'
>;

// Define the RouteProp type even if optional
type UserSearchScreenRouteProp = RouteProp<MainStackParamList, 'UserSearch'>;

// Define more generic props for reusability
interface UserSearchScreenProps {
  navigation: any; // Use 'any' for broader compatibility or create a specific combined type
  route?: UserSearchScreenRouteProp; // Route is optional
  // New props for customization
  mode?: 'search' | 'selection';
  onUserSelect?: (user: User) => void; // Callback for selection mode
  selectedUsers?: Set<string>; // Set of selected user IDs
  hideHeader?: boolean;
  initialQuery?: string;
  fetchEndpoint?: string; // Optional endpoint override
}

const { width } = Dimensions.get('window');
const GRID_SPACING = 12;
const NUM_COLUMNS = 2;
const ITEM_SIZE = (width - (NUM_COLUMNS + 1) * GRID_SPACING) / NUM_COLUMNS;

const UserSearchScreen = ({
  navigation,
  route,
  mode = 'search',
  onUserSelect,
  selectedUsers = new Set<string>(),
  hideHeader = false,
  initialQuery = '',
  fetchEndpoint = '/public/users', // Default endpoint
}: UserSearchScreenProps) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const insets = useSafeAreaInsets();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialQuery); // Use initialQuery
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(
    async (query = searchQuery) => {
      // Use state searchQuery default
      try {
        setLoading(true);
        setError(null);

        // Use the provided endpoint or the default public one
        const endpoint = fetchEndpoint || '/public/users';
        const apiUrl = api.defaults.baseURL || 'http://10.0.0.151:3003/api';
        // Use axios instance for consistency if possible, otherwise fetch
        // Assuming 'api' is configured axios instance
        const response = await api.get(endpoint, {
          params: query ? { q: query } : {},
        }); // Pass query if endpoint supports it

        // Adjust based on actual API response structure (e.g., response.data.users or just response.data)
        const responseData = response.data?.users || response.data; // Use response.data from axios

        if (!Array.isArray(responseData)) {
          // Check the correct variable
          throw new Error('Invalid response format');
        }

        // Map the response to User objects
        const allUsers: User[] = responseData.map(
          (userData: any): User => ({
            // Ensure return type is User
            id: userData._id || userData.id || '', // Ensure id is always a string
            username: userData.username,
            email: userData.email,
            name:
              userData.firstName && userData.lastName
                ? `${userData.firstName} ${userData.lastName}`
                : userData.username,
            profilePicture: userData.profilePicture || null, // Handle null profile picture
            accountStatus: userData.accountStatus || 'active', // Default status
            createdAt: userData.createdAt || new Date().toISOString(),
            updatedAt: userData.updatedAt || new Date().toISOString(),
            // Add other potential fields if needed by User type
            bio: userData.bio || '',
            followersCount: userData.followersCount || 0,
            followingCount: userData.followingCount || 0,
            // isFollowing: userData.isFollowing || false, // Assuming User type includes this, otherwise remove
          })
        );

        // Filtering might be handled by the API if query param is used, otherwise filter client-side
        // If endpoint doesn't support query param, uncomment and adjust filtering:
        // const filteredUsers = query
        //   ? allUsers.filter(
        //       user => {
        //         const username = user.username || '';
        //         const name = user.name || '';
        //         const queryLower = query.toLowerCase();
        //         return username.toLowerCase().includes(queryLower) ||
        //                name.toLowerCase().includes(queryLower);
        //       }
        //     )
        //   : allUsers;
        // setUsers(filteredUsers);

        setUsers(allUsers); // Assuming API handles filtering if query is passed
      } catch (err) {
        console.error(`Error fetching users from ${fetchEndpoint}:`, err);
        setError(err instanceof Error ? err.message : 'Failed to fetch users');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [fetchEndpoint]
  ); // Add fetchEndpoint dependency

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce((query: string) => fetchUsers(query), 500),
    [fetchUsers] // Keep fetchUsers dependency
  );

  useEffect(() => {
    fetchUsers(searchQuery); // Fetch with initial/current query
  }, [fetchUsers]); // fetchUsers dependency already includes fetchEndpoint

  const handleSearch = (text: string) => {
    setSearchQuery(text);
    debouncedSearch(text);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchUsers(searchQuery);
  };

  const handleUserPress = (user: User) => {
    if (mode === 'selection' && onUserSelect) {
      onUserSelect(user); // Call callback in selection mode
    } else if (mode === 'search') {
      // Default navigation behavior for search mode
      router.push({
        pathname: '/profile',
        params: {
          userId: user.id,
          username: user.username, // Add username parameter to ensure correct profile lookup
        },
      });
      // navigation.navigate('Profile', {
      //   userId: user.id,
      //   username: user.username, // Add username parameter to ensure correct profile lookup
      // });
    }
  };

  const renderUserTile = ({ item }: { item: User }) => {
    return (
      <TouchableOpacity
        style={[
          styles.userTile,
          { backgroundColor: isDark ? '#1E1E1E' : '#F0F0F0' },
          mode === 'selection' &&
            selectedUsers.has(item.id) &&
            styles.userTileSelected, // Add selected style
        ]}
        onPress={() => handleUserPress(item)}
      >
        {mode === 'selection' && (
          <View style={styles.selectionOverlay}>
            <Icon
              name={
                selectedUsers.has(item.id)
                  ? 'check-circle'
                  : 'radio-button-unchecked'
              }
              type="material"
              color="#FFFFFF"
              size={24}
              containerStyle={styles.selectionIcon}
            />
          </View>
        )}
        <ImageBackground
          source={
            item.profilePicture
              ? { uri: getMediaUrl(item.profilePicture) }
              : DEFAULT_AVATAR
          }
          style={styles.userBackground}
          imageStyle={styles.userBackgroundImage}
        >
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.7)']}
            style={styles.userGradient}
          >
            <Text style={styles.username}>{item.username}</Text>
          </LinearGradient>
        </ImageBackground>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#000000' : '#FFFFFF',
          paddingTop: hideHeader ? 0 : insets.top, // Adjust padding if header is hidden
        },
      ]}
    >
      {!hideHeader && ( // Conditionally render header
        <View
          style={[
            styles.header,
            { borderBottomColor: isDark ? '#33333333' : '#EEEEEE' },
          ]}
        >
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Icon
              name="arrow-left"
              type="material-community"
              color={isDark ? '#FFFFFF' : '#000000'}
              size={24}
            />
          </TouchableOpacity>
          <Text
            style={[
              styles.headerTitle,
              { color: isDark ? '#FFFFFF' : '#000000' },
            ]}
          >
            User Search
          </Text>
        </View>
      )}

      <View
        style={[
          // Keep search bar always visible
          styles.searchContainer,
          { backgroundColor: isDark ? '#1E1E1E' : '#F5F5F5' },
        ]}
      >
        <Icon
          name="search"
          type="material"
          color={isDark ? '#FFFFFF80' : '#00000080'}
          size={20}
          containerStyle={styles.searchIcon}
        />
        <TextInput
          style={[
            styles.searchInput,
            { color: isDark ? '#FFFFFF' : '#000000' },
          ]}
          placeholder="Search users..."
          placeholderTextColor={isDark ? '#FFFFFF80' : '#00000080'}
          value={searchQuery}
          onChangeText={handleSearch}
          autoCapitalize="none"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            onPress={() => handleSearch('')}
            style={styles.clearButton}
          >
            <Icon
              name="close-circle"
              type="material-community"
              color={isDark ? '#FFFFFF80' : '#00000080'}
              size={20}
            />
          </TouchableOpacity>
        )}
      </View>

      {loading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0F62FE" />
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => fetchUsers(searchQuery)}
          >
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={users}
          renderItem={renderUserTile}
          keyExtractor={(item) => item.id}
          numColumns={NUM_COLUMNS}
          contentContainerStyle={styles.userGrid}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={isDark ? '#FFFFFF' : '#000000'}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text
                style={[
                  styles.emptyText,
                  { color: isDark ? '#FFFFFF' : '#000000' },
                ]}
              >
                {searchQuery
                  ? 'No users found matching your search'
                  : 'No users found'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor set dynamically
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    // borderBottomColor set dynamically
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    fontFamily: 'Roobert-Medium',
    // color set dynamically
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    // backgroundColor set dynamically
    borderRadius: 8,
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    fontFamily: 'Roobert-Regular',
    // color set dynamically
  },
  clearButton: {
    padding: 4,
  },
  userGrid: {
    padding: GRID_SPACING,
  },
  userTile: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    margin: GRID_SPACING / 2,
    borderRadius: 12,
    overflow: 'hidden',
    // backgroundColor set dynamically
  },
  userBackground: {
    width: '100%',
    height: '100%',
    justifyContent: 'flex-end',
  },
  userBackgroundImage: {
    resizeMode: 'cover',
  },
  userGradient: {
    padding: 12,
    height: '40%',
    justifyContent: 'flex-end',
  },
  username: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Roobert-Medium',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  errorText: {
    color: '#FF4444',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#0F62FE',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    height: 200,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    // color set dynamically
  },
  // Styles for selection mode
  userTileSelected: {
    borderColor: '#0F62FE',
    borderWidth: 2,
  },
  selectionOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectionIcon: {
    // Optional: Add background for better visibility
    // backgroundColor: 'rgba(0, 0, 0, 0.5)',
    // borderRadius: 15,
    // padding: 2,
  },
});

export default UserSearchScreen;

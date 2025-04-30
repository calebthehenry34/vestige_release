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
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { useTheme } from '../../context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../types/navigation';
import { RouteProp } from '@react-navigation/native';
import { debounce } from 'lodash';
import hashtagService, { Hashtag } from '../../services/hashtagService';
import { router } from 'expo-router';

type HashtagSearchScreenNavigationProp = NativeStackNavigationProp<
  MainStackParamList,
  'HashtagSearch'
>;

type HashtagSearchScreenRouteProp = RouteProp<
  MainStackParamList,
  'HashtagSearch'
>;

type HashtagSearchScreenProps = {
  navigation: HashtagSearchScreenNavigationProp;
  route: HashtagSearchScreenRouteProp;
};

const { width } = Dimensions.get('window');

const HashtagSearchScreen = ({
  navigation,
  route,
}: HashtagSearchScreenProps) => {
  const { isDarkMode } = useTheme(); // Use isDarkMode
  const isDark = isDarkMode; // Assign isDarkMode to isDark
  const insets = useSafeAreaInsets();

  const [hashtags, setHashtags] = useState<Hashtag[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const fetchHashtags = useCallback(async (query = '') => {
    try {
      setLoading(true);
      setError(null);

      if (query) {
        // Search hashtags with the query
        const searchResults = await hashtagService.searchHashtags(query);
        setHashtags(searchResults);
      } else {
        // Get all hashtags for browsing
        const allHashtags = await hashtagService.getAllHashtags();
        setHashtags(allHashtags);
      }
    } catch (err) {
      console.error('Error fetching hashtags:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch hashtags');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce((query: string) => {
      fetchHashtags(query);
    }, 500),
    [fetchHashtags]
  );

  useEffect(() => {
    fetchHashtags();
  }, [fetchHashtags]);

  const handleSearch = (text: string) => {
    setSearchQuery(text);
    debouncedSearch(text);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchHashtags(searchQuery);
  };

  const handleHashtagPress = (hashtag: Hashtag) => {
    // Use the navigation prop (adapter) to navigate to the React Navigation screen name
    // The adapter will handle converting this to router.push('/(main)/hashtag-results', ...)
    router.push({
      pathname: '/hashtag-results',
      params: {
        tag: hashtag.tag,
      },
    });
    // navigation.navigate('HashtagResults', { tag: hashtag.tag });
  };

  const renderHashtagItem = ({ item }: { item: Hashtag }) => {
    return (
      <TouchableOpacity
        style={[
          styles.hashtagItem,
          { borderBottomColor: isDark ? '#33333333' : '#EEEEEE' },
        ]}
        onPress={() => handleHashtagPress(item)}
      >
        <View style={styles.hashtagContent}>
          <Text
            style={[
              styles.hashtagName,
              { color: isDark ? '#FFFFFF' : '#000000' },
            ]}
          >
            #{item.tag}
          </Text>
          <Text
            style={[
              styles.hashtagCount,
              { color: isDark ? '#FFFFFF80' : '#00000080' },
            ]}
          >
            {item.count.toLocaleString()} posts
          </Text>
        </View>
        <Icon
          name="chevron-right"
          type="material-community"
          color={isDark ? '#FFFFFF80' : '#00000080'}
          size={20}
        />
      </TouchableOpacity>
    );
  };

  const renderSearchResults = () => {
    return (
      <FlatList
        data={hashtags}
        renderItem={renderHashtagItem}
        keyExtractor={(item) => item.id || item.tag}
        contentContainerStyle={styles.listContent}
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
                ? `No hashtags found matching "${searchQuery}"`
                : 'No hashtags available'}
            </Text>
          </View>
        }
      />
    );
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#000000' : '#FFFFFF',
          paddingTop: insets.top,
        },
      ]}
    >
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
          Hashtags
        </Text>
      </View>

      <View
        style={[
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
          placeholder="Search hashtags..."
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
            onPress={() => fetchHashtags(searchQuery)}
          >
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        renderSearchResults()
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor is set dynamically
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    // borderBottomColor is set dynamically
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    fontFamily: 'Roobert-Medium',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    // backgroundColor is set dynamically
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
  },
  clearButton: {
    padding: 4,
  },
  listContent: {
    paddingBottom: 20,
  },
  hashtagItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    // borderBottomColor is set dynamically
  },
  hashtagContent: {
    flex: 1,
  },
  hashtagName: {
    fontSize: 16,
    fontWeight: '500',
    fontFamily: 'Roobert-Medium',
    marginBottom: 4,
  },
  hashtagCount: {
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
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
  },
});

export default HashtagSearchScreen;

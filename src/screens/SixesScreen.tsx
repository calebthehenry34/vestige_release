import * as ImagePicker from 'expo-image-picker';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Dimensions,
  FlatList,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import sixesService from '../services/sixesService';
import { Six } from '../types/six';

import { Feather } from '@expo/vector-icons'; // Import Feather
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import SixTile from '../features/sixes/components/SixTile';
import SixTileSkeleton from '../features/sixes/components/SixTileSkeleton'; // Import skeleton

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GAP = 6; // Define the single gap value for rows and columns
const NUM_COLUMNS = 3;
// Calculate item width based on screen width minus gaps *between* columns
const ITEM_WIDTH = (SCREEN_WIDTH - GAP * (NUM_COLUMNS - 1)) / NUM_COLUMNS;
const ITEM_HEIGHT = ITEM_WIDTH * (16 / 9); // Maintain aspect ratio

type Props = {};

const SixesScreen: React.FC<Props> = ({}) => {
  const { themeMode } = useTheme();

  const isDark = themeMode === 'dark';

  const [sixes, setSixes] = useState<Six[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSixes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const fetchedSixes = await sixesService.getFeedSixes();
      setSixes(fetchedSixes);
      setLoading(false);
    } catch (error: any) {
      console.error('Error loading sixes:', error);
      setError(error.message || 'Failed to load videos');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSixes();
  }, [loadSixes]);

  const handleCreateFirstSix = async () => {
    try {
      await Haptics.selectionAsync();
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Sorry, we need camera roll permissions to make this work!'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        aspect: [9, 16],
        quality: 1,
        videoMaxDuration: 6,
      });

      if (!result.canceled && result.assets[0]) {
        router.push({
          pathname: '/sixes-creator',
          params: {
            videoUri: result.assets[0].uri,
            isSix: 'true',
          },
        });
        // navigation.navigate('SixesCreator', {
        //   videoUri: result.assets[0].uri,
        //   isSix: true,
        // });
      }
    } catch (error) {
      console.error('Error launching video picker for Sixes:', error);
      Alert.alert('Error', 'Could not open video library.');
    }
  };

  const handleSixPress = (six: Six) => {
    router.push({
      pathname: '/sixes-viewer',
      params: {
        userId: six.user._id,
        initialSixId: six._id,
      },
    });
    // navigation.navigate('SixesViewer', {
    //   userId: six.user._id,
    //   initialSixId: six._id,
    // });
  };

  // Pass index to renderGridItem
  const renderGridItem = ({ item, index }: { item: Six; index: number }) => {
    // Apply conditional margin based on index
    const itemStyle = [
      styles.gridItemContainer,
      (index + 1) % NUM_COLUMNS !== 0 && { marginRight: GAP }, // Add right margin unless it's the last item in the row
    ];
    return (
      <View style={itemStyle}>
        <SixTile six={item} onPress={() => handleSixPress(item)} />
      </View>
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity style={styles.backButton} onPress={router.back}>
        <Feather name='arrow-left' size={20} color={isDark ? '#fff' : '#000'} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: isDark ? '#fff' : '#000' }]}>
        Videos
      </Text>
    </View>
  );

  // Render skeleton grid while loading
  if (loading) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
        ]}
      >
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
        {renderHeader()}
        <FlatList
          data={[...Array(10)]} // Render 12 skeleton items
          renderItem={({ index }) => {
            // Pass index to skeleton renderItem
            // Apply conditional margin based on index
            const itemStyle = [
              styles.gridItemContainer,
              (index + 1) % NUM_COLUMNS !== 0 && { marginRight: GAP }, // Add right margin unless it's the last item in the row
            ];
            return (
              <View style={itemStyle}>
                <SixTileSkeleton width={ITEM_WIDTH} height={ITEM_HEIGHT} />
              </View>
            );
          }}
          keyExtractor={(_, index) => `skeleton-${index}`}
          numColumns={NUM_COLUMNS}
          contentContainerStyle={styles.gridContainer}
          columnWrapperStyle={styles.row} // Apply row styling for spacing
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
        ]}
      >
        {renderHeader()}
        <View style={styles.centered}>
          <Text
            style={[
              styles.errorText,
              { color: isDark ? '#FFFFFF' : '#000000' },
            ]}
          >
            {error} {/* Consider adding back button here too if needed */}
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadSixes}>
            <Text
              style={[
                styles.retryText,
                { color: isDark ? '#ae25e3' : '#ae25e3' },
              ]}
            >
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!loading && sixes.length === 0) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
        ]}
      >
        {renderHeader()}
        <View style={styles.centered}>
          <Text
            style={[
              styles.emptyText,
              { color: isDark ? '#FFFFFF' : '#000000' },
            ]}
          >
            Be the first to create a Six!{' '}
            {/* Consider adding back button here too if needed */}
          </Text>
          <TouchableOpacity
            style={styles.createButton}
            onPress={handleCreateFirstSix}
          >
            <Text style={styles.createButtonText}>Create your first Six</Text>
          </TouchableOpacity>
        </View>
        {/* Remove redundant back button here */}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
      ]}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      {renderHeader()}
      <FlatList
        data={sixes}
        renderItem={renderGridItem}
        keyExtractor={(item) => item._id}
        numColumns={NUM_COLUMNS}
        contentContainerStyle={styles.gridContainer}
        columnWrapperStyle={styles.row} // Apply row styling for spacing
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 0, // Let items define spacing
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
    fontFamily: 'Roobert-Regular',
  },
  retryButton: {
    padding: 8,
  },
  retryText: {
    fontSize: 16,
    fontFamily: 'Roobert-Medium',
  },
  gridContainer: {
    marginTop: 10,
    marginHorizontal: 10,
    paddingBottom: GAP, // Space below last row
    paddingHorizontal: GAP, // Add horizontal padding to match vertical GAP
  },
  row: {
    // Remove justifyContent, use flex-start (default)
    marginBottom: GAP, // Vertical gap between rows
    // Ensure row takes full width if needed (might not be necessary)
    // width: '100%',
  },
  gridItemContainer: {
    width: ITEM_WIDTH, // Use calculated width
    height: ITEM_HEIGHT, // Use calculated height
    // marginBottom handled by row style
    // marginRight handled conditionally in renderItem
  },
  // Match VideoGridScreen header style
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(150, 150, 150, 0.2)',
  },
  backButton: {
    marginRight: 16, // Match VideoGridScreen
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Roobert-Medium', // Match VideoGridScreen
  },
  emptyText: {
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 24,
    fontFamily: 'Roobert-Regular',
  },
  createButton: {
    backgroundColor: '#2ECC71',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 25,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Roobert-Medium',
  },
});

export default SixesScreen;

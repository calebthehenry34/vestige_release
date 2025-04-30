import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import { DraftImage } from '../../../types/draft';
import { router } from 'expo-router';

type Props = NativeStackScreenProps<MainStackParamList, 'PhotoEditor'>;

export default function PinturaFallback({ route, navigation }: Props) {
  const { uri } = route.params;
  const theme = route.params.theme || 'light';
  const isDark = themeMode === 'dark';

  const [imageData, setImageData] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState('normal');

  // Available filters
  const filters = [
    { id: 'normal', name: 'Normal' },
    { id: 'clarendon', name: 'Clarendon' },
    { id: 'gingham', name: 'Gingham' },
    { id: 'moon', name: 'Moon' },
    { id: 'lark', name: 'Lark' },
    { id: 'reyes', name: 'Reyes' },
  ];

  // Load image
  useEffect(() => {
    const loadImage = async () => {
      if (!uri) {
        setError('No image URI provided');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        console.log('[PinturaFallback] Loading image from URI:', uri);

        // Check if file exists
        const fileInfo = await FileSystem.getInfoAsync(uri);
        if (!fileInfo.exists) {
          throw new Error('Image file not found');
        }

        // Load the image - no need to convert to base64 for display
        setImageData(uri);
        setIsLoading(false);
      } catch (error) {
        console.error('[PinturaFallback] Failed to load image:', error);
        setError(
          `Failed to load image: ${error instanceof Error ? error.message : String(error)}`
        );
        setIsLoading(false);
      }
    };

    loadImage();
  }, [uri]);

  const handleCancel = () => {
    navigation.goBack();
  };

  const handleNext = async () => {
    if (!imageData) {
      setError('No image data available');
      return;
    }

    try {
      setIsLoading(true);

      // Apply basic adjustments to the image
      const manipResult = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 1080 } }],
        { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG }
      );

      // Create a DraftImage with the current state
      const draftImage: DraftImage = {
        uri: manipResult.uri,
        order: 0,
        aspectRatio: '4:5', // Default aspect ratio
        scale: 1,
        translateY: 0,
        filter: selectedFilter,
        adjustments: {
          brightness: 0,
          contrast: 0,
          saturation: 0,
          temperature: 0,
          fade: 0,
          highlights: 0,
          shadows: 0,
          vignette: 0,
        },
      };

      router.push('/(app)/(stacks)/(main)/post-review', {
        images: [draftImage],
        caption: '',
        location: '',
        taggedUsers: '',
      });
      // // Navigate to post review
      // navigation.navigate('PostReview', {
      //   images: [draftImage],
      //   caption: '',
      //   location: '',
      //   taggedUsers: '',
      // });

      // Call onComplete callback if provided
      if (route.params.onComplete) {
        route.params.onComplete(manipResult.uri);
      }
    } catch (error) {
      console.error('[PinturaFallback] Error processing image:', error);
      setError(
        `Error processing image: ${error instanceof Error ? error.message : String(error)}`
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Display a filter preview
  const FilterOption = ({
    filter,
  }: {
    filter: { id: string; name: string };
  }) => (
    <TouchableOpacity
      style={[
        styles.filterOption,
        selectedFilter === filter.id && styles.selectedFilter,
      ]}
      onPress={() => setSelectedFilter(filter.id)}
    >
      <Text
        style={[
          styles.filterName,
          { color: isDark ? '#fff' : '#000' },
          selectedFilter === filter.id && styles.selectedFilterText,
        ]}
      >
        {filter.name}
      </Text>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          { backgroundColor: isDark ? '#111' : '#fff' },
        ]}
      >
        <ActivityIndicator size="large" color="#ae52e4" />
        <Text style={{ color: isDark ? '#fff' : '#000', marginTop: 16 }}>
          Loading image...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          { backgroundColor: isDark ? '#111' : '#fff' },
        ]}
      >
        <Text style={{ color: 'red', textAlign: 'center' }}>{error}</Text>
        <Text
          style={{
            color: isDark ? '#fff' : '#000',
            marginTop: 16,
            textDecorationLine: 'underline',
          }}
          onPress={() => navigation.goBack()}
        >
          Go Back
        </Text>
      </View>
    );
  }

  if (!imageData) return null;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: isDark ? '#111' : '#fff' }]}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={handleCancel} style={styles.headerButton}>
          <Text
            style={[
              styles.headerButtonText,
              { color: isDark ? '#fff' : '#000' },
            ]}
          >
            Cancel
          </Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: isDark ? '#fff' : '#000' }]}>
          Simple Editor
        </Text>
        <TouchableOpacity onPress={handleNext} style={styles.headerButton}>
          <Text style={[styles.headerButtonText, { color: '#ae52e4' }]}>
            Next
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.imageContainer}>
        <Image
          source={{ uri: imageData }}
          style={styles.image}
          resizeMode="contain"
        />
      </View>

      <View style={styles.filtersContainer}>
        <Text
          style={[styles.sectionTitle, { color: isDark ? '#fff' : '#000' }]}
        >
          Filters
        </Text>
        <View style={styles.filterList}>
          {filters.map((filter) => (
            <FilterOption key={filter.id} filter={filter} />
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: isDark ? '#aaa' : '#666' }]}>
          Advanced editor is temporarily unavailable. Using simplified editing
          mode.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.1)',
  },
  headerButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  headerButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  filtersContainer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.1)',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  filterList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  filterOption: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(150, 150, 150, 0.1)',
  },
  selectedFilter: {
    backgroundColor: '#ae52e4',
  },
  filterName: {
    fontSize: 14,
    fontWeight: '500',
  },
  selectedFilterText: {
    color: '#fff',
  },
  footer: {
    padding: 16,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    textAlign: 'center',
  },
});

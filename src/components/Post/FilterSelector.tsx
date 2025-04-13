import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImageManipulator from 'expo-image-manipulator';

type Filter = {
  name: string;
  value: string;
  manipulations: ImageManipulator.Action[];
};

type FilterSelectorProps = {
  imageUri: string;
  initialFilter?: string;
  onFilterApplied: (filterType: string) => void;
  onClose?: () => void;
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const FILTER_WIDTH = SCREEN_WIDTH * 0.25;

const FILTERS: Filter[] = [
  { 
    name: 'Original', 
    value: 'none',
    manipulations: [] 
  },
  { 
    name: 'B&W', 
    value: 'grayscale',
    manipulations: [{ 
      resize: { width: 800 }
    }] 
  },
  { 
    name: 'Fade', 
    value: 'fade',
    manipulations: [{ 
      resize: { width: 800 }
    }] 
  },
  { 
    name: 'Vivid', 
    value: 'vivid',
    manipulations: [{ 
      resize: { width: 800 }
    }] 
  },
  { 
    name: 'Warm', 
    value: 'warm',
    manipulations: [{ 
      resize: { width: 800 }
    }] 
  },
  { 
    name: 'Cool', 
    value: 'cool',
    manipulations: [{ 
      resize: { width: 800 }
    }] 
  },
  { 
    name: 'Matte', 
    value: 'matte',
    manipulations: [{ 
      resize: { width: 800 }
    }] 
  }
];

const FilterSelector: React.FC<FilterSelectorProps> = ({ 
  imageUri, 
  initialFilter,
  onFilterApplied, 
  onClose 
}) => {
  const [selectedFilter, setSelectedFilter] = useState<Filter>(FILTERS[0]);
  const [filterPreviews, setFilterPreviews] = useState<{[key: string]: string}>({});

  // Generate filter previews
  React.useEffect(() => {
    const generatePreviews = async () => {
      const previews: {[key: string]: string} = {};
      
      for (const filter of FILTERS) {
        try {
          if (filter.value === 'none') {
            previews[filter.value] = imageUri;
            continue;
          }

          // Create a small preview image
          const result = await ImageManipulator.manipulateAsync(
            imageUri,
            [{ resize: { width: FILTER_WIDTH } }],
            { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
          );
          
          previews[filter.value] = result.uri;
        } catch (error) {
          console.error(`Failed to generate preview for ${filter.name}:`, error);
          previews[filter.value] = imageUri;
        }
      }
      
      setFilterPreviews(previews);
    };

    generatePreviews();
  }, [imageUri]);

  const handleFilterSelect = (filter: Filter) => {
    setSelectedFilter(filter);
    onFilterApplied(filter.value);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={onClose}
        >
          <Ionicons name="close" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Filters</Text>
      </View>

      {/* Filters */}
      <ScrollView 
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersContainer}
        snapToInterval={FILTER_WIDTH}
        decelerationRate="fast"
        pagingEnabled
      >
        {FILTERS.map(filter => (
          <TouchableOpacity
            key={filter.value}
            style={[
              styles.filterButton,
              selectedFilter.value === filter.value && styles.selectedFilter
            ]}
            onPress={() => handleFilterSelect(filter)}
          >
            <View style={styles.filterPreview}>
              <Image
                source={{ uri: filterPreviews[filter.value] || imageUri }}
                style={styles.filterPreviewImage}
                resizeMode="cover"
              />
            </View>
            <Text style={[
              styles.filterName,
              selectedFilter.value === filter.value && styles.selectedFilterName
            ]}>
              {filter.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 16,
  },
  closeButton: {
    position: 'absolute',
    left: 16,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  filtersContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  filterButton: {
    alignItems: 'center',
    width: FILTER_WIDTH,
    marginRight: 12,
  },
  filterPreview: {
    width: FILTER_WIDTH - 16,
    height: FILTER_WIDTH - 16,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#111',
    marginBottom: 8,
  },
  filterPreviewImage: {
    width: '100%',
    height: '100%',
  },
  filterName: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
  },
  selectedFilter: {
    transform: [{ scale: 1.05 }],
  },
  selectedFilterName: {
    color: '#007AFF',
    fontWeight: '600',
  },
});

export default FilterSelector;

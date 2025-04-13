import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import SkeletonLoader from '../Common/SkeletonLoader';
import { useTheme } from '../../context/ThemeContext';

const { width } = Dimensions.get('window');
const COLUMN_COUNT = 3;
const GRID_SPACING = 8;
const ITEM_SIZE = (width - (COLUMN_COUNT + 1) * GRID_SPACING) / COLUMN_COUNT;

/**
 * Skeleton loader component for the explore screen grid
 */
const ExploreSkeletonLoader: React.FC = () => {
  const { isDarkMode } = useTheme();

  // Generate a grid of skeleton items with uniform layout
  const renderGrid = () => {
    const items = [];
    const rowCount = 4; // Show 4 rows of skeleton items

    // Create structured rows for more consistent layout
    for (let row = 0; row < rowCount; row++) {
      const rowItems = [];
      
      for (let col = 0; col < COLUMN_COUNT; col++) {
        const itemIndex = row * COLUMN_COUNT + col;
        rowItems.push(
          <View key={itemIndex} style={styles.gridItem}>
            <SkeletonLoader 
              width={ITEM_SIZE} 
              height={ITEM_SIZE} 
              borderRadius={8} 
            />
          </View>
        );
      }
      
      // Add each row as a separate flex row for more uniform layout
      items.push(
        <View key={`row-${row}`} style={styles.gridRow}>
          {rowItems}
        </View>
      );
    }

    return items;
  };

  return (
    <View style={[styles.container, { backgroundColor: isDarkMode ? '#000000' : '#FFFFFF' }]}>
      {/* Header skeleton */}
      <View style={[
        styles.header, 
        { borderBottomColor: isDarkMode ? '#222222' : '#E0E0E0' }
      ]}>
        <View style={styles.headerLeft}>
          <SkeletonLoader width={24} height={24} borderRadius={12} />
          <SkeletonLoader style={styles.headerTitle} width={120} height={24} />
        </View>
        <View style={styles.headerIcons}>
          <SkeletonLoader style={styles.icon} width={24} height={24} borderRadius={4} />
          <SkeletonLoader style={styles.icon} width={24} height={24} borderRadius={4} />
          <SkeletonLoader style={styles.icon} width={24} height={24} borderRadius={4} />
        </View>
      </View>

      {/* Grid skeleton - using structured layout */}
      <View style={styles.gridContainer}>
        {renderGrid()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // Background color is set dynamically
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    // Border color is set dynamically
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    marginLeft: 16,
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginLeft: 16,
  },
  gridContainer: {
    padding: GRID_SPACING,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: GRID_SPACING,
  },
  gridItem: {
    // Using exact dimensions calculated for consistent spacing
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    borderRadius: 8,
    overflow: 'hidden',
  },
});

export default ExploreSkeletonLoader;

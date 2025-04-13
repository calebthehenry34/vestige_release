import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import SkeletonLoader from '../Common/SkeletonLoader';

const { width } = Dimensions.get('window');
const GRID_SPACING = 8;
const NUM_COLUMNS = 2;
const ITEM_WIDTH = (width - GRID_SPACING * (NUM_COLUMNS + 1)) / NUM_COLUMNS;

/**
 * Skeleton loader component for a grid post item
 */
const GridPostSkeletonItem: React.FC = () => {
  return (
    <View style={styles.gridItem}>
      <SkeletonLoader 
        width={ITEM_WIDTH} 
        height={ITEM_WIDTH} 
        borderRadius={8}
      />
    </View>
  );
};

/**
 * Skeleton loader component for a grid of posts
 */
const GridSkeletonLoader: React.FC<{ count?: number }> = ({ count = 6 }) => {
  return (
    <View style={styles.container}>
      {[...Array(count)].map((_, index) => (
        <GridPostSkeletonItem key={index} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: GRID_SPACING,
    justifyContent: 'space-between',
  },
  gridItem: {
    marginBottom: GRID_SPACING,
    borderRadius: 8,
    overflow: 'hidden',
  }
});

export default GridSkeletonLoader;

import React from 'react';
import { View, StyleSheet } from 'react-native';
import SkeletonLoader from '../Common/SkeletonLoader';

/**
 * Skeleton loader component for a single draft item
 */
const DraftSkeletonItem: React.FC = () => {
  return (
    <View style={styles.draftItem}>
      {/* Thumbnail */}
      <SkeletonLoader width={80} height={80} borderRadius={8} />
      
      <View style={styles.draftInfo}>
        {/* Draft title/caption */}
        <SkeletonLoader style={styles.draftTitle} width={220} height={16} />
        <SkeletonLoader style={styles.draftTitle} width={150} height={16} />
        
        {/* Draft meta info */}
        <SkeletonLoader style={styles.draftMeta} width={120} height={14} />
        
        {/* Draft location */}
        <SkeletonLoader style={styles.draftLocation} width={160} height={14} />
      </View>
    </View>
  );
};

/**
 * Skeleton loader component for a list of draft items
 */
const DraftSkeletonLoader: React.FC<{ count?: number }> = ({ count = 5 }) => {
  return (
    <View style={styles.container}>
      {[...Array(count)].map((_, index) => (
        <View key={index} style={styles.itemContainer}>
          <DraftSkeletonItem />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  itemContainer: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
    backgroundColor: '#1A1A1A',
  },
  draftItem: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
    minHeight: 112,
  },
  draftInfo: {
    flex: 1,
    marginLeft: 12,
  },
  draftTitle: {
    marginBottom: 4,
  },
  draftMeta: {
    marginTop: 4,
    marginBottom: 6,
  },
  draftLocation: {
    marginTop: 4,
  }
});

export default DraftSkeletonLoader;

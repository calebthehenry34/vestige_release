import React from 'react';
import { View, StyleSheet } from 'react-native';
import FilterSelector from './FilterSelector';
import { AspectRatio } from '../../types/post';

interface EnhancedPostCreatorProps {
  imageUri: string;
  aspectRatio: AspectRatio;
  onFilterApplied: (filterType: string) => void;
  initialFilter?: string;
}

const EnhancedPostCreator: React.FC<EnhancedPostCreatorProps> = ({
  imageUri,
  initialFilter,
  onFilterApplied,
}) => {
  return (
    <View style={styles.container}>
      <FilterSelector
        imageUri={imageUri}
        initialFilter={initialFilter}
        onFilterApplied={onFilterApplied}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default EnhancedPostCreator;

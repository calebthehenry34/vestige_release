import React from 'react';
import { View, StyleSheet } from 'react-native';
import ModularSixesViewer from '../features/sixes/components/SixViewer/ModularSixesViewer';
import { useLocalSearchParams } from 'expo-router';
type Props = {};
const SixesViewerScreen: React.FC<Props> = () => {
  const { userId, initialSixId } = useLocalSearchParams();

  return (
    <View style={styles.container}>
      <ModularSixesViewer userId={userId} initialSixId={initialSixId} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000', // Ensure background is black
  },
});

export default SixesViewerScreen;

import React from 'react';
import { View, StyleSheet } from 'react-native';
import ModularSixesViewer from '../features/sixes/components/SixViewer/ModularSixesViewer';
import { MainStackScreenProps } from '../types/navigation';

type Props = MainStackScreenProps<'SixesViewer'>; // Assuming 'SixesViewer' will be added to MainStackParamList

const SixesViewerScreen: React.FC<Props> = ({ route }) => {
  const { userId, initialSixId } = route.params;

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

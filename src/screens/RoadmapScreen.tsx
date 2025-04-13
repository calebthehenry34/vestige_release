import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from '@rneui/themed';
import { useTheme } from '../context/ThemeContext';
import type { DrawerScreenProps } from '@react-navigation/drawer';
import type { DrawerParamList } from '../navigation/DrawerNavigator';

type Props = DrawerScreenProps<DrawerParamList, 'Roadmap'>;

const RoadmapScreen: React.FC<Props> = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: isDark ? '#121212' : '#FFFFFF',
    },
    text: {
      fontFamily: 'Roobert-Regular',
      fontSize: 16,
      color: isDark ? '#F4F4F5' : '#262626',
    },
  });

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Roadmap Screen</Text>
    </View>
  );
};

export default RoadmapScreen;

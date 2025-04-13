import React, { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import { MainStackNavigationProp } from '../types/navigation';

export default function PostCreatorScreen() {
  const navigation = useNavigation<MainStackNavigationProp<'PostCreator'>>();

  useEffect(() => {
    // Immediately navigate to ImagePickerScreen when PostCreator is opened
    navigation.navigate('ImagePickerScreen', {});
  }, [navigation]);

  return null;
}

import React, { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import { MainStackNavigationProp } from '../types/navigation';
import { router } from 'expo-router';

export default function PostCreatorScreen() {
  const navigation = useNavigation<MainStackNavigationProp<'PostCreator'>>();

  useEffect(() => {
    // Immediately navigate to ImagePickerScreen when PostCreator is opened
    // navigation.navigate('ImagePickerScreen', {});
    router.push({ pathname: '/image-picker' });
  }, [navigation]);

  return null;
}

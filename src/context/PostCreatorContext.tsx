import React, { createContext, useContext, useState } from 'react';
import { BackHandler } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { PostCreatorContextType } from '../types/postCreator';
import { MainStackParamList } from '../types/navigation';
import { router } from 'expo-router';

export type AspectRatio = '1:1' | '4:5' | '16:9' | '9:16' | 'story';

type NavigationProp = NativeStackNavigationProp<MainStackParamList>;

const PostCreatorContext = createContext<PostCreatorContextType | undefined>(
  undefined
);

export const PostCreatorProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isPostCreatorVisible, setIsPostCreatorVisible] = useState(false);
  const [isMenuVisible, setIsMenuVisible] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [selectedAspectRatio, setSelectedAspectRatio] =
    useState<AspectRatio>('1:1');

  const handleMenuOptionSelect = React.useCallback((option: string) => {
    console.log('Menu option selected:', option);

    setSelectedOption(option);
    // setIsMenuVisible(false);

    if (option === 'photos') {
      console.log('Menu option selected: photos');
      router.push({
        pathname: '/create-post',
      });
    } else if (option === 'write') {
      console.log('Menu option selected: write');
      router.back();

      router.push({
        pathname: '/text-post-creator',
      });
    } else if (option === 'moments') {
      console.log('Menu option selected: moments');
      router.push({
        pathname: '/short-form-video',
      });
    } else if (option === 'sixes') {
      console.log('Menu option selected: sixes');
      router.push({
        pathname: '/sixes-creator',
        params: {
          videoUri: '',
          isSix: 'true',
        },
      });
    }
  }, []);

  const handleMenuClose = React.useCallback(() => {
    console.log('Menu close handler called');
    // setIsMenuVisible(false);
    router.back();
  }, []);

  const handlePostCreatorClose = React.useCallback(() => {
    console.log('Post creator close handler called');
    setIsPostCreatorVisible(false);
    setSelectedOption(null);
  }, []);

  // Debug state changes
  React.useEffect(() => {
    console.log('Menu visibility state changed:', isMenuVisible);
  }, [isMenuVisible]);

  React.useEffect(() => {
    console.log('Post creator visibility state changed:', isPostCreatorVisible);
  }, [isPostCreatorVisible]);

  // Handle back button press
  React.useEffect(() => {
    const handleBackPress = () => {
      if (isMenuVisible) {
        handleMenuClose();
        return true;
      }
      if (isPostCreatorVisible) {
        handlePostCreatorClose();
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      handleBackPress
    );

    return () => subscription.remove();
  }, [
    isMenuVisible,
    isPostCreatorVisible,
    handleMenuClose,
    handlePostCreatorClose,
  ]);

  return (
    <PostCreatorContext.Provider
      value={{
        isPostCreatorVisible,
        setIsPostCreatorVisible,
        isMenuVisible,
        setIsMenuVisible,
        selectedOption,
        setSelectedOption,
        selectedAspectRatio,
        setSelectedAspectRatio,
        handleMenuClose,
        handleMenuOptionSelect,
        handlePostCreatorClose,
      }}
    >
      {children}
    </PostCreatorContext.Provider>
  );
};

export const usePostCreator = () => {
  const context = useContext(PostCreatorContext);
  if (context === undefined) {
    throw new Error('usePostCreator must be used within a PostCreatorProvider');
  }
  return context;
};

import React from 'react';
import { usePostCreator } from '../../context/PostCreatorContext';
import PostCreatorMenu from './PostCreatorMenu';
export const PostCreatorContainer: React.FC = () => {
  console.log('PostCreatorContainer rendering');
  const {
    isMenuVisible,
    handleMenuClose,
    handleMenuOptionSelect
  } = usePostCreator();

  return (
    <PostCreatorMenu
      isVisible={isMenuVisible}
      onClose={handleMenuClose}
      onOptionSelect={handleMenuOptionSelect}
    />
  );
};

export default PostCreatorContainer;

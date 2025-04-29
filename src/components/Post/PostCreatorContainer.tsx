import React from 'react';
import { usePostCreator } from '../../context/PostCreatorContext';
import PostCreatorMenu from './PostCreatorMenu';
export const PostCreatorContainer: React.FC = () => {
  const { isMenuVisible, handleMenuClose, handleMenuOptionSelect } =
    usePostCreator();

  return (
    <PostCreatorMenu
      isVisible={true}
      onClose={handleMenuClose}
      onOptionSelect={handleMenuOptionSelect}
    />
  );
};

export default PostCreatorContainer;

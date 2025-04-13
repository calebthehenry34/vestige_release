import React from 'react';
import PostCreator from './PostCreator';
import PhotoPostCreator from './PhotoPostCreator';

interface PostCreatorRendererProps {
  isVisible: boolean;
  selectedOption: string | null;
  onClose: () => void;
}

const PostCreatorRenderer: React.FC<PostCreatorRendererProps> = ({
  isVisible,
  selectedOption,
  onClose
}) => {
  console.log('PostCreatorRenderer:', { isVisible, selectedOption });
  
  if (!isVisible) return null;

  console.log('PostCreatorRenderer: About to switch on selectedOption:', selectedOption);
  
  let ComponentToRender;
  switch (selectedOption) {
    case 'photo':
      console.log('PostCreatorRenderer: Selected photo option');
      ComponentToRender = PhotoPostCreator;
      break;
    case 'write':
    case 'moments':
      console.log('PostCreatorRenderer: Selected write/moments option');
      ComponentToRender = PostCreator;
      break;
    default:
      console.log('PostCreatorRenderer: No matching option found');
      return null;
  }

  console.log('PostCreatorRenderer: Rendering component:', ComponentToRender.name);
  
  return ComponentToRender === PhotoPostCreator ? (
    <PhotoPostCreator
      onBack={onClose}
      onPublish={() => {
        onClose();
        // Refresh feed or update UI as needed
      }}
    />
  ) : (
    <PostCreator
      isVisible={isVisible}
      onClose={onClose}
    />
  );
};

export default PostCreatorRenderer;

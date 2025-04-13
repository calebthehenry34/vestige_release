import { AspectRatio } from '../context/PostCreatorContext';

export interface PostCreatorContextType {
  isPostCreatorVisible: boolean;
  setIsPostCreatorVisible: (visible: boolean) => void;
  isMenuVisible: boolean;
  setIsMenuVisible: (visible: boolean) => void;
  selectedOption: string | null;
  setSelectedOption: (option: string | null) => void;
  selectedAspectRatio: AspectRatio;
  setSelectedAspectRatio: (ratio: AspectRatio) => void;
  handleMenuClose: () => void;
  handleMenuOptionSelect: (option: string) => void;
  handlePostCreatorClose: () => void;
}

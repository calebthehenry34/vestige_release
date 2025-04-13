import { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type PhotoUploaderStackParamList = {
  ImagePickerScreen: {
    editedUri?: string;
  };
  PhotoEditorScreen: {
    uri: string;
  };
};

export type PhotoUploaderNavigationProp = NativeStackNavigationProp<PhotoUploaderStackParamList>;

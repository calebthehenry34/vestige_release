import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { Post, MediaItem } from '../types/post';
import config, { getApiUrl } from '../config/config';

interface CreatePostParams {
  caption: string;
  location?: string;
  hashtags?: string[];
  taggedUsers?: string[];
}

interface ImageAsset {
  uri: string;
  width: number;
  height: number;
  type?: string;
}

export const pickImages = async () => {
  const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
  
  if (!permissionResult.granted) {
    throw new Error('Permission to access camera roll was denied');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: 'images',
    allowsMultipleSelection: true,
    quality: 1,
    aspect: [4, 3],
    allowsEditing: false,
  });

  if (result.canceled) {
    throw new Error('Image picker was cancelled');
  }

  return result.assets;
};

const prepareImageForUpload = async (asset: ImageAsset) => {
  try {
    // Get file info
    const fileInfo = await FileSystem.getInfoAsync(asset.uri);
    if (!fileInfo.exists) {
      throw new Error('File does not exist');
    }

    // Read the file as base64
    const base64 = await FileSystem.readAsStringAsync(asset.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Create form data
    const filename = asset.uri.split('/').pop() || 'image.jpg';
    const mimeType = Platform.OS === 'ios' ? 'image/jpeg' : 'image/jpg';

    return {
      name: filename,
      type: mimeType,
      uri: Platform.OS === 'ios' ? asset.uri.replace('file://', '') : asset.uri,
      width: asset.width,
      height: asset.height,
      base64,
    };
  } catch (error) {
    console.error('Error preparing image:', error);
    throw error;
  }
};

export const createMultiImagePost = async (
  images: ImageAsset[],
  postData: CreatePostParams,
  token: string
): Promise<Post> => {
  try {
    const formData = new FormData();

    // Add post data
    formData.append('caption', postData.caption);
    if (postData.location) {
      formData.append('location', postData.location);
    }
    if (postData.hashtags) {
      formData.append('hashtags', JSON.stringify(postData.hashtags));
    }
    if (postData.taggedUsers) {
      formData.append('taggedUsers', JSON.stringify(postData.taggedUsers));
    }

    // Process and append each image
    for (const image of images) {
      const processedImage = await prepareImageForUpload(image);
      
      formData.append('files', {
        uri: processedImage.uri,
        name: processedImage.name,
        type: processedImage.type,
      } as any);
    }

    // Make API request
    const response = await fetch(getApiUrl('/posts/multi'), {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to create post');
    }

    const post = await response.json();
    return post;
  } catch (error) {
    console.error('Error creating multi-image post:', error);
    throw error;
  }
};

export const validateImages = (images: ImageAsset[]) => {
  if (!images || images.length === 0) {
    throw new Error('No images selected');
  }

  if (images.length > 10) {
    throw new Error('Maximum of 10 images allowed');
  }

  // Validate each image
  images.forEach((image, index) => {
    if (!image.uri) {
      throw new Error(`Invalid image at position ${index + 1}`);
    }

    // Check dimensions if available
    if (image.width && image.height) {
      if (image.width < 200 || image.height < 200) {
        throw new Error(`Image ${index + 1} is too small. Minimum dimensions are 200x200`);
      }
    }
  });
};

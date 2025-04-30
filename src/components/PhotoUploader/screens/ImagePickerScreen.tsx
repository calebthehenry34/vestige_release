import React, { useState, useEffect } from 'react';
import {
  Button,
  View,
  StyleSheet,
  Image,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';
interface ImagePickerScreenProps {}

const ImagePickerScreen = ({}: ImagePickerScreenProps) => {
  const params = useLocalSearchParams();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectionAttempted, setSelectionAttempted] = useState(false); // Track if auto-selection ran

  const selectImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      alert('Sorry, we need camera roll permissions to make this work!');
      return;
    }

    setIsLoading(true);
    try {
      console.log('Launching image picker...');
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false, // Disable native editing to prevent potential C++ exceptions
        quality: 0.8, // Reduce quality slightly to prevent memory issues
        exif: false, // Disable EXIF data to reduce complexity
        base64: false, // Don't load base64 data here to prevent memory issues
      });

      if (!result.canceled) {
        const selectedAsset = result.assets?.[0];
        if (selectedAsset?.uri) {
          // Check file size before proceeding
          const fileInfo = await FileSystem.getInfoAsync(selectedAsset.uri);
          if (fileInfo.exists && fileInfo.size > 50 * 1024 * 1024) {
            // 50MB limit
            throw new Error(
              'Selected image is too large. Please choose a smaller image.'
            );
          }

          console.log('Selected image URI:', selectedAsset.uri);
          setImageUri(selectedAsset.uri);
          console.log('Image URI set successfully');
        } else {
          throw new Error('No image URI received from picker');
        }
      }
    } catch (error) {
      console.error('Image picker error:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to select image';
      alert(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Automatically trigger selection if requested and not already attempted
    if (params?.startSelectionImmediately && !selectionAttempted) {
      setSelectionAttempted(true); // Mark as attempted
      selectImage();
    }
  }, [params?.startSelectionImmediately, selectionAttempted]); // Add dependencies

  useEffect(() => {
    // Handle edited image when returning from editor
    if (params?.editedUri) {
      setImageUri(params.editedUri as string);
    }
  }, [params?.editedUri]);

  const handleEditImage = () => {
    if (imageUri) {
      router.push({
        pathname: '/photo-editor',
        params: {
          uri: imageUri,
        },
      });
      // router.push(`/photo-editor?uri=${imageUri}`);
      // navigation.navigate('PhotoEditor', {
      //   uri: imageUri,
      //   onComplete: (editedUri) => {
      //     setImageUri(editedUri);
      //   },
      // });
    } else {
      alert('Please select an image first');
    }
  };

  return (
    <View style={styles.container}>
      {isLoading ? (
        <ActivityIndicator size="large" color="#0000ff" />
      ) : (
        <>
          <Button title="Select Image" onPress={selectImage} />
          {imageUri && (
            <View style={styles.imageContainer}>
              <Image
                source={{ uri: imageUri }}
                style={styles.image}
                resizeMode="contain"
              />
              <Button title="Edit Image" onPress={handleEditImage} />
            </View>
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  imageContainer: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    marginTop: 20,
  },
  image: {
    width: '90%',
    height: '80%',
    marginBottom: 20,
  },
});

export default ImagePickerScreen;

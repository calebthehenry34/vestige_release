import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Keyboard, 
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { OnboardingStackNavigationProp } from '../../types/navigation';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
// Removed ProfileImageEditor import
import { Image, Dimensions } from 'react-native'; // Added Image and Dimensions
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import config from '../../config/config';
import { getDefaultAvatar } from '../../utils/imageUtils'; // Added default avatar helper

const { width } = Dimensions.get('window'); // Added width for styling

export const ProfilePhotoScreen = () => {
  const navigation = useNavigation<OnboardingStackNavigationProp<'ProfilePhoto'>>();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [bio, setBio] = useState(''); // Keep state for bio if needed elsewhere
  const [isProcessing, setIsProcessing] = useState(false); // Renamed from isUploading for clarity
  // Removed editorRef
  const [keyboardVisible, setKeyboardVisible] = useState(false); // State for keyboard visibility

  // Add keyboard listeners
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      () => setKeyboardVisible(true)
    );
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => setKeyboardVisible(false)
    );

    return () => {
      keyboardDidHideListener.remove();
      keyboardDidShowListener.remove();
    };
  }, []);

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Sorry, we need camera roll permissions to make this work!');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.9,
        exif: false,
      });

      if (!result.canceled && result.assets && result.assets[0] && result.assets[0].uri) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to select image');
    }
  };

  const handleNext = async () => {
    // Use selectedImage directly, assuming no cropping needed here or handled later
    if (!selectedImage || isProcessing) return;

    try {
      setIsProcessing(true); // Start processing indicator

      // Use the selected image URI directly
      const imageToSave = selectedImage;

      // Get registration data
      const registrationJson = await AsyncStorage.getItem('registrationData');
      const regData = registrationJson ? JSON.parse(registrationJson) : null;

      if (!regData || !regData.validationToken) {
        throw new Error('Missing registration data');
      }

      // First, update the onboarding stage
      await axios.post(`${config.API_URL}/users/onboarding/update-stage`, {
        email: regData.email,
        validationToken: regData.validationToken,
        stage: 'photo',
        data: { imageSelected: true }
      });

      // Store the selected image URI and bio for final registration/update
      await AsyncStorage.setItem('profilePhotoUri', imageToSave);
      await AsyncStorage.setItem('profileBio', bio); // Store bio as well

      // Navigate to the next screen
      navigation.navigate('FindFriends');

    } catch (error: any) {
      console.error('Profile photo error:', error);
      Alert.alert('Error', error.message || 'Failed save profile picture selection');
    } finally {
      setIsProcessing(false); // Stop processing indicator
    }
  };

  // Determine image source for display
  const imageSource = selectedImage || getDefaultAvatar();

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Ionicons name="arrow-back" size={24} color="white" />
      </TouchableOpacity>

      <View style={styles.content}>
        <View>
          <Text style={styles.title}>Add a profile photo</Text>
          <Text style={styles.subtitle}>
            Choose a photo that represents you. This is required and can be changed later.
          </Text>
        </View>

        {/* Replace ProfileImageEditor with TouchableOpacity and Image */}
        <TouchableOpacity
          style={styles.imageContainer}
          onPress={pickImage} // Trigger image picker on tap
          disabled={isProcessing}
          activeOpacity={0.7}
        >
          <Image
            source={{ uri: imageSource }}
            style={styles.profileImage}
            resizeMode="cover"
          />
          {/* Optional: Add an icon overlay */}
          {!selectedImage && ( // Show text only if no image is selected
            <Text style={styles.placeholderText}>Tap to add photo</Text>
          )}
           <View style={styles.editIconOverlay}>
             <Ionicons name="camera-outline" size={30} color="rgba(255, 255, 255, 0.8)" />
          </View>
        </TouchableOpacity>

        {/* Conditionally render button only when keyboard is hidden */}
        {!keyboardVisible && (
          <TouchableOpacity
          style={[styles.nextButton, (!selectedImage || isProcessing) && styles.nextButtonDisabled]}
          onPress={handleNext}
          disabled={!selectedImage || isProcessing}
        >
          <LinearGradient
            colors={['#FF4B81', '#FF6B81']}
            style={styles.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            {isProcessing ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.nextButtonText}>Next</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  backButton: {
    padding: 16,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.7,
    marginBottom: 32,
  },
  // Styles for the new Image component setup
  imageContainer: {
    width: width * 0.6, // Adjust size as needed
    height: width * 0.6,
    borderRadius: (width * 0.6) / 2, // Make it circular
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#222', // Placeholder background
    position: 'relative', // For overlay
    alignSelf: 'center', // Center horizontally
    marginVertical: 24,
  },
  profileImage: {
    width: '100%',
    height: '100%',
  },
  placeholderText: {
    position: 'absolute',
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 16,
  },
  editIconOverlay: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 8,
    borderRadius: 20,
  },
  // Keep existing button styles
  nextButton: {
    borderRadius: 30,
    overflow: 'hidden',
  },
  nextButtonDisabled: {
    opacity: 0.5,
  },
  gradient: {
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 30,
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ProfilePhotoScreen;

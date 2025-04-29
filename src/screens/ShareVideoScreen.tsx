import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  Image,
  StyleSheet,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
  ScrollView, // Import necessary components
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MainStackScreenProps } from '../types/navigation';
import { MaterialCommunityIcons } from '@expo/vector-icons'; // Import icons
import { useTheme } from '../context/ThemeContext';
import * as ImagePicker from 'expo-image-picker';
import { postService } from '../services/postService'; // Import postService

type Props = MainStackScreenProps<'ShareVideoScreen'>;

const ShareVideoScreen = ({ navigation }: Props) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const [videoUrl, setVideoUrl] = useState('');
  const [thumbnailUri, setThumbnailUri] = useState<string | null>(null);
  const [caption, setCaption] = useState(''); // State for caption
  const [isFetchingThumbnail, setIsFetchingThumbnail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const styles = getStyles(isDark);

  const fetchThumbnail = async (url: string) => {
    // Basic URL validation
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      Alert.alert('Invalid URL', 'Please enter a valid video URL.');
      return;
    }

    setIsFetchingThumbnail(true);
    setThumbnailUri(null); // Clear previous thumbnail

    try {
      // Call the backend service to fetch the thumbnail
      const result = await postService.getVideoThumbnail(url);
      if (result.thumbnailUrl) {
        setThumbnailUri(result.thumbnailUrl);
        console.log('Successfully fetched thumbnail:', result.thumbnailUrl);
      } else {
        console.log(
          'URL is not YouTube/Vimeo or thumbnail fetch failed, manual thumbnail required.'
        );
        Alert.alert(
          'Manual Thumbnail Needed',
          'Could not automatically fetch thumbnail. Please select one manually.'
        );
      }
    } catch (error: any) {
      console.error('Error fetching thumbnail:', error.message);
      if (error.message?.includes('Could not automatically fetch thumbnail')) {
        Alert.alert(
          'Manual Thumbnail Needed',
          'Could not automatically fetch thumbnail. Please select one manually.'
        );
      } else {
        Alert.alert(
          'Error',
          'Failed to fetch thumbnail. Please check the URL or try again.'
        );
      }
      setThumbnailUri(null); // Ensure thumbnail is cleared on error
    } finally {
      setIsFetchingThumbnail(false);
    }
  };

  const handleUrlChange = (text: string) => {
    setVideoUrl(text);
    if (text.length > 10) {
      fetchThumbnail(text);
    } else {
      setThumbnailUri(null);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Sorry, we need camera roll permissions to select a thumbnail.'
      );
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const firstAsset = result.assets[0];
      if (firstAsset && firstAsset.uri) {
        setThumbnailUri(firstAsset.uri);
      }
    }
  };

  const handleSubmit = async () => {
    if (!videoUrl) {
      Alert.alert('Missing URL', 'Please enter the video URL.');
      return;
    }
    if (!thumbnailUri) {
      Alert.alert(
        'Missing Thumbnail',
        'Please select or fetch a thumbnail for the video.'
      );
      return;
    }

    setIsSubmitting(true);
    // Include caption in postData
    const postData = { videoUrl, thumbnailUrl: thumbnailUri, caption };
    console.log('Submitting shared video post:', postData);

    try {
      const response = await postService.createSharedVideoPost(postData);
      console.log('Shared video post created:', response);

      Alert.alert('Success', 'Video shared successfully!');
      navigation.navigate('Home', { refresh: true });
    } catch (error) {
      console.error('Error sharing video:', error);
      Alert.alert('Error', 'Failed to share video. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: isDark ? '#000' : '#fff' }]}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={isDark ? '#fff' : '#000'}
          />
        </TouchableOpacity>
        <View style={styles.headerCenter}>{/* Title moved to content */}</View>
        <TouchableOpacity
          style={[
            styles.postButton,
            (isSubmitting || !thumbnailUri || !videoUrl) &&
              styles.postButtonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={
            isSubmitting || !thumbnailUri || !videoUrl || isFetchingThumbnail
          }
        >
          <Text
            style={[
              styles.postButtonText,
              (isSubmitting || !thumbnailUri || !videoUrl) &&
                styles.postButtonTextDisabled,
            ]}
          >
            {isSubmitting ? 'Sharing...' : 'Share'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content Area */}
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContentContainer}
          keyboardShouldPersistTaps="handled"
        >
          <TextInput
            style={styles.input}
            placeholder="Enter Video URL (YouTube, Vimeo, etc.)"
            placeholderTextColor={isDark ? '#888' : '#aaa'}
            value={videoUrl}
            onChangeText={handleUrlChange}
            autoCapitalize="none"
            keyboardType="url"
          />

          {/* Thumbnail Section */}
          <View style={styles.thumbnailLabelContainer}>
            <Text style={styles.label}>Thumbnail Preview</Text>
            <TouchableOpacity
              onPress={pickImage}
              disabled={isFetchingThumbnail || isSubmitting}
            >
              <Text style={styles.changeThumbnailButtonText}>
                Change Thumbnail
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.thumbnailContainer}>
            {isFetchingThumbnail ? (
              <Text style={styles.loadingText}>Fetching thumbnail...</Text>
            ) : thumbnailUri ? (
              <Image
                key={thumbnailUri}
                source={{ uri: `${thumbnailUri}?rand=${Math.random()}` }}
                style={styles.thumbnail}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.thumbnailPlaceholder}>
                <Text style={styles.placeholderText}>No Thumbnail</Text>
              </View>
            )}
          </View>

          {/* Caption Input */}
          <TextInput
            style={styles.captionInput}
            placeholder="Write a caption..."
            placeholderTextColor={isDark ? '#888' : '#aaa'}
            value={caption}
            onChangeText={setCaption}
            multiline
          />
        </ScrollView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
};

const getStyles = (isDark: boolean) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#333' : '#E5E5E5',
      backgroundColor: isDark ? '#000' : '#fff',
    },
    backButton: {
      padding: 8,
      marginLeft: -8,
    },
    headerCenter: {
      // Empty for now, title is in content
    },
    headerTitle: {
      // Keep for potential future use
      fontSize: 18,
      fontWeight: '600',
    },
    postButton: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      backgroundColor: '#007AFF', // Use theme color later
      borderRadius: 8,
    },
    postButtonDisabled: {
      backgroundColor: isDark ? '#555' : '#ccc',
    },
    postButtonText: {
      color: '#ffffff',
      fontSize: 16,
      fontWeight: '600',
    },
    postButtonTextDisabled: {
      color: isDark ? '#888' : '#999',
    },
    scrollView: {
      flex: 1,
    },
    scrollContentContainer: {
      padding: 20,
      paddingTop: 20, // Restore some top padding for content
    },
    thumbnailLabelContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 15,
      marginBottom: 5,
    },
    label: {
      // Style for "Thumbnail Preview"
      fontSize: 16,
      fontWeight: '600',
      color: isDark ? '#ccc' : '#333',
    },
    changeThumbnailButtonText: {
      // Style for "Change Thumbnail"
      fontSize: 16, // Match label size
      fontWeight: '600', // Match label weight
      color: '#007AFF', // Link color
      paddingVertical: 5, // Add some touch area
    },
    input: {
      borderWidth: 1,
      borderColor: isDark ? '#555' : '#ccc',
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      marginBottom: 15,
      color: isDark ? '#fff' : '#000',
      backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
    },
    thumbnailContainer: {
      width: '100%',
      aspectRatio: 16 / 9,
      backgroundColor: isDark ? '#222' : '#eee',
      borderRadius: 8,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 15,
      overflow: 'hidden',
    },
    thumbnail: {
      width: '100%',
      height: '100%',
    },
    thumbnailPlaceholder: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    placeholderText: {
      color: isDark ? '#888' : '#aaa',
      fontSize: 16,
    },
    loadingText: {
      color: isDark ? '#aaa' : '#777',
      fontSize: 16,
    },
    captionInput: {
      borderWidth: 1,
      borderColor: isDark ? '#555' : '#ccc',
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      marginTop: 15,
      color: isDark ? '#fff' : '#000',
      backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
      minHeight: 80,
      textAlignVertical: 'top',
    },
    buttonText: {
      // Keep for potential future use if needed
      color: isDark ? '#fff' : '#000',
      fontWeight: 'bold',
      fontSize: 16,
    },
    disabledButton: {
      // Keep for potential future use if needed
      opacity: 0.5,
    },
  });

export default ShareVideoScreen;

import React, { useState, useCallback } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, Platform, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../context/ThemeContext';
import * as ImagePicker from 'expo-image-picker'; // Import ImagePicker

interface MessageInputProps {
  onSendText: (text: string) => void; // Renamed for clarity
  onSendImage: (uri: string) => void; // Add handler for sending images
}

const MessageInput: React.FC<MessageInputProps> = ({ onSendText, onSendImage }) => {
  const { isDarkMode } = useTheme();
  const styles = createStyles(isDarkMode);
  const [inputText, setInputText] = useState('');

  const handleSendTextPress = () => {
    const trimmedText = inputText.trim();
    if (trimmedText.length > 0) {
      onSendText(trimmedText);
      setInputText(''); // Clear input after sending
    }
  };

  const handleAttachPress = useCallback(async () => {
    // Request permissions if not already granted
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Please grant permission to access your photo library to send images.');
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true, // Or false, depending on desired UX
        aspect: [4, 3], // Optional aspect ratio
        quality: 0.8, // Compress image slightly
      });

      // Check if the picker was cancelled, assets exist, the first asset exists, and its URI exists
      const firstAsset = result.assets?.[0];
      if (!result.canceled && firstAsset && firstAsset.uri) {
        const selectedImageUri = firstAsset.uri;
        // TODO: Implement image upload logic here
        console.log('Selected Image URI:', selectedImageUri);
        // For now, directly call onSendImage with the local URI (replace with uploaded URL later)
        onSendImage(selectedImageUri);
      }
    } catch (error) {
      console.error("ImagePicker Error: ", error);
      Alert.alert('Error', 'Could not select image. Please try again.');
    }
  }, [onSendImage]);


  return (
    <View style={styles.container}>
      {/* Attach Button */}
      <TouchableOpacity style={styles.attachButton} onPress={handleAttachPress}>
        <Feather name="plus-circle" size={24} color={isDarkMode ? '#888888' : '#555555'} />
      </TouchableOpacity>

      {/* Text Input */}
      <TextInput
        style={styles.textInput}
        value={inputText}
        onChangeText={setInputText}
        placeholder="Type a message..."
        placeholderTextColor={isDarkMode ? '#888888' : '#AAAAAA'}
        multiline
        // Adjust returnKeyType and other props as needed
        returnKeyType="send"
        onSubmitEditing={handleSendTextPress} // Allow sending via keyboard return key
      />

      {/* Send Button */}
      <TouchableOpacity style={styles.sendButton} onPress={handleSendTextPress}>
        <Feather name="send" size={20} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
};

const createStyles = (isDarkMode: boolean) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: isDarkMode ? '#333333' : '#E0E0E0',
    backgroundColor: isDarkMode ? '#1C1C1E' : '#F8F8F8',
  },
  attachButton: {
    paddingHorizontal: 8, // Add some padding around the icon
    justifyContent: 'center',
    alignItems: 'center',
    height: 40, // Match send button height
  },
  textInput: {
    flex: 1,
    marginHorizontal: 8, // Add margin between buttons and input
    minHeight: 40,
    maxHeight: 120, // Limit input height to prevent excessive expansion
    backgroundColor: isDarkMode ? '#2C2C2E' : '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8, // Adjust padding for platform consistency
    fontSize: 15,
    color: isDarkMode ? '#FFFFFF' : '#000000',
    marginRight: 10,
  },
  sendButton: {
    backgroundColor: '#ae52e3', // Theme color
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Add styles for attachment button if implemented
});

export default MessageInput;

import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  TouchableWithoutFeedback,
  Platform,
  Alert,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';

interface PostCreatorMenuProps {
  onClose: () => void;
  onOptionSelect: (option: string) => void;
  isVisible: boolean;
}

// Remove fixed MENU_HEIGHT calculation for full screen

const PostCreatorMenu = ({
  onClose,
  onOptionSelect,
  isVisible,
}: PostCreatorMenuProps) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  // Remove slideAnim as it's less relevant for full screen
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  const handleOptionPress = async (option: string) => {
    try {
      console.log('PostCreatorMenu: Option pressed:', option);
      await Haptics.selectionAsync();

      if (option === 'photos') {
        const { status } =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
          Alert.alert(
            'Permission Required',
            'Sorry, we need camera roll permissions to make this work!'
          );
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: false,
          quality: 1,
        });

        if (!result.canceled && result.assets[0]) {
          // Navigate to the new ImageEditorOptions screen instead of directly to PhotoEditor
          router.back();
          router.push(`/image-editor-options?uri=${result.assets[0].uri}`);
        }
      } else if (option === 'write') {
        router.back();
        router.push('/text-post-creator');
      } else if (option === 'story') {
        const { status } =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
          Alert.alert(
            'Permission Required',
            'Sorry, we need camera roll permissions to make this work!'
          );
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Videos,
          allowsEditing: true,
          aspect: [9, 16],
          quality: 1,
          videoMaxDuration: 60,
        });

        if (!result.canceled && result.assets[0]) {
          router.back();
          router.push(
            `/short-form-video-creator?videoUri=${result.assets[0].uri}&isStory=true`
          );
          // navigation.navigate('ShortFormVideoCreator', {
          //   videoUri: result.assets[0].uri,
          //   isStory: true,
          // });
        }
      } else if (option === 'sixes') {
        const { status } =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
          Alert.alert(
            'Permission Required',
            'Sorry, we need camera roll permissions to make this work!'
          );
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Videos,
          allowsEditing: true,
          aspect: [9, 16],
          quality: 1,
          videoMaxDuration: 6, // Limit to 6 seconds for Sixes
        });

        if (!result.canceled && result.assets[0]) {
          router.back();
          router.push(
            `/sixes-creator?videoUri=${result.assets[0].uri}&isSix=true&userId=0`
          );
          // navigation.navigate('SixesCreator', {
          //   videoUri: result.assets[0].uri,
          //   isSix: true,
          //   userId: '0', // This will be replaced with the actual user ID from context
          // });
        }
      } else if (option === 'shareVideo') {
        // Navigate to a new screen for handling video link sharing
        router.back();
        router.push('/share-video');
      }

      // onClose();
      console.log('PostCreatorMenu: Option selected callback called');
    } catch (error) {
      console.error('Error in handleOptionPress:', error);
    }
  };

  useEffect(() => {
    if (isVisible) {
      // Reset animation values
      fadeAnim.setValue(0);

      // Open animation (only fade)
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    } else {
      // Close animation (only fade)
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [isVisible, fadeAnim]); // Removed slideAnim dependency

  const menuOptions = [
    {
      id: 'photos',
      icon: 'image' as const,
      label: 'Photos',
      description: 'Share your favorite moments',
      iconComponent: Feather,
    },
    {
      id: 'write',
      icon: 'edit-2' as const,
      label: 'Write',
      description: 'Share your thoughts',
      iconComponent: Feather,
      disabled: false,
    },
    {
      id: 'story',
      icon: 'camera' as const,
      label: 'Story',
      description: 'Share a video story',
      iconComponent: Feather,
      disabled: false,
    },
    {
      id: 'sixes',
      icon: 'clock' as const,
      label: 'Sixes',
      description: 'Create a 6-second video clip',
      iconComponent: Feather,
      disabled: false,
    },
    {
      id: 'shareVideo',
      icon: 'link' as const,
      label: 'Share Video',
      description: 'Share a video from YouTube/Vimeo',
      iconComponent: Feather,
      disabled: false, // Enable this feature
    },
  ];

  return (
    // <Modal
    //   visible={isVisible}
    //   transparent
    //   animationType="none"
    //   onRequestClose={onClose}
    // >
    <TouchableWithoutFeedback onPress={router.back}>
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <TouchableWithoutFeedback>
          <Animated.View
            style={[
              styles.menuContainer, // Use updated style for full screen
              {
                backgroundColor: isDark ? '#0d0d0d' : '#FFFFFF',
                // Remove transform based on slideAnim
              },
            ]}
          >
            {/* Remove handle view */}

            <View style={styles.header}>
              <Text
                style={[
                  styles.headerText,
                  { color: isDark ? '#FFFFFF' : '#000000' },
                ]}
              >
                Create
              </Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={router.back}
              >
                <Feather
                  name="x"
                  size={24}
                  color={isDark ? '#FFFFFF' : '#000000'}
                />
              </TouchableOpacity>
            </View>

            {menuOptions.map((option) => (
              <TouchableOpacity
                key={option.id}
                style={[
                  styles.optionButton,
                  { borderBottomColor: isDark ? '#1E1E1E' : '#E5E5E5' },
                ]}
                onPress={() => !option.disabled && handleOptionPress(option.id)}
                disabled={option.disabled}
              >
                <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor: isDark ? '#1E1E1E' : '#F3F4F6',
                      opacity: option.disabled ? 0.5 : 1,
                    },
                  ]}
                >
                  <option.iconComponent
                    name={option.icon}
                    size={24}
                    color={isDark ? '#FFFFFF' : '#000000'}
                  />
                </View>
                <View style={styles.textContainer}>
                  <Text
                    style={[
                      styles.label,
                      {
                        color: isDark ? '#FFFFFF' : '#000000',
                        opacity: option.disabled ? 0.5 : 1,
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                  <Text
                    style={[
                      styles.description,
                      {
                        color: isDark ? '#9CA3AF' : '#6B7280',
                        opacity: option.disabled ? 0.5 : 1,
                      },
                    ]}
                  >
                    {option.description}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}

            {/* Remove the Cancel button as close button is in header */}
            {/* <TouchableOpacity 
                style={[styles.cancelButton, { borderTopColor: isDark ? '#1E1E1E' : '#E5E5E5' }]} 
                onPress={onClose}
              >
                <Text style={[styles.cancelText, { color: isDark ? '#FFFFFF' : '#000000' }]}>
                  Cancel
                </Text>
              </TouchableOpacity> */}
          </Animated.View>
        </TouchableWithoutFeedback>
      </Animated.View>
    </TouchableWithoutFeedback>
    // </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center', // Center content vertically for full screen
    alignItems: 'center', // Center content horizontally
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
  menuContainer: {
    // Remove border radius for full screen
    // borderTopLeftRadius: 24,
    // borderTopRightRadius: 24,
    paddingBottom: 34, // Keep bottom padding for safe area
    height: '100%', // Make it full height
    width: '100%', // Make it full width
    position: 'relative',
    zIndex: 10000,
    justifyContent: 'center', // Center items vertically
  },
  // Remove handle style
  // handle: { ... },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5', // Keep border for separation
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'absolute', // Position header at the top
    top: 0,
    left: 0,
    right: 0,
    paddingTop: Platform.OS === 'ios' ? 50 : 20, // Add top padding for status bar
  },
  closeButton: {
    padding: 10, // Increase touch area
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20, // Align with header padding
    right: 10,
  },
  headerText: {
    fontSize: 18,
    fontWeight: '600',
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
  },
  // Remove Cancel button as close button is in header
  // cancelButton: { ... },
  // cancelText: { ... },
  cancelText: {
    fontSize: 16,
    fontWeight: '500',
  },
});

export default PostCreatorMenu;

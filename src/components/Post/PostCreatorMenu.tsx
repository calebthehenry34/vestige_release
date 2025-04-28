import React, { useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Modal, 
  Animated, 
  Dimensions,
  TouchableWithoutFeedback,
  Easing,
  Platform,
  Alert,
  StatusBar
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../types/navigation';

interface PostCreatorMenuProps {
  onClose: () => void;
  onOptionSelect: (option: string) => void;
  isVisible: boolean;
}

const SCREEN_HEIGHT = Dimensions.get('window').height;
// Remove fixed MENU_HEIGHT calculation for full screen

const PostCreatorMenu = ({ onClose, onOptionSelect, isVisible }: PostCreatorMenuProps) => {
  const { isDarkMode } = useTheme();
  const isDark = isDarkMode;
  // Remove slideAnim as it's less relevant for full screen
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList, keyof MainStackParamList>>();

  const handleOptionPress = async (option: string) => {
    try {
      console.log('PostCreatorMenu: Option pressed:', option);
      await Haptics.selectionAsync();
      
      if (option === 'photos') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        
        if (status !== 'granted') {
          Alert.alert('Permission Required', 'Sorry, we need camera roll permissions to make this work!');
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: false,
          quality: 1,
        });

        if (!result.canceled && result.assets[0]) {
          // Navigate to the new ImageEditorOptions screen instead of directly to PhotoEditor
          navigation.navigate('ImageEditorOptions', {
            uri: result.assets[0].uri
          });
        }
      } else if (option === 'write') {
        navigation.navigate('TextPostCreator');
      } else if (option === 'story') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        
        if (status !== 'granted') {
          Alert.alert('Permission Required', 'Sorry, we need camera roll permissions to make this work!');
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
          navigation.navigate('ShortFormVideoCreator', { 
            videoUri: result.assets[0].uri,
            isStory: true
          });
        }
      } else if (option === 'sixes') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        
        if (status !== 'granted') {
          Alert.alert('Permission Required', 'Sorry, we need camera roll permissions to make this work!');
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
          navigation.navigate('SixesCreator', { 
            videoUri: result.assets[0].uri,
            isSix: true,
            userId: '0' // This will be replaced with the actual user ID from context
          });
        }
      } else if (option === 'shareVideo') {
        // Navigate to a new screen for handling video link sharing
        navigation.navigate('ShareVideoScreen'); 
      }
      
      onClose();
      console.log('PostCreatorMenu: Option selected callback called');
    } catch (error) {
      console.error('Error in handleOptionPress:', error);
    }
  };

  useEffect(() => {
    if (isVisible) {
      // Reset animation values
      fadeAnim.setValue(0);
      
      // Hide status bar when modal opens
      StatusBar.setHidden(true);
      
      // Open animation (only fade)
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true
      }).start();
    } else {
      // Close animation (only fade)
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true
      }).start();
      
      // Show status bar when modal closes
      StatusBar.setHidden(false);
    }
  }, [isVisible, fadeAnim]); // Removed slideAnim dependency

  const menuOptions = [
    {
      id: 'photos',
      icon: 'image' as const,
      label: 'Photos',
      description: 'Share your favorite moments',
      iconComponent: Feather
    },
    {
      id: 'write',
      icon: 'edit-2' as const,
      label: 'Write',
      description: 'Share your thoughts',
      iconComponent: Feather,
      disabled: false
    },
    {
      id: 'story',
      icon: 'camera' as const,
      label: 'Story',
      description: 'Share a video story',
      iconComponent: Feather,
      disabled: false
    },
    {
      id: 'sixes',
      icon: 'clock' as const,
      label: 'Sixes',
      description: 'Create a 6-second video clip',
      iconComponent: Feather,
      disabled: false
    },
    {
      id: 'shareVideo',
      icon: 'link' as const,
      label: 'Share Video',
      description: 'Share a video from YouTube/Vimeo',
      iconComponent: Feather,
      disabled: false, 
    }
  ];

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
          <TouchableWithoutFeedback>
            <Animated.View 
              style={[
                styles.menuContainer, 
                {
                  backgroundColor: isDark ? '#0d0d0d' : '#FFFFFF',
                }
              ]}
            >
              <View style={styles.header}>
                <Text style={[styles.headerText, { color: isDark ? '#FFFFFF' : '#000000' }]}>
                  Create
                </Text>
                <TouchableOpacity 
                  style={styles.closeButton} 
                  onPress={onClose}
                >
                  <Feather 
                    name="x" 
                    size={20} 
                    color={isDark ? '#FFFFFF' : '#000000'} 
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.optionsContainer}>
                {menuOptions.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.optionButton,
                    { borderBottomColor: isDark ? '#1E1E1E' : '#E5E5E5' }
                  ]}
                  onPress={() => !option.disabled && handleOptionPress(option.id)}
                  disabled={option.disabled}
                >
                  <View style={[
                    styles.iconContainer, 
                    { 
                      backgroundColor: isDark ? '#1E1E1E' : '#F3F4F6',
                      opacity: option.disabled ? 0.5 : 1 
                    }
                  ]}>
                    <option.iconComponent
                      name={option.icon}
                      size={20}
                      color={isDark ? '#FFFFFF' : '#000000'}
                    />
                  </View>
                  <View style={styles.textContainer}>
                    <Text style={[
                      styles.label, 
                      { 
                        color: isDark ? '#FFFFFF' : '#000000',
                        opacity: option.disabled ? 0.5 : 1 
                      }
                    ]}>
                      {option.label}
                    </Text>
                    <Text style={[
                      styles.description, 
                      { 
                        color: isDark ? '#9CA3AF' : '#6B7280',
                        opacity: option.disabled ? 0.5 : 1 
                      }
                    ]}>
                      {option.description}
                    </Text>
                  </View>
                </TouchableOpacity>
                ))}
              </View>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center', 
    alignItems: 'center', 
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
  menuContainer: {
    paddingBottom: 34,
    height: '100%',
    width: '100%',
    position: 'relative',
    zIndex: 10000,
    justifyContent: 'center',
  },

  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5', 
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between', 
    position: 'absolute', 
    top: 0,
    left: 0,
    right: 0,
    paddingTop: Platform.OS === 'ios' ? 50 : 20, 
  },
  closeButton: {
    padding: 10, 
  },
  headerText: {
    fontSize: 19,
    fontFamily: 'Roobert-Medium',
    fontWeight: '600',
  },
  optionsContainer: {
    flex: 1,
    justifyContent: 'space-evenly',
    marginTop: 100,
    marginBottom: 20,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 20, 
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150, 150, 150, 0.2)', 
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 14,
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
  cancelText: {
    fontSize: 16,
    fontWeight: '500',
  },
});

export default PostCreatorMenu;

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  TextInput,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { getDefaultAvatar } from '../../utils/imageUtils';
import { getImageUrl } from '../../config/config';
import config from '../../config/config';
import * as ImagePicker from 'expo-image-picker';
import userService from '../../services/userService';
import Feather from '@expo/vector-icons/Feather';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SettingsStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<SettingsStackParamList, 'Profile'>;

const EditProfile = ({ navigation }: Props) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const { user, refreshToken } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [username, setUsername] = useState(user?.username || '');
  const [usernameError, setUsernameError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user?.username) {
      setUsername(user.username);
    }
  }, [user?.username]);

  const validateUsername = (value: string) => {
    // Username should be 3-20 characters, alphanumeric, can include underscores and periods
    const regex = /^[a-zA-Z0-9._]{3,20}$/;

    if (!value.trim()) {
      setUsernameError('Username is required');
      return false;
    }

    if (!regex.test(value)) {
      setUsernameError(
        'Username must be 3-20 characters and can only contain letters, numbers, periods, and underscores'
      );
      return false;
    }

    setUsernameError('');
    return true;
  };

  const handleUsernameChange = (value: string) => {
    setUsername(value);
    if (value !== user?.username) {
      validateUsername(value);
    } else {
      setUsernameError('');
    }
  };

  const handleSaveProfile = async () => {
    if (!validateUsername(username)) {
      return;
    }

    if (username === user?.username) {
      navigation.goBack();
      return;
    }

    try {
      setIsSaving(true);

      // Update username using name field which accepts the username
      await userService.updateUserProfile({
        name: username,
      });

      // Refresh auth token to get updated user info
      const refreshed = await refreshToken();
      if (refreshed) {
        Alert.alert('Success', 'Profile updated successfully');
        navigation.goBack();
      } else {
        throw new Error('Failed to refresh user data');
      }
    } catch (error: any) {
      console.error('Profile update error:', error);

      let errorMessage = 'Failed to update profile';
      if (error?.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }

      if (
        errorMessage.includes('username') ||
        errorMessage.includes('Username')
      ) {
        setUsernameError(errorMessage);
      } else {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handlePickImage = async () => {
    try {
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
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
        allowsMultipleSelection: false,
        exif: false,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        const asset = result.assets[0];
        const fileType = asset.uri.split('.').pop()?.toLowerCase();

        if (!fileType || !['jpg', 'jpeg', 'png'].includes(fileType)) {
          Alert.alert('Error', 'Please select a JPG or PNG image.');
          return;
        }

        if (asset.fileSize && asset.fileSize > config.MAX_FILE_SIZE) {
          const maxMB = Math.round(config.MAX_FILE_SIZE / (1024 * 1024));
          Alert.alert('Error', `Image size must be less than ${maxMB}MB.`);
          return;
        }

        setUploading(true);

        try {
          const imageUri = result.assets[0].uri;

          // Upload the profile picture
          const response = await userService.uploadProfilePicture(imageUri);

          // Get the profile picture URL from the response
          // The actual property name may vary, so we try several possibilities
          const profilePicUrl =
            response.profilePicture ||
            response.picture ||
            (response as any).url;

          if (profilePicUrl) {
            // Update the user profile with the new picture
            await userService.updateUserProfile({
              picture: profilePicUrl,
            });

            // Refresh the auth token to update the user data
            const refreshed = await refreshToken();
            if (refreshed) {
              Alert.alert('Success', 'Profile picture updated successfully');
            } else {
              throw new Error('Failed to refresh user data');
            }
          } else {
            throw new Error('No image URL received from upload');
          }
        } catch (error: any) {
          let errorMessage = 'Failed to upload profile picture';
          if (error?.response?.data?.error) {
            errorMessage += `: ${error.response.data.error}`;
          } else if (error?.response?.data?.message) {
            errorMessage += `: ${error.response.data.message}`;
          } else if (error?.message) {
            errorMessage += `: ${error.message}`;
          }

          Alert.alert('Error', errorMessage);
        } finally {
          setUploading(false);
        }
      }
    } catch (err) {
      console.error('Failed to pick image:', err);
      setUploading(false);
      Alert.alert('Error', 'Failed to select image. Please try again.');
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
      ]}
    >
      <View
        style={[
          styles.header,
          { borderBottomColor: isDark ? '#1E1E1E' : '#E5E5E5' },
        ]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Feather
            name="arrow-left"
            size={24}
            color={isDark ? '#F4F4F5' : '#000000'}
          />
        </TouchableOpacity>
        <Text style={[styles.title, { color: isDark ? '#F4F4F5' : '#000000' }]}>
          Edit Profile
        </Text>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSaveProfile}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator
              size="small"
              color={isDark ? '#F4F4F5' : '#000000'}
            />
          ) : (
            <Text
              style={[
                styles.saveText,
                { color: isDark ? '#F4F4F5' : '#000000' },
              ]}
            >
              Save
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <TouchableOpacity
          style={styles.profilePhotoContainer}
          onPress={handlePickImage}
          disabled={uploading}
        >
          <Image
            source={{ uri: getImageUrl(user?.picture) || getDefaultAvatar() }}
            style={styles.profilePhoto}
          />
          {uploading ? (
            <View style={styles.uploadingOverlay}>
              <ActivityIndicator size="small" color="#F4F4F5" />
            </View>
          ) : (
            <View style={styles.editIconContainer}>
              <Feather name="camera" size={16} color="#F4F4F5" />
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.formContainer}>
          <Text
            style={[
              styles.inputLabel,
              { color: isDark ? '#A1A1AA' : '#71717A' },
            ]}
          >
            Username
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                color: isDark ? '#F4F4F5' : '#000000',
                backgroundColor: isDark ? '#1E1E1E' : '#F5F5F5',
                borderColor: usernameError
                  ? '#EF4444'
                  : isDark
                    ? '#333333'
                    : '#E5E5E5',
              },
            ]}
            value={username}
            onChangeText={handleUsernameChange}
            placeholder="Username"
            placeholderTextColor={isDark ? '#666666' : '#A1A1AA'}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {usernameError ? (
            <Text style={styles.errorText}>{usernameError}</Text>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    // borderBottomColor is set via inline style
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
    marginRight: 12,
  },
  title: {
    fontSize: 18,
    fontFamily: 'Roobert-Medium',
  },
  saveButton: {
    width: 50,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginLeft: 'auto',
  },
  saveText: {
    fontSize: 16,
    fontFamily: 'Roobert-Medium',
  },
  content: {
    alignItems: 'center',
    paddingTop: 24,
  },
  profilePhotoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 24,
  },
  profilePhoto: {
    width: '100%',
    height: '100%',
  },
  uploadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editIconContainer: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  formContainer: {
    width: '100%',
    paddingHorizontal: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
    marginBottom: 8,
  },
  input: {
    width: '100%',
    height: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 4,
    fontFamily: 'Roobert-Regular',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginBottom: 16,
    fontFamily: 'Roobert-Regular',
  },
});

export default EditProfile;

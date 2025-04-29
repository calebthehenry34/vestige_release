import React from 'react';
import { View, StyleSheet, Text, Image, TouchableOpacity } from 'react-native';
import { getMediaUrl } from '../../../../utils/imageUtils';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../../../../context/ThemeContext';
import { useUpload } from '../../../../context/UploadContext';

const STORY_WIDTH = 100;
const STORY_HEIGHT = 160;

interface EmptyStoryTileProps {
  user?: {
    _id: string;
    id?: string;
    username: string;
    profilePicture: string | null;
  };
  onPress?: () => void;
}

const EmptyStoryTile: React.FC<EmptyStoryTileProps> = ({ user, onPress }) => {
  const { themeMode } = useTheme();
  const { uploadState } = useUpload();
  const isDark = themeMode === 'dark';

  // Get profile picture URL
  const profilePictureUrl = user?.profilePicture
    ? getMediaUrl(user.profilePicture)
    : undefined;

  // If onPress is provided, wrap with TouchableOpacity, otherwise just render View
  const Content = () => (
    <View
      style={[
        styles.storyWrapper,
        {
          borderColor: '#FFFFFF', // Always white border for empty story tile
        },
      ]}
    >
      <View style={styles.imageContainer}>
        {profilePictureUrl ? (
          <Image
            source={{ uri: profilePictureUrl }}
            style={styles.storyImage}
          />
        ) : (
          <View
            style={[
              styles.placeholderContainer,
              { backgroundColor: isDark ? '#27272a' : '#f3f4f6' },
            ]}
          >
            {user ? (
              <Text
                style={[
                  styles.placeholderText,
                  { color: isDark ? '#ffffff' : '#000000' },
                ]}
              >
                {user.username.charAt(0).toUpperCase()}
              </Text>
            ) : (
              <Feather
                name="plus"
                size={24}
                color={isDark ? '#ffffff' : '#000000'}
              />
            )}
          </View>
        )}
      </View>

      <Text
        style={[styles.username, { color: isDark ? '#ffffff' : '#000000' }]}
      >
        {user ? 'Your Story' : 'Add Story'}
      </Text>
    </View>
  );

  return (
    <View style={styles.storyContainer}>
      {onPress ? (
        <TouchableOpacity activeOpacity={0.7} onPress={onPress}>
          <Content />
        </TouchableOpacity>
      ) : (
        <Content />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  storyContainer: {
    marginRight: 8,
  },
  storyWrapper: {
    width: STORY_WIDTH,
    height: STORY_HEIGHT,
    borderRadius: 12,
    borderWidth: 2,
    overflow: 'hidden',
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'Roobert',
  },
  imageContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  storyImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  username: {
    fontFamily: 'Roobert',
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
});

export default EmptyStoryTile;

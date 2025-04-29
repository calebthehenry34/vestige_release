import React, { useEffect, useMemo, memo } from 'react';
import { View, TouchableOpacity, StyleSheet, Text, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StoryGroup } from '../../../../types/story';
import { getMediaUrl } from '../../../../utils/imageUtils';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../../types/navigation';
import { useTheme } from '../../../../context/ThemeContext';
import { useAuth } from '../../../../context/AuthContext';
import { useUpload } from '../../../../context/UploadContext';

const STORY_WIDTH = 100;
const STORY_HEIGHT = 160;

interface StoryTileProps {
  story: StoryGroup;
}

const StoryTile = memo(({ story }: StoryTileProps) => {
  const navigation =
    useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { themeMode } = useTheme();
  const { user } = useAuth();
  const { uploadState } = useUpload();
  const isDark = themeMode === 'dark';

  // Memoize the user ID to prevent unnecessary re-renders
  const storyUserId = useMemo(
    () => story.user.id || story.user._id,
    [story.user.id, story.user._id]
  );

  // Memoize the current user check
  const isCurrentUser = useMemo(
    () => user?.id === storyUserId,
    [user?.id, storyUserId]
  );

  // Memoize profile picture URL to prevent recalculation
  const profilePictureUrl = useMemo(
    () =>
      story.user.profilePicture
        ? getMediaUrl(story.user.profilePicture)
        : undefined,
    [story.user.profilePicture]
  );

  // Log state changes but don't show upload progress in the story tile UI
  useEffect(() => {
    console.log('[StoryTile] State update:', {
      isCurrentUser,
      uploadingInProgress: uploadState.isUploading,
      userId: user?.id,
      storyUserId,
      uploadState,
    });
  }, [isCurrentUser, user?.id, storyUserId, uploadState]);

  const handlePress = () => {
    if (!storyUserId) {
      console.error('Invalid story user data:', story);
      return;
    }

    // CRITICAL FIX: We should NEVER skip navigation for current user's story
    // This was causing stories to not open after upload
    if (uploadState.isUploading && !isCurrentUser) {
      console.log(
        '[StoryTile] Story upload in progress, not navigating for other users'
      );
      return;
    }

    try {
      // Force type safety by ensuring storyUserId is a string
      const safeUserId = String(storyUserId);

      // IMPORTANT: For current user stories, use a direct navigation approach
      if (isCurrentUser) {
        // Immediately navigate without delay
        navigation.navigate('StoryViewer', { userId: safeUserId });
      } else {
        // Use setTimeout for other users to ensure any pending state updates complete before navigation
        setTimeout(() => {
          navigation.navigate('StoryViewer', { userId: safeUserId });
        }, 50);
      }
    } catch (error) {
      console.error('[StoryTile] Navigation error:', error);
    }
  };

  return (
    <TouchableOpacity onPress={handlePress} style={styles.storyContainer}>
      <View
        style={[
          styles.storyWrapper,
          {
            borderColor: story.hasUnviewed ? '#ae25e3' : '#4b5563',
          },
        ]}
      >
        <View style={styles.imageContainer}>
          <Image
            source={
              profilePictureUrl
                ? { uri: profilePictureUrl }
                : require('../../../../../assets/default-avatar.png')
            }
            style={styles.storyImage}
            onError={() => {
              console.warn('Failed to load story image:', {
                userId: storyUserId,
                username: story.user.username,
              });
            }}
          />
          {!profilePictureUrl && (
            <View
              style={[
                styles.placeholderContainer,
                { backgroundColor: isDark ? '#27272a' : '#f3f4f6' },
              ]}
            >
              <Text
                style={[
                  styles.placeholderText,
                  { color: isDark ? '#ffffff' : '#000000' },
                ]}
              >
                {story.user.username.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          {/* Removed uploading overlay */}
        </View>
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.7)']}
          style={styles.gradient}
        />
        <Text style={styles.username} numberOfLines={1}>
          {isCurrentUser ? 'Your Story' : story.user.username}
        </Text>
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  imageContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  placeholderContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'Roobert',
  },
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
  storyImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 48,
  },
  username: {
    fontFamily: 'Roobert-Medium',
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default StoryTile;

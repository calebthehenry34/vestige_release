import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useUpload } from '../../context/UploadContext';
import { LinearGradient } from 'expo-linear-gradient';

const STORY_WIDTH = 100;
const STORY_HEIGHT = 160;
const STORY_SPACING = 18;

interface Story {
  id: string;
  username: string;
  profileImage: string;
  viewed: boolean;
}

interface StoriesProps {
  stories: Story[];
  onStoryPress: (storyId: string) => void;
  currentUserId?: string;
}

const Stories = ({ stories, onStoryPress, currentUserId }: StoriesProps) => {
  const { themeMode } = useTheme();
  const { uploadState } = useUpload();
  const isDark = themeMode === 'dark';

  // Sort stories to put current user's story first
  const sortedStories = React.useMemo(() => {
    return stories.sort((a, b) => {
      if (a.id === currentUserId) return -1;
      if (b.id === currentUserId) return 1;
      return 0;
    });
  }, [stories, currentUserId]);

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {sortedStories.map((story) => {
          const isUploading =
            story.id === currentUserId && uploadState.isUploading;

          return (
            <TouchableOpacity
              key={story.id}
              style={styles.storyContainer}
              onPress={() => onStoryPress(story.id)}
              disabled={isUploading}
            >
              <View
                style={[
                  styles.storyWrapper,
                  {
                    borderColor: isUploading ? '#ae25e3' : '#ae25e3',
                    opacity: isUploading ? 0.7 : 1,
                  },
                ]}
              >
                <View style={styles.imageContainer}>
                  <Image
                    source={{ uri: story.profileImage }}
                    style={styles.storyImage}
                    defaultSource={require('../../../assets/default-avatar.png')}
                    onError={() => {
                      console.warn('Failed to load story image:', {
                        storyId: story.id,
                        username: story.username,
                      });
                    }}
                  />
                  {!story.profileImage && (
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
                        {story.username.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  {isUploading && (
                    <View style={styles.uploadingOverlay}>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                      <Text style={styles.uploadingText}>Uploading...</Text>
                    </View>
                  )}
                </View>
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.7)']}
                  style={styles.gradient}
                />
                <Text style={styles.username} numberOfLines={1}>
                  {story.id === currentUserId
                    ? isUploading
                      ? 'Uploading...'
                      : 'Your Story'
                    : story.username}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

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
  container: {
    height: STORY_HEIGHT,
    marginVertical: 8,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  storyContainer: {
    marginRight: STORY_SPACING,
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
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadingText: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 8,
    fontFamily: 'Roobert-Medium',
  },
});

export default Stories;

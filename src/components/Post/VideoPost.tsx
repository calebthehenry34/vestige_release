import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av'; // Import Video and ResizeMode
import { MainStackNavigationProp } from '../../types/navigation';
import { Post as PostType, isVideoPost, isMediaPost } from '../../types/post'; // Import type guards (remove isSharedVideoPostContent)
import { useTheme } from '../../context/ThemeContext';
import ProfileAvatar from '../Common/ProfileAvatar';
import { format } from 'date-fns';
import { getMediaUrl } from '../../utils/imageUtils'; // Import getMediaUrl
import { useState, useRef } from 'react'; // Import useState, useRef (Remove duplicate React)
import { PostContent, SharedVideoPost } from '../../types/post'; // Import PostContent, SharedVideoPost for type guard
import { router } from 'expo-router';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Define type guard locally
function isSharedVideoPostContent(
  content: PostContent | undefined
): content is SharedVideoPost {
  return content?.type === 'sharedVideo';
}

interface VideoPostProps {
  post: PostType;
  onRefresh?: (post: PostType) => void;
  isViewable?: boolean; // Make isViewable optional
}

const VideoPost: React.FC<VideoPostProps> = ({
  post,
  onRefresh,
  isViewable = false,
}) => {
  // Default isViewable to false
  const navigation = useNavigation<MainStackNavigationProp<'Home'>>();
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const videoRef = useRef<Video>(null);
  const [status, setStatus] = useState<AVPlaybackStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const getVideoSource = () => {
    const content = post.content; // Assign to variable for easier access
    if (!content) return null;

    if (isVideoPost(content)) {
      return content.videoUrl;
    } else if (isMediaPost(content) && content.mediaType === 'video') {
      const mediaItem = content.mediaItems?.[0];
      if (!mediaItem) return null;
      // Prefer specific video variant, fallback to legacy videoUrl, then generic url
      const videoVariantUrl = mediaItem.variants?.original?.urls?.video;
      const legacyVideoUrl = mediaItem.videoUrl;
      const genericUrl = mediaItem.url; // Less likely to be video, but possible fallback
      return getMediaUrl(videoVariantUrl || legacyVideoUrl || genericUrl || '');
    } else if (isSharedVideoPostContent(content)) {
      return content.videoUrl;
    }
    return null; // Return null if no matching type
  };

  const getThumbnailSource = (): { uri: string } | undefined => {
    // Return undefined instead of null
    const content = post.content; // Assign to variable
    if (!content) return undefined;

    if (isVideoPost(content)) {
      return content.thumbnailUri ? { uri: content.thumbnailUri } : undefined;
    } else if (isMediaPost(content) && content.mediaType === 'video') {
      const thumbUrl = content.mediaItems?.[0]?.variants?.thumbnail?.urls?.jpeg;
      return thumbUrl ? { uri: getMediaUrl(thumbUrl) } : undefined;
    } else if (isSharedVideoPostContent(content)) {
      return content.thumbnailUrl ? { uri: content.thumbnailUrl } : undefined;
    }
    return undefined; // Return undefined if no matching type
  };

  const videoSourceUri = getVideoSource();
  const thumbnailSource = getThumbnailSource();

  const handlePlaybackStatusUpdate = (newStatus: AVPlaybackStatus) => {
    setStatus(newStatus);
    if (newStatus.isLoaded) {
      setIsLoading(false);
      // If it finished playing and should still be playing (viewable), replay
      if (newStatus.didJustFinish && isViewable) {
        videoRef.current?.replayAsync();
      }
    } else {
      // If there's an error, mark loading as false
      if (newStatus.error) {
        console.error('Video playback error:', newStatus.error);
        setIsLoading(false);
      }
    }
  };

  // Remove navigation onPress from the main container
  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
      ]}
    >
      {/* Header remains the same */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            if (post.user?._id && post.user?.username) {
              router.push({
                pathname: '/profile',
                params: { userId: post.user._id },
              });
              // navigation.navigate('Profile', { userId: post.user._id });
            }
          }}
          style={styles.userInfo}
        >
          <ProfileAvatar
            username={post.user?.username ?? 'Unknown User'}
            profilePicture={post.user?.profilePicture || null}
            size={30}
            updatedAt={post.updatedAt}
            avatarStyle={styles.avatar}
          />
          <View style={styles.userMetadata}>
            <Text
              style={[
                styles.username,
                { color: isDark ? '#FFFFFF' : '#000000' },
              ]}
            >
              {post.user?.username ?? 'Unknown User'}
            </Text>
            <Text
              style={[styles.date, { color: isDark ? '#A1A1AA' : '#71717A' }]}
            >
              {format(new Date(post.createdAt), 'MMM d, yyyy')}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Replace Image with Video component */}
      <View style={styles.videoContainer}>
        {videoSourceUri ? (
          <>
            <Video
              ref={videoRef}
              style={styles.video}
              source={{ uri: videoSourceUri }}
              useNativeControls={false} // Disable native controls for feed view
              resizeMode={ResizeMode.COVER}
              isLooping={false} // Don't loop, replay on finish if still viewable
              isMuted={true} // Mute videos in the feed
              shouldPlay={isViewable} // Control playback based on visibility
              posterSource={thumbnailSource} // Show thumbnail while loading
              usePoster={!!thumbnailSource}
              posterStyle={styles.thumbnail}
              onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
              onLoadStart={() => setIsLoading(true)}
              // onLoad is implicitly handled by isLoaded in onPlaybackStatusUpdate
              onError={(error) => {
                console.error('Video load error:', error);
                setIsLoading(false);
              }}
            />
            {isLoading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#FFFFFF" />
              </View>
            )}
            {/* Keep play icon overlay for potential future use (e.g., unmute tap) */}
            {/* Or remove if video plays directly on view */}
            {/* <View style={styles.playButtonOverlay}>
              <MaterialCommunityIcons
                name="play-circle-outline" // Use outline or different icon if needed
                size={64}
                color="#FFFFFF"
              />
            </View> */}
          </>
        ) : (
          // Fallback placeholder if no video source
          <View
            style={[
              styles.placeholderContainer,
              { backgroundColor: isDark ? '#262626' : '#F3F4F6' },
            ]}
          >
            <MaterialCommunityIcons
              name="video-off-outline"
              size={48}
              color={isDark ? '#A1A1AA' : '#71717A'}
            />
            <Text
              style={[
                styles.placeholderText,
                { color: isDark ? '#A1A1AA' : '#71717A' },
              ]}
            >
              Video unavailable
            </Text>
          </View>
        )}
      </View>

      {/* Title remains the same */}
      {post.content && 'title' in post.content && post.content.title && (
        <View style={styles.titleContainer}>
          <Text
            style={[styles.title, { color: isDark ? '#FFFFFF' : '#000000' }]}
          >
            {post.content.title}
          </Text>
        </View>
      )}
    </View> // Correct closing tag to </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: SCREEN_WIDTH - 16,
    borderRadius: 24,
    overflow: 'hidden',
    // Removed border for inline video player
    // borderColor: '#262626',
    // borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ae25e3',
  },
  userMetadata: {
    marginLeft: 8,
    flex: 1,
  },
  username: {
    fontSize: 15,
    fontFamily: 'Roobert-Medium',
    marginBottom: 2,
  },
  date: {
    fontSize: 13,
    fontFamily: 'Roobert-Regular',
  },
  videoContainer: {
    // Renamed from thumbnailContainer
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000000', // Background for letterboxing if needed
    position: 'relative', // Needed for overlays
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  thumbnail: {
    // Style for the poster image
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  placeholderContainer: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    marginTop: 8,
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)', // Semi-transparent overlay
  },
  // playButtonOverlay: { // Keep if needed for unmute/tap interaction
  //   ...StyleSheet.absoluteFillObject,
  //   justifyContent: 'center',
  //   alignItems: 'center',
  //   // backgroundColor: 'rgba(0, 0, 0, 0.3)', // Optional background
  // },
  titleContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16, // Add some bottom padding
  },
  title: {
    // display: 'none', // Remove display: none if title should be shown
    fontSize: 15,
    fontFamily: 'Roobert-Regular', // Use regular weight for title below video
    lineHeight: 20,
  },
});

export default VideoPost;

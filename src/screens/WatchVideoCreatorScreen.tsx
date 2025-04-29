import React from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
  StatusBar,
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import { postService } from '../services/postService';
import { MainStackScreenProps } from '../types/navigation';
import { MediaPost } from '../types/post';
import * as ImagePicker from 'expo-image-picker';
import { Video, ResizeMode } from 'expo-av';
import { SafeAreaView } from 'react-native-safe-area-context';
import { validateVideoUrl } from '../utils/videoUtils';

type Props = MainStackScreenProps<'WatchVideoCreator'>;

function WatchVideoCreatorScreen({ navigation, route }: Props) {
  const { themeMode } = useTheme();
  const { user, isAuthenticated, accessToken } = useAuth();
  const isDark = themeMode === 'dark';
  const [title, setTitle] = React.useState('');
  const [videoUrl, setVideoUrl] = React.useState<string | null>(null);
  const [isLoadingTitle, setIsLoadingTitle] = React.useState(false);
  const [thumbnailUri, setThumbnailUri] = React.useState<string | null>(null);
  const [isPosting, setIsPosting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [videoType, setVideoType] = React.useState<'upload' | 'link'>('link');
  const [videoDimensions, setVideoDimensions] = React.useState<{
    width: number;
    height: number;
  } | null>(null);
  const [isLoadingThumbnail, setIsLoadingThumbnail] = React.useState(false);

  React.useEffect(() => {
    const videoUri = route.params?.videoUri;
    if (typeof videoUri === 'string') {
      setVideoUrl(videoUri);
    } else {
      setVideoUrl(null);
    }
  }, [route.params]);

  const getYouTubeVideoId = React.useCallback(
    (url: string | null): string | null => {
      if (!url) return null;
      try {
        const trimmedUrl = url.trim();
        let normalizedUrl = trimmedUrl;

        normalizedUrl = normalizedUrl.replace('m.youtube.com', 'youtube.com');
        normalizedUrl = normalizedUrl.replace(
          'youtu.be/',
          'youtube.com/watch?v='
        );

        if (!normalizedUrl.startsWith('http')) {
          normalizedUrl = `https://${normalizedUrl}`;
        }

        const match = normalizedUrl.match(
          /(?:youtube\.com\/(?:.*?[?&]v=|embed\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
        );

        if (!match || typeof match[1] !== 'string') {
          return null;
        }
        return match[1];
      } catch (error) {
        console.error('Error parsing YouTube URL:', error);
        return null;
      }
    },
    []
  );

  const getVimeoVideoId = React.useCallback(
    (url: string | null): string | null => {
      if (!url) return null;
      try {
        const trimmedUrl = url.trim();
        const normalizedUrl = trimmedUrl.startsWith('http')
          ? trimmedUrl
          : `https://${trimmedUrl}`;

        const match = normalizedUrl.match(/vimeo\.com\/(\d+)/);

        if (!match || typeof match[1] !== 'string') {
          return null;
        }
        return match[1];
      } catch (error) {
        console.error('Error parsing Vimeo URL:', error);
        return null;
      }
    },
    []
  );

  const getVideoThumbnail = React.useCallback(
    async (url: string | null): Promise<string | null> => {
      if (!url) return null;
      try {
        if (url.includes('youtube')) {
          const videoId = getYouTubeVideoId(url);
          if (!videoId) return null;

          // Try maxresdefault first
          const maxThumbnail = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
          try {
            const response = await fetch(maxThumbnail, { method: 'HEAD' });
            if (response.ok) {
              return maxThumbnail;
            }
          } catch (error) {
            console.log(
              'Failed to get maxresdefault thumbnail, trying hqdefault'
            );
          }

          // Fallback to hqdefault
          return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
        } else if (url.includes('vimeo')) {
          const videoId = getVimeoVideoId(url);
          if (!videoId) return null;

          try {
            const response = await fetch(
              `https://vimeo.com/api/v2/video/${videoId}.json`
            );
            const data = await response.json();
            if (
              Array.isArray(data) &&
              data.length > 0 &&
              data[0].thumbnail_large
            ) {
              return data[0].thumbnail_large;
            }
          } catch (error) {
            console.log(
              'Failed to get Vimeo thumbnail from API, trying fallback service'
            );
          }

          return `https://vumbnail.com/${videoId}.jpg`;
        }
      } catch (error) {
        console.error('Error getting video thumbnail:', error);
      }
      return null;
    },
    [getYouTubeVideoId, getVimeoVideoId]
  );

  const fetchVideoTitle = React.useCallback(
    async (url: string | null) => {
      if (!url) return;
      setIsLoadingTitle(true);
      try {
        if (url.includes('youtube')) {
          const videoId = getYouTubeVideoId(url);
          if (!videoId) return;

          const response = await fetch(
            `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
          );
          const data = await response.json();
          if (data.title) {
            setTitle(data.title);
          }
        } else if (url.includes('vimeo')) {
          const videoId = getVimeoVideoId(url);
          if (!videoId) return;

          const response = await fetch(
            `https://vimeo.com/api/oembed.json?url=https://vimeo.com/${videoId}`
          );
          const data = await response.json();
          if (data.title) {
            setTitle(data.title);
          }
        }
      } catch (error) {
        console.error('Failed to fetch video title:', error);
      } finally {
        setIsLoadingTitle(false);
      }
    },
    [getYouTubeVideoId, getVimeoVideoId]
  );

  React.useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    if (videoType === 'link' && videoUrl?.trim()) {
      timeoutId = setTimeout(async () => {
        try {
          setIsLoadingThumbnail(true);

          // Try to get video ID immediately
          let videoId;
          const trimmedUrl = videoUrl.trim();

          // Set loading to false and clear thumbnail if not a valid video URL
          if (
            !trimmedUrl.includes('youtube') &&
            !trimmedUrl.includes('youtu.be') &&
            !trimmedUrl.includes('vimeo')
          ) {
            setIsLoadingThumbnail(false);
            setThumbnailUri(null);
            return;
          }

          if (
            trimmedUrl.includes('youtube') ||
            trimmedUrl.includes('youtu.be')
          ) {
            videoId = getYouTubeVideoId(trimmedUrl);
            if (!videoId) {
              setIsLoadingThumbnail(false);
            } else {
              // Try maxresdefault first
              const maxThumbnail = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
              try {
                const response = await fetch(maxThumbnail, { method: 'HEAD' });
                if (response.ok) {
                  setThumbnailUri(maxThumbnail);
                  setIsLoadingThumbnail(false);
                } else {
                  // Fallback to hqdefault
                  setThumbnailUri(
                    `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
                  );
                  setIsLoadingThumbnail(false);
                }
              } catch (error) {
                // Fallback to hqdefault on error
                setThumbnailUri(
                  `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
                );
                setIsLoadingThumbnail(false);
              }
            }
          } else if (trimmedUrl.includes('vimeo')) {
            videoId = getVimeoVideoId(trimmedUrl);
            if (!videoId) {
              setIsLoadingThumbnail(false);
            } else {
              try {
                const response = await fetch(
                  `https://vimeo.com/api/v2/video/${videoId}.json`
                );
                const data = await response.json();
                if (Array.isArray(data) && data.length > 0) {
                  setThumbnailUri(data[0].thumbnail_large);
                  setIsLoadingThumbnail(false);
                } else {
                  setThumbnailUri(`https://vumbnail.com/${videoId}.jpg`);
                  setIsLoadingThumbnail(false);
                }
              } catch (error) {
                setThumbnailUri(`https://vumbnail.com/${videoId}.jpg`);
                setIsLoadingThumbnail(false);
              }
            }
          }

          // Fetch title after setting thumbnail
          if (videoId) {
            fetchVideoTitle(videoUrl);
          }
        } catch (error) {
          console.error('Error processing video URL:', error);
          setThumbnailUri(null);
        } finally {
          setIsLoadingThumbnail(false);
        }
      }, 100); // Reduce debounce time to make thumbnail appear faster
    } else {
      // Clear thumbnail and loading state when video URL is cleared
      setThumbnailUri(null);
      setIsLoadingThumbnail(false);
    }

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [
    videoUrl,
    fetchVideoTitle,
    videoType,
    getYouTubeVideoId,
    getVimeoVideoId,
  ]);

  const handleSelectVideo = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 1,
      });

      if (!result.canceled && result.assets[0]) {
        const video = result.assets[0];
        setVideoUrl(video.uri);
        setVideoDimensions({
          width: video.width || 1920,
          height: video.height || 1080,
        });
      }
    } catch (error) {
      console.error('Error selecting video:', error);
      Alert.alert('Error', 'Failed to select video');
    }
  };

  const handlePost = async () => {
    if (!videoUrl || isPosting) return;

    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a title for your video');
      return;
    }

    if (!isAuthenticated || !accessToken) {
      Alert.alert('Error', 'Please log in to create a post');
      return;
    }

    if (videoType === 'link' && !validateVideoUrl(videoUrl)) {
      Alert.alert('Error', 'Please enter a valid YouTube or Vimeo URL');
      return;
    }

    try {
      setError(null);
      setIsPosting(true);

      const post = await (async () => {
        if (videoType === 'link') {
          const youtubeVideoId = getYouTubeVideoId(videoUrl);
          const vimeoVideoId = getVimeoVideoId(videoUrl);
          if (!youtubeVideoId && !vimeoVideoId) {
            throw new Error('Invalid video URL');
          }

          const finalVideoUrl = youtubeVideoId
            ? `https://www.youtube.com/watch?v=${youtubeVideoId}`
            : `https://vimeo.com/${vimeoVideoId}`;

          // Get thumbnail URL
          const thumbnail = await getVideoThumbnail(finalVideoUrl);
          if (!thumbnail) {
            throw new Error('Failed to get video thumbnail');
          }

          const postData = {
            mediaType: 'video' as const,
            content: {
              type: 'video' as const,
              title: title.trim(),
              videoUrl: finalVideoUrl,
              thumbnailUri: thumbnail || '', // Ensure thumbnailUri is never undefined
            },
            hashtags: [],
            mentions: [],
          };

          console.log('Creating video post with data:', postData);
          console.log('Creating video post with data:', postData);
          return await postService.createVideoPost(postData);
        } else {
          const fileName = videoUrl.split('/').pop() || 'video.mp4';
          const fileType = fileName.endsWith('.mov')
            ? 'video/quicktime'
            : 'video/mp4';

          const formData = new FormData();

          formData.append('media', {
            uri: videoUrl,
            type: fileType,
            name: fileName,
          } as any);

          formData.append(
            'content',
            JSON.stringify({
              type: 'video',
              title: title.trim(),
              caption: title.trim(),
              videoUrl: videoUrl,
              width: videoDimensions?.width || 1920,
              height: videoDimensions?.height || 1080,
              aspectRatio: '16:9',
            })
          );
          formData.append('mediaType', 'video');

          formData.append('hashtags', JSON.stringify([]));
          formData.append('mentions', JSON.stringify([]));

          return await postService.createPost(formData);
        }
      })();

      // First navigate to home feed with refresh flag
      navigation.navigate('Home', { refresh: true });

      // Then navigate to the video post screen
      if (post?._id) {
        navigation.navigate('Post', { postId: post._id });
      }
    } catch (error: any) {
      console.error('Failed to create video post:', error);

      if (error.message.includes('Network error')) {
        Alert.alert(
          'Network Error',
          'Unable to connect to the server. Please check your connection and try again.'
        );
      } else if (error.response?.status === 401) {
        Alert.alert(
          'Authentication Error',
          'Your session has expired. Please log in again.'
        );
      } else {
        Alert.alert(
          'Error',
          error.message || 'Failed to create post. Please try again.'
        );
      }

      setError(error.message || 'Failed to create post');
    } finally {
      setIsPosting(false);
    }
  };

  const handleClose = () => {
    if (videoUrl?.trim() || title.trim() || thumbnailUri) {
      Alert.alert(
        'Discard Post',
        'Are you sure you want to discard this post?',
        [
          {
            text: 'Keep Editing',
            style: 'cancel',
          },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Icon
                name="close"
                type="material-community"
                color={isDark ? '#FFFFFF' : '#000000'}
                size={24}
              />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>New Video</Text>
          </View>
          <TouchableOpacity
            style={[
              styles.postButton,
              (!videoUrl?.trim() || !title.trim() || isPosting) &&
                styles.disabledButton,
            ]}
            onPress={handlePost}
            disabled={!videoUrl?.trim() || !title.trim() || isPosting}
          >
            {isPosting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.postButtonText}>Post</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.videoTypeContainer}>
            <TouchableOpacity
              style={[
                styles.videoTypeButton,
                videoType === 'upload' && styles.videoTypeButtonActive,
                { borderColor: isDark ? '#333' : '#E5E5E5', opacity: 0.5 },
              ]}
              disabled={true}
            >
              <View style={styles.videoTypeContent}>
                <Text
                  style={[
                    styles.videoTypeText,
                    videoType === 'upload' && styles.videoTypeTextActive,
                    { color: isDark ? '#fff' : '#000' },
                  ]}
                >
                  Upload your video
                </Text>
                <View style={styles.comingSoonBadgeContainer}>
                  <Text style={styles.comingSoonBadge}>Coming Soon</Text>
                </View>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.videoTypeButton,
                videoType === 'link' && styles.videoTypeButtonActive,
                { borderColor: isDark ? '#333' : '#E5E5E5' },
              ]}
              onPress={() => {
                setVideoType('link');
                setVideoUrl(null);
                setThumbnailUri(null);
              }}
            >
              <Text
                style={[
                  styles.videoTypeText,
                  videoType === 'link' && styles.videoTypeTextActive,
                  { color: isDark ? '#fff' : '#000' },
                ]}
              >
                Use a link
              </Text>
            </TouchableOpacity>
          </View>

          <TextInput
            value={videoUrl || ''}
            onChangeText={(text) => {
              const trimmedText = text.trim();
              setVideoUrl(trimmedText || null);
            }}
            placeholder="Currently supports only a YouTube or Vimeo link"
            placeholderTextColor={isDark ? '#A3A3A3' : '#737373'}
            style={[styles.input, { marginBottom: 24 }]}
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus={true}
          />

          <View style={styles.thumbnailContainer}>
            {thumbnailUri ? (
              <View style={styles.thumbnailWrapper}>
                {isLoadingThumbnail ? (
                  <ActivityIndicator color="#FFFFFF" size="large" />
                ) : (
                  <>
                    <Image
                      source={{ uri: thumbnailUri }}
                      style={styles.thumbnail}
                      resizeMode="cover"
                      // Remove onLoadStart/onLoadEnd since we're already managing loading state
                      onError={(error) => {
                        console.log('Image load error:', error);
                        const youtubeVideoId = getYouTubeVideoId(videoUrl);
                        if (youtubeVideoId) {
                          // Try hqdefault if maxresdefault fails
                          const hqThumbnail = `https://img.youtube.com/vi/${youtubeVideoId}/hqdefault.jpg`;
                          setThumbnailUri(hqThumbnail);
                          return;
                        }

                        const vimeoVideoId = getVimeoVideoId(videoUrl);
                        if (vimeoVideoId) {
                          const vumbnailUrl = `https://vumbnail.com/${vimeoVideoId}.jpg`;
                          setThumbnailUri(vumbnailUrl);
                          return;
                        }

                        setThumbnailUri(null);
                      }}
                    />
                    {title.trim() && (
                      <View style={styles.titleOverlay}>
                        <Text style={styles.titleOverlayText} numberOfLines={2}>
                          {title}
                        </Text>
                      </View>
                    )}
                  </>
                )}
              </View>
            ) : (
              <View style={styles.placeholderContainer}>
                {isLoadingThumbnail ? (
                  <ActivityIndicator color="#FFFFFF" size="large" />
                ) : (
                  <>
                    <Icon
                      name="video-outline"
                      type="material-community"
                      color={isDark ? '#FFFFFF' : '#000000'}
                      size={48}
                    />
                    <Text style={styles.placeholderText}>
                      Enter a YouTube or Vimeo link above
                    </Text>
                  </>
                )}
              </View>
            )}
          </View>

          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={isLoadingTitle ? 'Loading title...' : 'Title'}
            placeholderTextColor={isDark ? '#A3A3A3' : '#737373'}
            style={[styles.titleInput, { marginTop: 24 }]}
            maxLength={80}
            multiline
            numberOfLines={2}
          />
        </ScrollView>

        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.footer}>
          <View style={styles.footerRow}>
            <Text style={styles.username}>{user?.username}</Text>
            <Text style={styles.footerText}>
              {format(new Date(), 'MMM d, yyyy')}
            </Text>
          </View>
          {title.trim() && (
            <Text style={styles.videoTitle} numberOfLines={2}>
              {title}
            </Text>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#000000',
  },
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#262626',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    fontFamily: 'Roobert-Medium',
    color: '#FFFFFF',
  },
  postButton: {
    backgroundColor: '#0F62FE',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.5,
  },
  postButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert',
    fontSize: 16,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  thumbnailContainer: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#262626',
    borderRadius: 8,
    marginBottom: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  selectThumbnailText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  videoTypeContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 8,
  },
  videoTypeButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  videoTypeButtonActive: {
    backgroundColor: '#191919',
    borderColor: '#0F62FE',
  },
  videoTypeContent: {
    position: 'relative',
    alignItems: 'center',
    width: '100%',
  },
  videoTypeText: {
    fontFamily: 'Roobert-Medium',
    fontSize: 14,
  },
  videoTypeTextActive: {
    color: '#FFFFFF',
  },
  comingSoonBadgeContainer: {
    position: 'absolute',
    top: -20,
    right: -24,
    backgroundColor: '#000000',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#0F62FE',
    zIndex: 1,
  },
  comingSoonBadge: {
    fontSize: 10,
    fontFamily: 'Roobert-Regular',
    color: '#0F62FE',
    fontWeight: 'bold',
  },
  selectVideoText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 14,
    textAlign: 'center',
  },
  input: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#262626',
    borderRadius: 8,
    marginBottom: 16,
    backgroundColor: '#262626',
  },
  titleInput: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#262626',
    borderRadius: 8,
    marginBottom: 16,
    width: '100%',
    backgroundColor: '#262626',
  },
  errorContainer: {
    padding: 16,
    backgroundColor: '#FF3B30',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 8,
  },
  errorText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#262626',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  footerText: {
    color: '#A3A3A3',
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
  },
  username: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 14,
  },
  videoTitle: {
    color: '#A3A3A3',
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
  },
  thumbnailWrapper: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  titleOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 8,
    maxWidth: '80%',
    borderTopRightRadius: 8,
  },
  titleOverlayText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 14,
  },
  placeholderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});

export default React.memo(WatchVideoCreatorScreen);

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Text,
  Platform,
  StatusBar,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
// Removed getMediaUrl as it's not used here
import { useTheme } from '../context/ThemeContext';
import { useUpload } from '../context/UploadContext'; // Import useUpload directly
import { Feather } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../types/navigation';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as VideoThumbnails from 'expo-video-thumbnails'; // Import thumbnail generator
import { useAuth } from '../context/AuthContext'; // Import useAuth to get user profile picture
import EnhancedTextEditor from '../features/mediaEditor/components/VideoEditor/EnhancedTextEditor';
import StickerPicker from '../features/mediaEditor/components/VideoEditor/StickerPicker';
import VideoEditor from '../features/mediaEditor/components/VideoEditor/VideoEditor';
import sixesService from '../services/sixesService'; // Import sixesService
import { router } from 'expo-router';

type Props = NativeStackScreenProps<MainStackParamList, 'SixesCreator'>;

type TextOverlay = {
  content: string;
  position: { x: number; y: number };
  style?: {
    fontSize?: number;
    color?: string;
    fontFamily?: string;
  };
  mentions?: string[];
};

type Sticker = {
  type: 'gif' | 'emoji';
  uri?: string;
  code?: string;
  position: { x: number; y: number };
  scale?: number;
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Maximum video duration for Sixes in seconds
const MAX_VIDEO_DURATION = 6; // 6-second cap for Vine-like videos

const SixesCreator = ({ route, navigation }: Props) => {
  // Extract params with safe defaults
  const videoUri = route.params.videoUri || '';
  const isImage = route.params.isImage || false; // Keep for potential future use, but Sixes are video
  const isSix = route.params.isSix || false; // Flag indicating this is for a Six
  // const userId = route.params.userId || ''; // userId not directly needed here, comes from auth context

  // Theme setup
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const { user } = useAuth(); // Get user context for profile pic fallback
  const { uploadState, startUpload, updateProgress, completeUpload } =
    useUpload(); // Use UploadContext hooks

  // State declarations
  const [taggedUsers, setTaggedUsers] = useState<string[]>([]); // Keep if tagging is desired for Sixes
  const [isPosting, setIsPosting] = useState(false); // Local state for the API call itself, distinct from upload progress
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isVideoMounted, setIsVideoMounted] = useState(!isImage); // Assume video initially
  const [showTextEditor, setShowTextEditor] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showTrimmer, setShowTrimmer] = useState(false);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(MAX_VIDEO_DURATION); // Default to 6 seconds max for Sixes
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>([]); // Keep if text overlay is desired
  const [stickers, setStickers] = useState<Sticker[]>([]); // Keep if stickers are desired
  const [videoDuration, setVideoDuration] = useState(0);
  const [thumbnailUri, setThumbnailUri] = useState<string | null>(null); // State for thumbnail
  const [isGeneratingThumbnail, setIsGeneratingThumbnail] = useState(false); // State for thumbnail generation loading

  // Refs
  const playerRef = useRef<ReturnType<typeof useVideoPlayer> | null>(null);
  const subscriptionRef = useRef<{ remove: () => void } | null>(null);
  const cleanupInProgress = useRef(false);

  // Handle button press callbacks
  const handleTextPress = useCallback(() => {
    setShowTextEditor(true);
    setShowEmojiPicker(false);
    setShowTrimmer(false);
  }, []);

  const handleEmojiPress = useCallback(() => {
    setShowEmojiPicker(true);
    setShowTextEditor(false);
    setShowTrimmer(false);
  }, []);

  const handleTrimPress = useCallback(() => {
    if (isImage) return; // Disable trim for images (though Sixes should always be video)
    setShowTrimmer(true);
    setShowTextEditor(false);
    setShowEmojiPicker(false);
  }, [isImage]);

  // Process URI safely
  const processedUri =
    Platform.OS === 'ios' && videoUri
      ? videoUri.replace('file://', '')
      : videoUri;

  // Initialize player only if we have a URI and should be showing video
  const player =
    !isImage && isVideoMounted && processedUri
      ? useVideoPlayer(processedUri)
      : null;

  // Log params effect
  useEffect(() => {
    if (videoUri) {
      console.log('[SixesCreator] Mounted with params:', {
        videoUri: videoUri.split('/').pop(),
        isImage,
        isSix,
        // userId // Not needed directly from params
      });
    }
  }, [videoUri, isImage, isSix]);

  // Handle video cleanup
  const cleanupVideo = useCallback(async () => {
    if (cleanupInProgress.current || isImage) return;
    cleanupInProgress.current = true;

    try {
      if (subscriptionRef.current) {
        try {
          subscriptionRef.current.remove();
        } catch (error) {
          // Ignore cleanup errors
        }
        subscriptionRef.current = null;
      }

      playerRef.current = null;
      setIsVideoMounted(false);
    } catch (error) {
      // Ignore cleanup errors
    } finally {
      cleanupInProgress.current = false;
    }
  }, [isImage]);

  // Handle cleanup on navigation
  const handleNavigationCleanup = useCallback(async () => {
    setIsLoading(true);
    setIsVideoReady(false);

    await new Promise<void>((resolve) => setTimeout(resolve, 0));

    if (!isImage) {
      await cleanupVideo();
    }
  }, [cleanupVideo, isImage]);

  // Initialize video player
  useEffect(() => {
    if (isImage || !player || !isVideoMounted || !processedUri) return;

    let isMounted = true;

    const initializePlayer = async () => {
      try {
        playerRef.current = player;
        player.loop = true;
        player.muted = false;

        const sub = player.addListener('statusChange', (event) => {
          if (!isMounted || !isVideoMounted) return;

          if (event.status === 'readyToPlay') {
            setIsLoading(false);
            setIsVideoReady(true);

            // Get video duration to enforce 6-second limit
            const videoDurationValue = player.duration || 0;
            setVideoDuration(videoDurationValue);

            // If video is longer than 6 seconds, set trimEnd to 6
            if (videoDurationValue > MAX_VIDEO_DURATION) {
              setTrimEnd(MAX_VIDEO_DURATION);
            } else {
              setTrimEnd(videoDurationValue);
            }

            if (isVideoMounted) {
              player.play();
            }
          } else if (event.status === 'error') {
            setIsLoading(false);
            console.error('Error loading video:', event.error);
            Alert.alert('Error', 'Failed to load video. Please try again.');
            cleanupVideo();
            navigation.goBack();
          }
        });

        subscriptionRef.current = sub;
      } catch (error) {
        console.warn('Video setup error:', error);
        if (isMounted) {
          cleanupVideo();
        }
      }
    };

    initializePlayer();

    return () => {
      isMounted = false;
      cleanupVideo().catch((error) => {
        console.warn('Effect cleanup error:', error);
      });
    };
  }, [player, navigation, isVideoMounted, cleanupVideo, isImage, processedUri]);

  // Handle navigation events
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', async (e) => {
      e.preventDefault();
      await handleNavigationCleanup();
      navigation.dispatch(e.data.action);
    });

    return () => {
      unsubscribe();
      handleNavigationCleanup().catch((error) => {
        console.warn('Cleanup error during unmount:', error);
      });
    };
  }, [navigation, handleNavigationCleanup]);

  // Thumbnail Generation Function
  const generateAndSetThumbnail = useCallback(
    async (timeMs: number = 0) => {
      if (!processedUri || isImage || isGeneratingThumbnail) return;
      setIsGeneratingThumbnail(true);
      try {
        const { uri } = await VideoThumbnails.getThumbnailAsync(
          processedUri,
          { time: timeMs, quality: 0.8 } // Generate thumbnail at specified time (default 0ms)
        );
        setThumbnailUri(uri);
        console.log('[SixesCreator] Thumbnail generated:', uri);
      } catch (e) {
        console.error('Error generating thumbnail', e);
        // Optionally set a default or show an error
      } finally {
        setIsGeneratingThumbnail(false);
      }
    },
    [processedUri, isImage, isGeneratingThumbnail]
  );

  // Generate initial thumbnail when video is ready
  useEffect(() => {
    if (isVideoReady && !thumbnailUri && !isImage) {
      generateAndSetThumbnail(0); // Generate thumbnail from the start
    }
  }, [isVideoReady, thumbnailUri, isImage, generateAndSetThumbnail]);

  const handlePost = async () => {
    if (!processedUri) {
      Alert.alert('Error', 'Media file not available');
      return;
    }

    // Ensure thumbnail is generated or default is available
    let finalThumbnailUri = thumbnailUri;
    if (!finalThumbnailUri && !isImage) {
      // If still no thumbnail, try generating one now or use default
      if (!isGeneratingThumbnail) {
        await generateAndSetThumbnail(0); // Try generating again
        // Need to re-read state after await, or use default immediately
        finalThumbnailUri = thumbnailUri || user?.profilePicture || ''; // Use generated if available, else profile pic
        if (!finalThumbnailUri) {
          console.warn(
            '[SixesCreator] Thumbnail not generated, and no profile picture available.'
          );
          Alert.alert(
            'Thumbnail Missing',
            'Could not determine a thumbnail for the Six. Please try again or set a profile picture.'
          );
          return; // Prevent posting without a thumbnail
        }
      } else {
        finalThumbnailUri = user?.profilePicture || ''; // Use default while generating
        if (!finalThumbnailUri) {
          console.warn(
            '[SixesCreator] Thumbnail generation in progress, and no profile picture available.'
          );
          Alert.alert(
            'Thumbnail Missing',
            'Thumbnail is generating, but no profile picture available as fallback. Please wait or set a profile picture.'
          );
          return; // Prevent posting without a thumbnail
        }
      }
    } else if (isImage) {
      // This case shouldn't happen for Sixes, but handle defensively
      finalThumbnailUri = processedUri;
    }

    if (!finalThumbnailUri) {
      Alert.alert(
        'Thumbnail Missing',
        'Could not determine a thumbnail for the Six.'
      );
      return;
    }

    try {
      setIsPosting(true); // Indicate API call is starting
      if (!isImage && !isVideoReady) {
        throw new Error('Video is not ready for posting');
      }

      // Verify if video is within the 6-second limit (using trimmed duration)
      const effectiveDuration = trimEnd - trimStart;
      if (!isImage && effectiveDuration > MAX_VIDEO_DURATION + 0.1) {
        // Add small tolerance
        Alert.alert(
          'Video Too Long',
          `Sixes videos must be 6 seconds or less. Please trim your video to ${MAX_VIDEO_DURATION} seconds.`
        );
        setIsPosting(false);
        return;
      }

      // TODO: Add title input if desired, for now pass undefined
      const title = undefined;

      // Start the upload process (updates context state)
      startUpload();

      // Call the updated sixes service, passing local URIs and the progress callback
      console.log(
        '[SixesCreator] Calling sixesService.createSix with local URIs and progress callback'
      );
      const createdSix = await sixesService.createSix(
        processedUri, // Pass local video URI
        finalThumbnailUri, // Pass local thumbnail URI
        title, // Pass optional title
        updateProgress // Pass the progress update function from context
      );

      // Mark upload as complete in the context
      completeUpload(true); // Assuming success if createSix doesn't throw

      if (createdSix) {
        console.log('[SixesCreator] Six created successfully:', createdSix._id);
        await handleNavigationCleanup();
        // Pass specific param to trigger Sixes refresh on Home/VideoFeed
        // navigation.navigate('Home', { refreshSixes: true });
        router.push({
          pathname: '/(app)/(stacks)/(tabs)',
          params: { refresh: true },
        });
      } else {
        // This case might not be reachable if createSix throws on failure
        throw new Error('Failed to create Six. Server returned null.');
      }
    } catch (error) {
      // Mark upload as failed in the context if an error occurs
      completeUpload(false);
      console.error('Error posting six:', error);
      Alert.alert(
        'Error',
        `Failed to post Six: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    } finally {
      setIsPosting(false); // Indicate API call finished
    }
  };

  const handleClose = async () => {
    try {
      await handleNavigationCleanup();
      navigation.goBack();
    } catch (error) {
      console.warn('Close cleanup error:', error);
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
          <Feather name="x" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Placeholder for potential future features like tagging */}
        {/* {taggedUsers && taggedUsers.length > 0 && ( ... )} */}

        {/* Warning if video needs trimming */}
        {!isImage &&
        videoDuration > MAX_VIDEO_DURATION &&
        (!trimStart || trimEnd > MAX_VIDEO_DURATION) ? (
          <View style={styles.warningContainer}>
            <Feather name="alert-triangle" size={16} color="#FFCC00" />
            <Text style={styles.warningText}>
              Trim to {MAX_VIDEO_DURATION}s or less
            </Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[
            styles.postButton,
            (isPosting ||
              uploadState.isUploading || // Disable if posting or uploading (use context state)
              (!isImage && !isVideoReady) ||
              !processedUri ||
              (!isImage &&
                videoDuration > MAX_VIDEO_DURATION &&
                (!trimStart || trimEnd > MAX_VIDEO_DURATION))) &&
              styles.postButtonDisabled,
          ]}
          onPress={handlePost}
          disabled={
            isPosting ||
            uploadState.isUploading || // Disable if posting or uploading (use context state)
            (!isImage && !isVideoReady) ||
            !processedUri ||
            (!isImage &&
              videoDuration > MAX_VIDEO_DURATION &&
              (!trimStart || trimEnd > MAX_VIDEO_DURATION))
          }
        >
          {isPosting ? ( // Show 'Posting' during the API call phase after upload
            <View style={styles.postingContainer}>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={styles.postButtonText}>Posting</Text>
            </View>
          ) : (
            <Text style={styles.postButtonText}>Post Six</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.videoContainer}>
        {/* Display Upload Progress using context state */}
        {uploadState.isUploading && (
          <View style={styles.uploadingOverlay}>
            <ActivityIndicator size="large" color="#FFFFFF" />
            <Text style={styles.uploadingText}>
              Uploading: {Math.round(uploadState.progress * 100)}%
            </Text>
          </View>
        )}

        {isLoading &&
          !uploadState.isUploading && ( // Hide loading indicator if uploading (use context state)
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#FFFFFF" />
            </View>
          )}
        {/* Display Thumbnail Preview if available */}
        {thumbnailUri && !showTrimmer && (
          <Image
            source={{ uri: thumbnailUri }}
            style={styles.thumbnailPreview}
            resizeMode="cover"
          />
        )}
        {/* Video Player (conditionally rendered or overlaid) */}
        {!isImage && isVideoMounted && player && (
          <VideoView
            player={player}
            style={[
              styles.video,
              thumbnailUri && !showTrimmer ? styles.videoHidden : {},
            ]} // Hide video if showing thumbnail preview
            contentFit="cover"
          />
        )}

        {/* Sixes Duration Indicator */}
        {!isImage && isVideoReady && (
          <View style={styles.durationContainer}>
            <View
              style={[
                styles.durationBar,
                {
                  backgroundColor:
                    videoDuration > MAX_VIDEO_DURATION ? '#FFCC00' : '#1DB954',
                  width: `${Math.min(100, (Math.min(videoDuration, trimEnd - trimStart) / MAX_VIDEO_DURATION) * 100)}%`,
                },
              ]}
            />
            <Text style={styles.durationText}>
              {Math.min(videoDuration, trimEnd - trimStart).toFixed(1)}s /{' '}
              {MAX_VIDEO_DURATION}s
            </Text>
          </View>
        )}

        {/* Editors */}
        {showTextEditor && (
          <EnhancedTextEditor
            onAdd={(text) => {
              // If there are mentions in the text, add them to the taggedUsers state
              if (text.mentions && text.mentions.length > 0) {
                setTaggedUsers([
                  ...new Set([...taggedUsers, ...text.mentions]),
                ]);
              }
              setTextOverlays([...textOverlays, text]);
              setShowTextEditor(false);
            }}
            onCancel={() => setShowTextEditor(false)}
          />
        )}

        {showEmojiPicker && (
          <StickerPicker
            onAdd={(sticker) => {
              setStickers([...stickers, sticker]);
              setShowEmojiPicker(false);
            }}
            onCancel={() => setShowEmojiPicker(false)}
          />
        )}

        {showTrimmer && !isImage && processedUri && (
          <VideoEditor
            uri={processedUri}
            onSave={(options) => {
              // Apply the 6-second limit ourselves
              const duration = options.trimEnd - options.trimStart;
              let newTrimEnd = options.trimEnd;

              // If the duration exceeds our limit, adjust the end point
              if (duration > MAX_VIDEO_DURATION) {
                newTrimEnd = options.trimStart + MAX_VIDEO_DURATION;
              }

              setTrimStart(options.trimStart);
              setTrimEnd(newTrimEnd);
              setTextOverlays(options.text);
              setStickers(options.stickers);
              setShowTrimmer(false);
              // Regenerate thumbnail based on new start time if needed
              generateAndSetThumbnail(options.trimStart * 1000);
            }}
            onCancel={() => setShowTrimmer(false)}
          />
        )}

        {/* Overlays */}
        {textOverlays &&
          textOverlays.map((overlay, index) => (
            <View
              key={`text-${index}`}
              style={[
                styles.overlay,
                {
                  top: overlay.position.y,
                  left: overlay.position.x,
                },
              ]}
            >
              <Text
                style={[
                  styles.overlayText,
                  {
                    fontSize: overlay.style?.fontSize || 32,
                    color: overlay.style?.color || '#FFFFFF',
                  },
                ]}
              >
                {overlay.content}
              </Text>
            </View>
          ))}

        {stickers &&
          stickers.map((sticker, index) => (
            <View
              key={`sticker-${index}`}
              style={[
                styles.overlay,
                {
                  top: sticker.position.y,
                  left: sticker.position.x,
                  transform: [
                    { translateX: -25 * (sticker.scale || 1) },
                    { translateY: -25 * (sticker.scale || 1) },
                    { scale: sticker.scale || 1 },
                  ],
                },
              ]}
            >
              <Text style={styles.overlayEmoji}>{sticker.code}</Text>
            </View>
          ))}

        {/* Bottom Controls */}
        <View style={styles.bottomControls}>
          <View style={styles.controlsRow}>
            <TouchableOpacity
              style={[
                styles.controlButton,
                showTextEditor && styles.controlButtonActive,
              ]}
              onPress={handleTextPress}
            >
              <Feather name="type" size={24} color="#FFFFFF" />
              <Text style={styles.controlText}>Text</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.controlButton,
                showEmojiPicker && styles.controlButtonActive,
              ]}
              onPress={handleEmojiPress}
            >
              <Feather name="smile" size={24} color="#FFFFFF" />
              <Text style={styles.controlText}>Emoji</Text>
            </TouchableOpacity>
            {!isImage && (
              <TouchableOpacity
                style={[
                  styles.controlButton,
                  showTrimmer && styles.controlButtonActive,
                  videoDuration > MAX_VIDEO_DURATION &&
                    styles.controlButtonHighlight,
                ]}
                onPress={handleTrimPress}
              >
                <Feather name="scissors" size={24} color="#FFFFFF" />
                <Text style={styles.controlText}>Trim</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  closeButton: {
    padding: 8,
  },
  postButton: {
    backgroundColor: '#1DB954', // Green color for Sixes (resembling Vine)
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  postButtonDisabled: {
    opacity: 0.5,
  },
  postButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  postingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  taggedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(29, 185, 84, 0.3)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  taggedText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 204, 0, 0.3)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  warningText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  videoContainer: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center', // Center content like thumbnail
    alignItems: 'center', // Center content like thumbnail
  },
  video: {
    position: 'absolute', // Keep video absolutely positioned
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT, // Ensure it covers the screen area if needed
  },
  videoHidden: {
    opacity: 0, // Hide video when thumbnail is shown
  },
  thumbnailPreview: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.8, // Adjust height as needed
    // Ensure it's not absolutely positioned so it sits in the layout flow
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
    zIndex: 1,
  },
  durationContainer: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 16,
    padding: 8,
    zIndex: 10,
  },
  durationBar: {
    height: 8,
    backgroundColor: '#1DB954',
    borderRadius: 4,
    marginRight: 8,
  },
  durationText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  bottomControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: Platform.OS === 'ios' ? 34 : 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 16,
  },
  controlButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 8,
  },
  controlText: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  controlButtonActive: {
    backgroundColor: 'rgba(29, 185, 84, 0.3)',
    borderRadius: 12,
  },
  controlButtonHighlight: {
    backgroundColor: 'rgba(255, 204, 0, 0.3)',
    borderRadius: 12,
  },
  overlay: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ translateX: -50 }, { translateY: -50 }],
  },
  overlayText: {
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  overlayEmoji: {
    fontSize: 40,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100, // Ensure it's on top
  },
  uploadingText: {
    color: '#FFFFFF',
    marginTop: 12,
    fontSize: 16,
    fontWeight: '500',
  },
});

export default SixesCreator;

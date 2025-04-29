import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  Animated,
  Easing,
  ScrollView, // Import ScrollView
} from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useUploadManager } from '../hooks/useUploadManager';
import { useUpload } from '../context/UploadContext';

import { Feather } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../types/navigation';
import { SafeAreaView } from 'react-native-safe-area-context';
// import EnhancedTextEditor from '../features/mediaEditor/components/VideoEditor/EnhancedTextEditor'; // Remove old editor
import AdvancedTextEditor from '../features/mediaEditor/components/AdvancedTextEditor'; // Import new editor
import StickerPicker from '../features/mediaEditor/components/VideoEditor/StickerPicker';
import VideoEditor from '../features/mediaEditor/components/VideoEditor/VideoEditor';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';

type Props = NativeStackScreenProps<MainStackParamList, 'StoryCreator'>;

// Enhanced type definitions with better documentation
type TextOverlay = {
  content: string;
  position: { x: number; y: number };
  style?: {
    fontSize?: number; // Base size, might be overridden by scale visually
    color?: string;
    fontFamily?: string;
    textAlign?: 'left' | 'center' | 'right';
    opacity?: number;
  };
  scale: number; // Add scale property
  mentions?: string[]; // Keep mentions for potential future use
};

type Sticker = {
  type: 'gif' | 'emoji';
  uri?: string;
  code?: string;
  position: { x: number; y: number };
  scale?: number;
  rotation?: number;
};

// Mock data for story engagement (until we connect to real data)
type StoryEngagement = {
  likes: Array<{
    _id: string;
    username: string;
    profilePicture?: string | null;
  }>;
  viewCount: number;
  commentCount: number;
  isLiked: boolean;
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const StoryCreator = () => {
  // Context hooks
  const { user } = useAuth();
  const { uploadStory } = useUploadManager();
  const { uploadState } = useUpload();
  const params = useLocalSearchParams();
  const navigation = useNavigation();
  // Extract params with safe defaults and better naming
  const mediaUri = params.videoUri || '';
  const isImage = params.isImage || false;
  const isStory = params.isStory || false;

  // Ensure we always have a valid userId - prefer route param but fall back to current user
  const routeUserId = params.userId || '';
  const userId = routeUserId || user?.id || '';

  // Debug logs for troubleshooting
  console.log('[StoryCreator] User ID sources:', {
    routeUserId,
    contextUserId: user?.id || 'no user in context',
    finalUserId: userId,
  });

  // Theme setup
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';

  // Enhanced state management
  const [taggedUsers, setTaggedUsers] = useState<string[]>([]); // Store user IDs or usernames
  const [isPosting, setIsPosting] = useState(false);
  const [isMediaReady, setIsMediaReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isVideoMounted, setIsVideoMounted] = useState(!isImage);
  const [showTextEditor, setShowTextEditor] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showTrimmer, setShowTrimmer] = useState(false);
  const [showUserTagging, setShowUserTagging] = useState(false); // State for tagging UI
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(31); // Default to 31 seconds max
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>([]);
  const [stickers, setStickers] = useState<Sticker[]>([]);

  // UI state management
  const [showControls, setShowControls] = useState(true);
  const [showComments, setShowComments] = useState(false);
  const [showFullscreenPreview, setShowFullscreenPreview] = useState(false);
  const [activeToolTab, setActiveToolTab] = useState<
    'text' | 'emoji' | 'trim' | 'tag' | null
  >(null); // Add 'tag'

  // Animation values
  const controlsOpacity = useRef(new Animated.Value(1)).current;
  const toolbarHeight = useRef(new Animated.Value(0)).current;

  // Sample engagement data (in a real app, this would come from an API)
  const [storyEngagement, setStoryEngagement] = useState<StoryEngagement>({
    likes: [],
    viewCount: 0,
    commentCount: 0,
    isLiked: false,
  });

  // Enhanced refs
  const playerRef = useRef<ReturnType<typeof useVideoPlayer> | null>(null);
  const subscriptionRef = useRef<{ remove: () => void } | null>(null);
  const cleanupInProgress = useRef(false);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Mock post data for comments drawer (properly typed for PostCommentsDrawer)
  const mockPost = {
    _id: 'story-preview',
    user: {
      _id: user?.id || 'anonymous',
      username: user?.username || 'Anonymous',
      profilePicture: user?.profilePicture,
    },
    content: {
      type: 'media' as const,
      mediaItems: [],
      mediaType: 'image' as const,
      location: undefined,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    comments: [],
    likes: storyEngagement.likes,
    commentsCount: 0,
    likesCount: storyEngagement.likes.length,
  };

  // Process URI safely with better naming
  const processedUri =
    Platform.OS === 'ios' && mediaUri
      ? mediaUri.replace('file://', '')
      : mediaUri;

  // Initialize player unconditionally to satisfy Rules of Hooks
  const playerInstance = useVideoPlayer(processedUri || '');
  const player =
    !isImage && isVideoMounted && processedUri ? playerInstance : null;

  // Enhanced tool button handlers
  const handleToolSelect = useCallback(
    (tool: 'text' | 'emoji' | 'trim' | 'tag' | null) => {
      // Add 'tag'
      if (tool === activeToolTab) {
        setActiveToolTab(null);
        setShowTextEditor(false);
        setShowEmojiPicker(false);
        setShowTrimmer(false);
        setShowUserTagging(false); // Close tagging UI
        return;
      }
      setActiveToolTab(tool);
      switch (tool) {
        case 'text':
          setShowTextEditor(true);
          setShowEmojiPicker(false);
          setShowTrimmer(false);
          setShowUserTagging(false);
          break;
        case 'emoji':
          setShowTextEditor(false);
          setShowEmojiPicker(true);
          setShowTrimmer(false);
          setShowUserTagging(false);
          break;
        case 'trim':
          if (isImage) return;
          setShowTextEditor(false);
          setShowEmojiPicker(false);
          setShowTrimmer(true);
          setShowUserTagging(false);
          break;
        case 'tag':
          setShowTextEditor(false);
          setShowEmojiPicker(false);
          setShowTrimmer(false);
          setShowUserTagging(true);
          break; // Handle tagging
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    },
    [activeToolTab, isImage]
  );

  const handleTextPress = useCallback(
    () => handleToolSelect('text'),
    [handleToolSelect]
  );
  const handleEmojiPress = useCallback(
    () => handleToolSelect('emoji'),
    [handleToolSelect]
  );
  const handleTrimPress = useCallback(() => {
    if (!isImage) handleToolSelect('trim');
  }, [handleToolSelect, isImage]);
  const handleTagPress = useCallback(
    () => handleToolSelect('tag'),
    [handleToolSelect]
  ); // Handler for tag button

  // Toggle UI controls (currently always visible)
  const toggleControls = useCallback(() => {
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
  }, [showControls, controlsOpacity]);

  // Like interaction handler
  const handleLike = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setStoryEngagement((prev) => {
      const isCurrentlyLiked = prev.isLiked;
      let newLikes = [...prev.likes];
      if (isCurrentlyLiked && user)
        newLikes = newLikes.filter((like) => like._id !== user.id);
      else if (!isCurrentlyLiked && user)
        newLikes.push({
          _id: user.id,
          username: user.username || 'User',
          profilePicture: user.profilePicture,
        });
      return { ...prev, likes: newLikes, isLiked: !isCurrentlyLiked };
    });
  }, [user]);

  // Effect for initial setup and cleanup
  useEffect(() => {
    if (mediaUri)
      console.log('[StoryCreator] Mounted with params:', {
        mediaUri: mediaUri.split('/').pop(),
        isImage,
        isStory,
        userId,
      });
    setShowControls(true);
    Animated.timing(controlsOpacity, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [mediaUri, isImage, isStory, userId, controlsOpacity]);

  // Video cleanup logic
  const cleanupVideo = useCallback(async () => {
    if (cleanupInProgress.current || isImage) return;
    cleanupInProgress.current = true;
    try {
      if (subscriptionRef.current) {
        try {
          subscriptionRef.current.remove();
        } catch (error) {
          console.log('Subscription removal error (non-critical):', error);
        }
        subscriptionRef.current = null;
      }
      playerRef.current = null;
      setIsVideoMounted(false);
    } catch (error) {
      console.log('Video cleanup error (non-critical):', error);
    } finally {
      cleanupInProgress.current = false;
    }
  }, [isImage]);

  // Navigation cleanup logic
  const handleNavigationCleanup = useCallback(async () => {
    setIsLoading(true);
    setIsMediaReady(false);
    await new Promise<void>((resolve) => setTimeout(resolve, 10));
    if (!isImage) await cleanupVideo();
  }, [cleanupVideo, isImage]);

  // Video player initialization effect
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
            setIsMediaReady(true);
            if (isVideoMounted) player.play();
          } else if (event.status === 'error') {
            setIsLoading(false);
            console.error('Error loading video:', event.error);
            Alert.alert('Media Error', 'Failed to load video.', [
              {
                text: 'OK',
                onPress: () => {
                  cleanupVideo();
                  router.back();
                },
              },
            ]);
          }
        });
        subscriptionRef.current = sub;
      } catch (error) {
        console.warn('Video setup error:', error);
        if (isMounted)
          Alert.alert('Setup Error', 'Could not set up video player.', [
            {
              text: 'OK',
              onPress: () => {
                cleanupVideo();
                router.back();
              },
            },
          ]);
      }
    };
    initializePlayer();
    return () => {
      isMounted = false;
      cleanupVideo().catch((error) =>
        console.warn('Effect cleanup error:', error)
      );
    };
  }, [player, isVideoMounted, cleanupVideo, isImage, processedUri]);

  // Navigation listener for cleanup and discard confirmation
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', async (e) => {
      e.preventDefault();
      if (
        textOverlays.length > 0 ||
        stickers.length > 0 ||
        taggedUsers.length > 0
      ) {
        // Include taggedUsers in check
        Alert.alert('Discard Changes?', 'You have unsaved changes. Discard?', [
          { text: 'Stay', style: 'cancel', onPress: () => {} },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: async () => {
              await handleNavigationCleanup();
              navigation.dispatch(e.data.action);
            },
          },
        ]);
      } else {
        await handleNavigationCleanup();
        navigation.dispatch(e.data.action);
      }
    });
    return () => {
      unsubscribe();
      handleNavigationCleanup().catch((error) =>
        console.warn('Cleanup error during unmount:', error)
      );
    };
  }, [handleNavigationCleanup, textOverlays, stickers, taggedUsers]); // Add taggedUsers dependency

  // Post handler
  const handlePost = async () => {
    console.log('[StoryCreator] handlePost triggered.');
    if (!processedUri) {
      Alert.alert('Error', 'Media file not available');
      return;
    }
    try {
      setIsPosting(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (!isImage && !isMediaReady) {
        Alert.alert('Error', 'Media not ready.');
        setIsPosting(false);
        return;
      }
      if (!isStory || !userId) {
        Alert.alert('Error', 'Cannot upload story.');
        setIsPosting(false);
        return;
      }
      try {
        console.log('[StoryCreator] Starting story upload call:', {
          isImage,
          uri: processedUri.split('/').pop(),
          userId,
          options: {
            trimStart: isImage ? undefined : trimStart,
            trimEnd: isImage ? undefined : trimEnd,
            hasText: textOverlays.length > 0,
            hasStickers: stickers.length > 0,
            hasTaggedUsers: taggedUsers.length > 0,
          },
        });
        const uploadPromise = uploadStory(processedUri, {
          trimStart: isImage ? undefined : trimStart,
          trimEnd: isImage ? undefined : trimEnd,
          text: textOverlays?.map((overlay) => ({
            content: overlay.content,
            position: overlay.position,
            scale: overlay.scale,
            style: overlay.style,
            mentions: overlay.mentions, // Pass mentions if implemented
          })),
          stickers,
          taggedUsers, // Pass tagged users
          userId,
        });
        console.log('[StoryCreator] Initiating background story upload...');

        // Initiate upload but don't await it
        uploadPromise.catch((uploadError) => {
          // Log errors, but don't block navigation or show immediate alert
          console.error(
            '[StoryCreator] Background story upload FAILED:',
            uploadError
          );
          // Optionally, use a global notification system to inform the user later
        });

        // Navigate away immediately
        console.log('[StoryCreator] Navigating away after initiating upload.');
        await handleNavigationCleanup();
        router.replace('/(app)/(stacks)/(tabs)?refresh=true');
        // navigation.navigate('Home', { refresh: true });
      } catch (error: any) {
        // Handle errors *before* initiating the upload (e.g., validation)
        if (
          error.message?.includes('413') ||
          error.message?.toLowerCase().includes('too large')
        )
          Alert.alert(
            'File Too Large',
            isImage ? 'Image too large.' : 'Video too large.'
          );
        else
          Alert.alert(
            'Setup Error',
            error instanceof Error
              ? `Failed: ${error.message}`
              : 'Failed to prepare upload.'
          );
        console.error('[StoryCreator] Pre-upload error:', error);
      }
    } catch (error) {
      console.error('[StoryCreator] Error in handlePost:', error);
    } finally {
      setIsPosting(false);
    }
  };

  // Close handler
  const handleClose = async () => {
    try {
      await handleNavigationCleanup();
    } catch (error) {
      console.warn('Close cleanup error:', error);
    } finally {
      router.back();
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
          <Feather name="x" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Tagged Users Pill Container */}
        <View style={styles.taggedUsersContainer}>
          {taggedUsers.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.taggedUsersScroll}
            >
              {taggedUsers.map((tagUserId, index) => (
                <View key={index} style={styles.taggedUserPill}>
                  {/* Ideally fetch username, for now display ID */}
                  <Text style={styles.taggedUserText}>
                    @{tagUserId.substring(tagUserId.length - 6)}
                  </Text>
                  <TouchableOpacity
                    style={styles.removeTagButton}
                    onPress={() =>
                      setTaggedUsers(
                        taggedUsers.filter((id) => id !== tagUserId)
                      )
                    }
                  >
                    <Feather name="x" size={12} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        <TouchableOpacity
          style={[styles.postButton, isPosting && styles.postButtonDisabled]}
          onPress={handlePost}
          disabled={isPosting || (!isImage && !isMediaReady) || !processedUri}
        >
          {isPosting ? (
            <View style={styles.postingContainer}>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={styles.postButtonText}>Uploading</Text>
              {uploadState?.progress > 0 && (
                <View style={styles.progressContainer}>
                  <View
                    style={[
                      styles.progressBar,
                      { width: `${uploadState.progress}%` },
                    ]}
                  />
                  <Text style={styles.progressText}>
                    {Math.round(uploadState.progress)}%
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <Text style={styles.postButtonText}>Post Story</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Media Container */}
      <View style={styles.mediaContainer}>
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFFFFF" />
          </View>
        )}
        <View style={{ flex: 1 }}>
          {isImage && mediaUri ? (
            <Image
              source={{ uri: mediaUri }}
              style={styles.mediaContent}
              resizeMode="cover"
              onLoad={() => {
                setIsLoading(false);
                setIsMediaReady(true);
              }}
              onError={() => {
                console.error('Error loading image');
                Alert.alert('Error', 'Failed to load image.');
                router.back();
              }}
            />
          ) : (
            isVideoMounted &&
            player && (
              <VideoView
                player={player}
                style={styles.mediaContent}
                contentFit="cover"
              />
            )
          )}
        </View>

        {/* Render Text Overlays */}
        {textOverlays?.map((overlay, index) => (
          <View
            key={`text-${index}`}
            style={[
              styles.overlay,
              {
                top: overlay.position.y,
                left: overlay.position.x,
                transform: [{ scale: overlay.scale || 1 }],
              },
            ]}
          >
            <Text
              style={[
                styles.overlayText,
                {
                  color: overlay.style?.color || '#FFFFFF',
                  fontFamily: overlay.style?.fontFamily,
                },
              ]}
            >
              {overlay.content}
            </Text>
          </View>
        ))}
        {/* Render Sticker Overlays */}
        {stickers?.map((sticker, index) => (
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
      </View>

      {/* Editing Tools */}
      <View style={styles.bottomControls}>
        <View style={styles.controlsRow}>
          <TouchableOpacity
            style={[
              styles.controlButton,
              activeToolTab === 'text' && styles.controlButtonActive,
            ]}
            onPress={handleTextPress}
          >
            <Feather name="type" size={24} color="#FFFFFF" />
            <Text style={styles.controlText}>Text</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.controlButton,
              activeToolTab === 'emoji' && styles.controlButtonActive,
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
                activeToolTab === 'trim' && styles.controlButtonActive,
              ]}
              onPress={handleTrimPress}
            >
              <Feather name="scissors" size={24} color="#FFFFFF" />
              <Text style={styles.controlText}>Trim</Text>
            </TouchableOpacity>
          )}
          {/* Tagging Button */}
          <TouchableOpacity
            style={[
              styles.controlButton,
              activeToolTab === 'tag' && styles.controlButtonActive,
            ]}
            onPress={handleTagPress}
          >
            <Feather name="at-sign" size={24} color="#FFFFFF" />
            <Text style={styles.controlText}>Tag</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Editor Overlays - Rendered on top when active */}
      {showTextEditor && (
        <View style={styles.editorOverlay}>
          <AdvancedTextEditor
            onAdd={(textData) => {
              setTextOverlays([
                ...textOverlays,
                {
                  content: textData.content,
                  position: textData.position,
                  style: {
                    fontFamily: textData.style.fontFamily,
                    color: textData.style.color,
                  },
                  scale: textData.scale,
                  mentions: [],
                },
              ]);
              setShowTextEditor(false);
              setActiveToolTab(null);
            }}
            onCancel={() => {
              setShowTextEditor(false);
              setActiveToolTab(null);
            }}
          />
        </View>
      )}
      {/* Placeholder for User Tagging Interface */}
      {showUserTagging && (
        <View style={styles.editorOverlay}>
          {/* Replace with actual User Tagging component later */}
          <View
            style={{ padding: 20, backgroundColor: 'grey', borderRadius: 10 }}
          >
            <Text style={{ color: 'white', marginBottom: 10 }}>
              User Tagging UI Placeholder
            </Text>
            <TouchableOpacity
              onPress={() => {
                // Mock adding a tagged user (replace with actual user selection)
                setTaggedUsers([...taggedUsers, `user_${Date.now()}`]);
                setShowUserTagging(false);
                setActiveToolTab(null);
              }}
            >
              <Text style={{ color: 'lightblue' }}>Add Mock Tag</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setShowUserTagging(false);
                setActiveToolTab(null);
              }}
              style={{ marginTop: 10 }}
            >
              <Text style={{ color: 'pink' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      {showEmojiPicker && (
        <View style={styles.editorOverlay}>
          <StickerPicker
            onAdd={(sticker) => {
              setStickers([...stickers, sticker]);
              setShowEmojiPicker(false);
              setActiveToolTab(null);
            }}
            onCancel={() => {
              setShowEmojiPicker(false);
              setActiveToolTab(null);
            }}
          />
        </View>
      )}
      {showTrimmer && !isImage && processedUri && (
        <View style={styles.editorOverlay}>
          <VideoEditor
            uri={processedUri}
            onSave={(options) => {
              setTrimStart(options.trimStart);
              setTrimEnd(options.trimEnd);
              const updatedTextOverlays = (options.text || []).map((t) => ({
                ...t,
                scale: 1,
              }));
              setTextOverlays(updatedTextOverlays);
              setStickers(options.stickers || []);
              setShowTrimmer(false);
              setActiveToolTab(null);
            }}
            onCancel={() => {
              setShowTrimmer(false);
              setActiveToolTab(null);
            }}
          />
        </View>
      )}
    </SafeAreaView>
  );
};

// Styles
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  header: {
    position: 'absolute',
    top: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    zIndex: 10,
  },
  closeButton: { padding: 8 },
  // Tagged Users Pill Styles
  taggedUsersContainer: {
    flex: 1, // Allow container to take available space
    marginHorizontal: 10, // Space between close/post buttons
    height: 30, // Fixed height for the scroll area
  },
  taggedUsersScroll: {
    alignItems: 'center', // Center pills vertically
    paddingRight: 10, // Ensure last pill isn't cut off
  },
  taggedUserPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(174, 37, 227, 0.5)', // Theme color semi-transparent
    borderRadius: 15, // Make it pill-shaped
    paddingVertical: 4,
    paddingHorizontal: 10,
    marginRight: 6, // Space between pills
    height: 28, // Consistent height
  },
  taggedUserText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
    marginRight: 4, // Space between text and 'x'
  },
  removeTagButton: {
    padding: 2, // Small tap area
    marginLeft: 'auto', // Push 'x' to the right
  },
  // End Tagged Users Pill Styles
  postButton: {
    backgroundColor: '#ae25e3',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  postButtonDisabled: { opacity: 0.5 },
  postButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  postingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  mediaContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  mediaContent: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 1,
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
    zIndex: 10,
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
    backgroundColor: 'rgba(174, 37, 227, 0.3)',
    borderRadius: 12,
  },
  overlay: { position: 'absolute', zIndex: 5 },
  overlayText: {
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
    fontSize: 28,
    fontWeight: 'bold',
  },
  overlayEmoji: { fontSize: 40 },
  editorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
  },
  progressContainer: {
    width: 80,
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 3,
    marginLeft: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  progressBar: { height: '100%', backgroundColor: '#FFFFFF', borderRadius: 3 },
  progressText: {
    position: 'absolute',
    right: 5,
    top: -8,
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
});

export default StoryCreator;

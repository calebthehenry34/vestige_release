import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  StatusBar,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
  TouchableOpacity,
  Alert, // Import Alert
  Text, // Import Text for logging
  TextInput, // Added TextInput
  KeyboardAvoidingView, // Added KeyboardAvoidingView
  Platform, // Added Platform
  Keyboard, // Added Keyboard
  Pressable, // Import Pressable
} from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons'; // Added Ionicons
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Video, AVPlaybackStatus, ResizeMode } from 'expo-av'; // Import ResizeMode
import { MainStackParamList } from '../../../../types/navigation';
import { Story, UserStories } from '../../../../types/story';
import storyService from '../../../../services/storyService';
import { useAuth } from '../../../../context/AuthContext';
import { useTheme } from '../../../../context/ThemeContext'; // Import useTheme
import AsyncStorage from '@react-native-async-storage/async-storage'; // Import AsyncStorage
import * as Haptics from 'expo-haptics'; // Import Haptics

// Import modular components
import StoryMedia from '../StoryMedia/StoryMedia';
import StoryHeader from '../StoryHeader/StoryHeader'; // Ensure this is imported
import StoryProgress from '../StoryProgress/StoryProgress'; // Keep import for commented-out code
import StoryActions from '../StoryActions/StoryActions'; // Ensure this is imported
import AnimatedScrollView from './AnimatedScrollView';
import { useStoryPreloader } from '../../hooks/useStoryPreloader';
import { router } from 'expo-router';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ModularStoryViewerProps {
  userId: string;
}

type StoryViewerNavigationProp = NativeStackNavigationProp<MainStackParamList>;

const ModularStoryViewer: React.FC<ModularStoryViewerProps> = ({ userId }) => {
  const navigation = useNavigation<StoryViewerNavigationProp>();
  const { user } = useAuth();
  const { isDarkMode } = useTheme(); // Get theme context
  const scrollViewRef = useRef<any>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const videoRef = useRef<Video>(null);
  const commentInputRef = useRef<TextInput>(null); // Ref for comment input

  const [userStories, setUserStories] = useState<UserStories | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true); // Add muted state, default true
  const [showCommentInput, setShowCommentInput] = useState(false); // State for comment input visibility
  const [commentText, setCommentText] = useState(''); // State for comment text

  const isCurrentUser = user?.id === userId;

  const { preloadedStories } = useStoryPreloader(
    userStories?.stories || [],
    currentIndex
  );

  useEffect(() => {
    const loadStories = async () => {
      console.log(
        '[ModularStoryViewer] useEffect - Loading stories for userId:',
        userId
      );
      setIsLoading(true); // Set loading true at the start
      try {
        // Fetch stories from API
        const fetchedUserStories = await storyService.getUserStories(userId);
        console.log('[ModularStoryViewer] Fetched stories data from API.');

        if (!fetchedUserStories?.stories?.length) {
          console.warn(
            '[ModularStoryViewer] No stories found or empty array, navigating back.'
          );
          navigation.goBack();
          return;
        }

        // Load locally persisted liked state
        let likedStoriesMap: { [key: string]: boolean } = {};
        try {
          const likedStoriesJson = await AsyncStorage.getItem('likedStories');
          if (likedStoriesJson) {
            likedStoriesMap = JSON.parse(likedStoriesJson);
            console.log(
              '[ModularStoryViewer] Loaded liked stories map from AsyncStorage:',
              likedStoriesMap
            ); // Log the map
          } else {
            console.log(
              '[ModularStoryViewer] No liked stories found in AsyncStorage.'
            );
          }
        } catch (storageError) {
          console.error(
            '[ModularStoryViewer] Failed to load liked stories from AsyncStorage:',
            storageError
          );
        }

        // Merge API data with local like state
        const storiesWithMergedLikes = fetchedUserStories.stories.map(
          (story) => {
            const localLiked = likedStoriesMap[story._id];
            const serverLiked = story.liked ?? false; // Default API value to false if undefined
            const finalLiked =
              localLiked !== undefined ? localLiked : serverLiked;

            // Log the decision process for each story
            console.log(
              `[ModularStoryViewer] Merging like status for story ${story._id}: Local=${localLiked}, Server=${story.liked}, Final=${finalLiked}`
            );

            return {
              ...story,
              liked: finalLiked,
            };
          }
        );

        setUserStories({
          ...fetchedUserStories,
          stories: storiesWithMergedLikes,
        });

        setIsLoading(false);
        console.log(
          '[ModularStoryViewer] Stories loaded and processed, isLoading set to false.'
        );

        // Mark first story as viewed
        if (
          storiesWithMergedLikes.length > 0 &&
          storiesWithMergedLikes[0]?._id
        ) {
          try {
            console.log(
              '[ModularStoryViewer] Marking first story as viewed:',
              storiesWithMergedLikes[0]._id
            );
            await storyService.viewStory(storiesWithMergedLikes[0]._id);
            console.log('[ModularStoryViewer] First story marked as viewed.');
          } catch (error) {
            console.error('Error marking story as viewed:', error);
          }
        }
      } catch (error) {
        console.error('Error loading stories:', error);
        setIsLoading(false); // Ensure loading stops on error
        // Optionally show an error message before navigating back
        Alert.alert('Error', 'Could not load stories.');
        navigation.goBack();
      }
    };

    loadStories();
  }, [userId, navigation]);

  const handleVideoProgress = useCallback((value: number) => {
    setProgress(value);
  }, []);

  const handleStoryEnd = useCallback(() => {
    console.log('[ModularStoryViewer] handleStoryEnd triggered'); // Log end
    if (userStories?.stories && currentIndex < userStories.stories.length - 1) {
      handleNext();
    } else {
      router.push({
        pathname: '/(app)/(stacks)/(tabs)',
        params: { refresh: true },
      });
      // navigation.navigate('Home', { refresh: true });
    }
  }, [userStories, currentIndex, navigation]); // Added handleNext to dependencies

  const handleNext = useCallback(() => {
    console.log('[ModularStoryViewer] handleNext triggered'); // Log next
    if (!userStories?.stories?.length) return;

    if (currentIndex < userStories.stories.length - 1) {
      const nextIndex = currentIndex + 1;
      console.log(
        '[ModularStoryViewer] Moving to next story, index:',
        nextIndex
      ); // Log index change
      setCurrentIndex(nextIndex);
      setProgress(0);
      setIsPaused(false);
      setShowCommentInput(false); // Hide comment input when changing stories

      scrollViewRef.current?.scrollTo({
        y: SCREEN_HEIGHT * nextIndex,
        animated: true,
      });

      // Mark story as viewed
      try {
        if (userStories.stories[nextIndex]?._id) {
          console.log(
            '[ModularStoryViewer] Marking next story as viewed:',
            userStories.stories[nextIndex]._id
          ); // Log view attempt
          storyService.viewStory(userStories.stories[nextIndex]._id);
        }
      } catch (error) {
        console.error('Error marking story as viewed:', error);
      }
    } else {
      console.log('[ModularStoryViewer] End of stories, navigating home.'); // Log navigation
      router.push({
        pathname: '/(app)/(stacks)/(tabs)',
        params: { refresh: true },
      });
    }
  }, [userStories, currentIndex, navigation]);

  const handlePrevious = useCallback(() => {
    console.log('[ModularStoryViewer] handlePrevious triggered'); // Log previous
    if (!userStories?.stories?.length) return;

    if (currentIndex > 0) {
      const prevIndex = currentIndex - 1;
      console.log(
        '[ModularStoryViewer] Moving to previous story, index:',
        prevIndex
      ); // Log index change
      setCurrentIndex(prevIndex);
      setProgress(0);
      setIsPaused(false);
      setShowCommentInput(false); // Hide comment input when changing stories

      scrollViewRef.current?.scrollTo({
        y: SCREEN_HEIGHT * prevIndex,
        animated: true,
      });
    } else {
      console.log(
        '[ModularStoryViewer] Beginning of stories, navigating home.'
      ); // Log navigation
      nrouter.push({
        pathname: '/(app)/(stacks)/(tabs)',
        params: { refresh: true },
      });
    }
  }, [userStories, currentIndex, navigation]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = event.nativeEvent.contentOffset.y;
      const newIndex = Math.round(offsetY / SCREEN_HEIGHT);

      if (
        newIndex !== currentIndex &&
        newIndex >= 0 &&
        newIndex < (userStories?.stories.length || 0)
      ) {
        console.log('[ModularStoryViewer] Scrolled to index:', newIndex); // Log scroll index change
        setCurrentIndex(newIndex);
        setProgress(0);
        setShowCommentInput(false); // Hide comment input when changing stories

        // Mark story as viewed
        try {
          if (userStories?.stories[newIndex]?._id) {
            console.log(
              '[ModularStoryViewer] Marking scrolled story as viewed:',
              userStories.stories[newIndex]._id
            ); // Log view attempt
            storyService.viewStory(userStories.stories[newIndex]._id);
          }
        } catch (error) {
          console.error('Error marking story as viewed:', error);
        }
      }
    },
    [currentIndex, userStories?.stories]
  );

  const handleStoryUpdate = useCallback(
    (updatedStory: Story) => {
      console.log(
        '[ModularStoryViewer] handleStoryUpdate called for story:',
        updatedStory._id,
        'Data:',
        JSON.stringify(updatedStory)
      ); // Log update with full data
      if (!userStories) return;

      setUserStories((prev) => {
        if (!prev) return null;

        // Create a new stories array with the updated story (ensuring new object reference)
        const updatedStoriesArray = prev.stories.map((story) =>
          story._id === updatedStory._id ? { ...updatedStory } : story
        );

        // Return a completely new userStories object to force re-render
        return {
          ...prev, // Keep existing user info, etc.
          stories: updatedStoriesArray, // Use the new stories array
        };
      });
    },
    [userStories]
  );

  // Handle liking a story (using optimistic update pattern from PostScreen)
  const handleLike = useCallback(
    async (storyId: string) => {
      if (!userStories || !user) return; // Ensure user and stories are loaded

      const storyIndex = userStories.stories.findIndex(
        (s) => s._id === storyId
      );
      if (storyIndex === -1) return; // Story not found

      const storyToUpdate = userStories.stories[storyIndex];
      // Check if storyToUpdate is defined before accessing properties
      if (!storyToUpdate) {
        console.error(
          `[ModularStoryViewer] Story with id ${storyId} not found in current state.`
        );
        return;
      }
      const newLikedState = !storyToUpdate.liked; // Determine the new state optimistically

      console.log(
        `[ModularStoryViewer] Attempting to ${newLikedState ? 'like' : 'unlike'} story: ${storyId}`
      );

      // Optimistic UI Update
      setUserStories((prev) => {
        if (!prev) return null;
        const updatedStories = [...prev.stories]; // Create a new array
        const currentStory = updatedStories[storyIndex];
        if (currentStory) {
          // Create a new story object with updated like status and count
          updatedStories[storyIndex] = {
            ...currentStory,
            liked: newLikedState,
            likesCount: newLikedState
              ? (currentStory.likesCount || 0) + 1
              : Math.max(0, (currentStory.likesCount || 0) - 1),
          };
        }
        // Return a new userStories object
        return { ...prev, stories: updatedStories };
      });

      // Add haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      // Optionally add heart animation here if desired

      // Persist like state locally (optional but good for offline/flaky networks)
      try {
        const likedStoriesJson =
          (await AsyncStorage.getItem('likedStories')) || '{}';
        const likedStories = JSON.parse(likedStoriesJson);
        if (newLikedState) {
          likedStories[storyId] = true;
        } else {
          delete likedStories[storyId];
        }
        await AsyncStorage.setItem(
          'likedStories',
          JSON.stringify(likedStories)
        );
      } catch (storageError) {
        console.error('Failed to save like state locally:', storageError);
      }

      // Call API
      try {
        console.log(
          `[ModularStoryViewer] Calling storyService.likeStory API...`
        );
        const serverUpdatedStory = await storyService.likeStory(storyId);
        console.log(
          `[ModularStoryViewer] storyService.likeStory returned:`,
          JSON.stringify(serverUpdatedStory)
        );

        // Update state with confirmed data from server, ensuring our optimistic 'liked' state is respected initially
        // but using server's likesCount and likes array.
        setUserStories((prev) => {
          if (!prev) return null;
          const finalUpdatedStories = prev.stories.map((story) =>
            story._id === storyId
              ? {
                  ...story, // Keep the optimistic 'liked' status for immediate feedback consistency
                  likesCount: serverUpdatedStory.likesCount, // Use server's count
                  likes: serverUpdatedStory.likes || [], // Use server's likes array
                }
              : story
          );
          return { ...prev, stories: finalUpdatedStories };
        });
        // Notification is handled backend
      } catch (error) {
        console.error('Failed to like story:', error);
        // Revert optimistic UI update on error
        setUserStories((prev) => {
          if (!prev) return null;
          const revertedStories = [...prev.stories];
          const currentStory = revertedStories[storyIndex];
          if (currentStory) {
            revertedStories[storyIndex] = {
              ...currentStory,
              liked: !newLikedState, // Revert liked status
              likesCount: !newLikedState
                ? (currentStory.likesCount || 0) + 1
                : Math.max(0, (currentStory.likesCount || 0) - 1), // Revert count
            };
          }
          return { ...prev, stories: revertedStories };
        });
        // Revert local storage change
        try {
          const likedStoriesJson =
            (await AsyncStorage.getItem('likedStories')) || '{}';
          const likedStories = JSON.parse(likedStoriesJson);
          if (!newLikedState) {
            // If we were unliking (newLikedState=false), revert means liking
            likedStories[storyId] = true;
          } else {
            // If we were liking (newLikedState=true), revert means unliking
            delete likedStories[storyId];
          }
          await AsyncStorage.setItem(
            'likedStories',
            JSON.stringify(likedStories)
          );
        } catch (storageError) {
          console.error('Failed to revert like state locally:', storageError);
        }
        Alert.alert('Error', 'Failed to update like status.');
      }
    },
    [userStories, user, handleStoryUpdate]
  ); // Added user and handleStoryUpdate dependencies

  const togglePause = useCallback(() => {
    console.log('[ModularStoryViewer] togglePause called'); // Log pause toggle
    setIsPaused((prev) => !prev);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  // Function to handle opening/focusing the comment input
  const handleOpenComments = useCallback(() => {
    setShowCommentInput(true);
    // Focus the input after a short delay to allow it to render
    setTimeout(() => {
      commentInputRef.current?.focus();
    }, 100);
  }, []);

  // Function to handle comment submission
  const handleCommentSubmit = async () => {
    const currentStoryForComment = userStories?.stories[currentIndex]; // Get current story at time of submit
    if (!commentText.trim() || !currentStoryForComment?._id || !user?.id)
      return;

    const storyId = currentStoryForComment._id;
    const content = commentText.trim();

    console.log(`Submitting comment "${content}" for story ${storyId}`);
    setCommentText(''); // Clear input
    Keyboard.dismiss(); // Dismiss keyboard
    setShowCommentInput(false); // Hide input after submit

    // --- Navigate to Chat ---
    const authorId = currentStoryForComment.user?._id;
    const authorUsername = currentStoryForComment.user?.username;
    // Get thumbnail URL from variants, prioritizing jpeg
    const storyThumbnailUrl =
      currentStoryForComment.media?.variants?.thumbnail?.urls?.jpeg ||
      currentStoryForComment.media?.variants?.thumbnail?.urls?.webp;

    if (!authorId || !authorUsername) {
      console.error('Cannot reply: Story author information missing.');
      Alert.alert('Error', 'Could not send reply.');
      return;
    }

    // Simulate finding/creating chatId (replace with actual API call)
    const chatId = `chat_${user?.id}_${authorId}`;
    console.log(
      `Navigating to chat for story reply: chatId=${chatId}, author=${authorUsername}, storyId=${storyId}`
    );

    navigation.navigate('Chat', {
      chatId: chatId,
      userName: authorUsername, // Name of the person being replied to
      replyText: content, // The actual reply message
      storyId: storyId,
      storyThumbnailUrl: storyThumbnailUrl, // Pass the thumbnail
    });

    // Note: The actual sending of the message now needs to happen within the ChatScreen
    // after it receives these parameters, potentially via a useEffect hook.
    // The storyService.addComment call is removed from here.
  };

  if (isLoading || !userStories || !userStories.stories[currentIndex]) {
    console.log('[ModularStoryViewer] Render loading state:', {
      isLoading,
      hasUserStories: !!userStories,
      hasCurrentStory: !!userStories?.stories[currentIndex],
    }); // Log loading state
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </View>
    );
  }

  const currentStory = userStories.stories[currentIndex];
  // Construct the prop object expected by StoryHeader
  const storyHeaderProps = {
    ...currentStory, // Spread the current story details (_id, createdAt, etc.)
    user: userStories.user, // Use the user object from the parent UserStories
  };
  console.log('[ModularStoryViewer] Rendering current story:', {
    index: currentIndex,
    storyId: currentStory?._id,
    liked: currentStory?.liked,
  }); // Log current story render & liked status

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0} // Adjust if needed
    >
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />

        {/* Vertical Scrollable Story Container */}
        <AnimatedScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          onMomentumScrollEnd={handleScroll}
          decelerationRate={0.99}
          snapToInterval={SCREEN_HEIGHT}
          snapToAlignment="start"
          scrollEventThrottle={16}
          contentContainerStyle={styles.scrollContent}
          bounces={true}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            {
              useNativeDriver: true,
            }
          )}
          onScrollBeginDrag={() => {
            if (showCommentInput) {
              Keyboard.dismiss();
              setShowCommentInput(false);
            }
          }}
          keyboardShouldPersistTaps="handled"
        >
          {userStories.stories.map((story, index) => (
            <View key={story._id} style={styles.storyContainer}>
              {/* Media Component - Image or Video */}
              <StoryMedia
                story={story}
                isActive={index === currentIndex}
                isPaused={isPaused}
                isMuted={isMuted} // Pass muted state
                onVideoProgress={
                  index === currentIndex ? handleVideoProgress : undefined
                }
                onVideoEnd={index === currentIndex ? handleStoryEnd : undefined}
                videoRef={index === currentIndex ? videoRef : undefined}
                onLike={handleLike}
              />

              {/* Touch/Gesture Handlers */}
              <View style={styles.gestureHandlers}>
                <TouchableOpacity
                  style={styles.prevArea}
                  onPress={handlePrevious}
                  activeOpacity={0.7}
                >
                  <View style={{ flex: 1 }} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.centerArea}
                  onPress={togglePause}
                  activeOpacity={0.7}
                >
                  <View style={{ flex: 1 }} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.nextArea}
                  onPress={handleNext}
                  activeOpacity={0.7}
                >
                  <View style={{ flex: 1 }} />
                </TouchableOpacity>
              </View>

              {/* Header Component - Rendered per story */}
              <StoryHeader
                story={{ ...story, user: userStories.user }} // Pass individual story + user
                // Removed isCurrentUser prop
              />

              {/* Footer Actions - Rendered per story */}
              <StoryActions
                story={story} // Pass individual story
                isDark={isDarkMode}
                onLike={handleLike}
                onCommentPress={handleOpenComments}
                isMuted={isMuted} // Pass isMuted state
                toggleMute={toggleMute} // Pass toggleMute function
              />
            </View>
          ))}
        </AnimatedScrollView>

        {/* Conditionally Rendered Comment Input */}
        {showCommentInput && (
          <View
            style={[
              styles.commentInputContainer,
              { backgroundColor: isDarkMode ? '#000' : '#FFF' },
            ]}
          >
            <TextInput
              ref={commentInputRef}
              style={[
                styles.commentInput,
                {
                  color: isDarkMode ? '#FFF' : '#000',
                  backgroundColor: isDarkMode ? '#222' : '#EEE',
                },
              ]}
              placeholder="Add a comment..."
              placeholderTextColor={isDarkMode ? '#888' : '#666'}
              value={commentText}
              onChangeText={setCommentText}
              onSubmitEditing={handleCommentSubmit}
              blurOnSubmit={false}
            />
            <TouchableOpacity
              style={styles.commentSubmitButton}
              onPress={handleCommentSubmit}
              disabled={!commentText.trim()}
            >
              <Ionicons
                name="send"
                size={20}
                color={
                  commentText.trim() ? (isDarkMode ? '#FFF' : '#000') : '#888'
                }
              />
            </TouchableOpacity>
          </View>
        )}

        {/* Overlay to dismiss comment input when tapped */}
        {showCommentInput && (
          <Pressable
            style={styles.dismissOverlay}
            onPress={() => {
              Keyboard.dismiss();
              setShowCommentInput(false);
            }}
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    // flexGrow: 1, // Removed as it might interfere with KeyboardAvoidingView
  },
  storyContainer: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    position: 'relative',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  gestureHandlers: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  prevArea: {
    flex: 1,
    height: '100%',
  },
  centerArea: {
    flex: 2,
    height: '100%',
  },
  nextArea: {
    flex: 1,
    height: '100%',
  },
  // Comment Input Styles (similar to PostScreen)
  commentInputContainer: {
    position: 'absolute', // Make it an overlay
    bottom: 0, // Stick to the bottom
    left: 0,
    right: 0,
    zIndex: 100, // Ensure it's above other elements like StoryActions
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)', // Adjust color for dark mode
  },
  commentInput: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    marginRight: 8,
    fontSize: 15,
    minHeight: 40,
    maxHeight: 80, // Allow multiline up to a certain height
    fontFamily: 'Roobert-Regular',
  },
  commentSubmitButton: {
    padding: 8,
  },
  dismissOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    // Adjust bottom to be just above the comment input container
    bottom: 60, // Example offset, adjust based on commentInputContainer height + padding
    zIndex: 50, // Higher than story content/actions, lower than comment input
  },
  // muteButton style removed from here
});

export default ModularStoryViewer;

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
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
import { Video } from 'expo-av';
import { MainStackParamList } from '../../../../types/navigation';
import { Six } from '../../../../types/six'; // Import postToSix converter
import { SimplifiedUser } from '../../../../types/post'; // Import Post type
import sixesService from '../../../../services/sixesService'; // Correct: Import sixesService
// Removed incorrect postService import for fetching user posts
import { useAuth } from '../../../../context/AuthContext';
import { useTheme } from '../../../../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { formatDistanceToNow } from 'date-fns'; // Import date-fns function
import ProfileAvatar from '../../../../components/Common/ProfileAvatar'; // Import ProfileAvatar
import { LinearGradient } from 'expo-linear-gradient'; // Import LinearGradient

// Import modular components for Sixes
import SixMedia from '../SixMedia/SixMedia';
// Removed imports for StoryHeader and StoryActions
// import AnimatedScrollView from './AnimatedScrollView'; // Assuming this can be reused or adapted
// import { useSixPreloader } from '../../hooks/useSixPreloader'; // Assuming a preloader hook for sixes

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Define UserSixes type - User info might need to be fetched separately now
interface UserSixes {
  user: SimplifiedUser | null; // User might be null initially
  sixes: Six[];
}

interface ModularSixesViewerProps {
  // Renamed from ModularStoryViewerProps
  userId: string; // Keep userId to fetch sixes for a specific user
  initialSixId?: string; // Optional: Start at a specific six
}

type SixesViewerNavigationProp = NativeStackNavigationProp<MainStackParamList>; // Renamed

const ModularSixesViewer: React.FC<ModularSixesViewerProps> = ({
  userId,
  initialSixId,
}) => {
  // Renamed component
  const navigation = useNavigation<SixesViewerNavigationProp>(); // Use renamed type
  const { user } = useAuth();
  const { isDarkMode } = useTheme();
  const scrollViewRef = useRef<any>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const videoRef = useRef<Video>(null);
  const commentInputRef = useRef<TextInput>(null); // Ref for comment input

  const [userSixes, setUserSixes] = useState<UserSixes | null>(null); // Renamed state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState(0); // Progress for the 6-second duration
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true); // Add muted state, default true
  const [showCommentInput, setShowCommentInput] = useState(false); // State for comment input visibility
  const [commentText, setCommentText] = useState(''); // State for comment text

  const isCurrentUser = user?.id === userId;

  // TODO: Implement or adapt preloading for Sixes if needed
  // const { preloadedSixes } = useSixPreloader(
  //   userSixes?.sixes || [],
  //   currentIndex
  // );

  useEffect(() => {
    const loadSixes = async () => {
      // Renamed function
      console.log(
        '[ModularSixesViewer] useEffect - Loading sixes for userId:',
        userId
      ); // Updated log
      setIsLoading(true);
      let fetchedUser: SimplifiedUser | null = null; // To store user info

      try {
        console.log('[ModularSixesViewer] Attempting to fetch sixes...'); // Log before fetch
        // Fetch user's *Sixes* using the dedicated sixesService method
        const { sixes: fetchedSixes, user: fetchedUserData } =
          await sixesService.getUserSixes(userId); // Correct service call
        console.log('[ModularSixesViewer] Fetched user sixes from API.');
        // --- BEGIN ADDED LOG ---
        console.log(
          '[ModularSixesViewer] Raw fetched sixes data:',
          JSON.stringify(
            fetchedSixes.map((s) => ({
              id: s._id,
              videoUrl: s.videoUrl,
              thumb: s.thumbnailUrl,
            })),
            null,
            2
          )
        ); // Keep this log
        // --- END ADDED LOG ---
        fetchedUser = fetchedUserData; // Assign fetched user data

        // Check if any sixes were returned
        if (!fetchedSixes || fetchedSixes.length === 0) {
          console.warn(
            '[ModularSixesViewer] No six-second videos found for user, navigating back.'
          );
          navigation.goBack();
          return;
        }

        // Load locally persisted liked state for sixes
        let likedSixesMap: { [key: string]: boolean } = {};
        try {
          // Use a different key for sixes likes
          const likedSixesJson = await AsyncStorage.getItem('likedSixes');
          if (likedSixesJson) {
            likedSixesMap = JSON.parse(likedSixesJson);
            console.log(
              '[ModularSixesViewer] Loaded liked sixes map from AsyncStorage:',
              likedSixesMap
            ); // Updated log
          } else {
            console.log(
              '[ModularSixesViewer] No liked sixes found in AsyncStorage.'
            ); // Updated log
          }
        } catch (storageError) {
          console.error(
            '[ModularSixesViewer] Failed to load liked sixes from AsyncStorage:',
            storageError
          ); // Updated log
        }

        // Merge API data with local like state
        const sixesWithMergedLikes = fetchedSixes.map((six: Six) => {
          // Add type Six
          const localLiked = likedSixesMap[six._id];
          const serverLiked = six.liked ?? false;
          const finalLiked =
            localLiked !== undefined ? localLiked : serverLiked;

          // Log the decision process for each six
          console.log(
            `[ModularSixesViewer] Merging like status for six ${six._id}: Local=${localLiked}, Server=${six.liked}, Final=${finalLiked}`
          ); // Updated log

          return {
            ...six,
            liked: finalLiked,
          };
        });

        console.log(
          '[ModularSixesViewer] Preparing to set state with processed sixes...'
        ); // Log before setState
        setUserSixes({
          user: fetchedUser, // Store fetched user info
          sixes: sixesWithMergedLikes,
        });
        console.log('[ModularSixesViewer] setUserSixes called.'); // Log after setState

        // Find initial index if initialSixId is provided
        let initialIndex = 0;
        if (initialSixId) {
          const foundIndex = sixesWithMergedLikes.findIndex(
            (s: Six) => s._id === initialSixId
          ); // Add type Six
          if (foundIndex !== -1) {
            initialIndex = foundIndex;
          }
        }
        setCurrentIndex(initialIndex);
        // Scroll to initial index without animation
        if (initialIndex > 0 && scrollViewRef.current) {
          scrollViewRef.current.scrollTo({
            y: SCREEN_HEIGHT * initialIndex,
            animated: false,
          });
        }

        setIsLoading(false); // Restoring
        console.log(
          '[ModularSixesViewer] Sixes loaded and processed, isLoading set to false.'
        ); // Updated log

        // Mark first six as viewed (if applicable for sixes)
        // Assuming sixesService has a viewSix method
        const initialSixToView = sixesWithMergedLikes[initialIndex];
        // Ensure the object exists and has an _id before proceeding
        if (initialSixToView && initialSixToView._id) {
          try {
            // Now we are sure initialSixToView and its _id are defined here
            console.log(
              '[ModularSixesViewer] Marking initial six as viewed:',
              initialSixToView._id
            );
            // Assuming viewSix exists and works correctly
            await sixesService.viewSix(initialSixToView._id);
            console.log('[ModularSixesViewer] Initial six marked as viewed.');
          } catch (error) {
            console.error('Error marking six as viewed:', error);
          }
        }
      } catch (error: any) {
        // Explicitly type error as any
        // Ensure error logging captures details
        console.error('[ModularSixesViewer] Error in loadSixes:', {
          message: error.message,
          stack: error.stack,
          // Add more context if error object has it
          ...(error.response && { responseData: error.response.data }), // Access response safely
          ...(error.config && { requestConfig: error.config }), // Access config safely
        });
        setIsLoading(false); // Restoring in error case too
        Alert.alert('Error', 'Could not load Sixes.'); // Updated message
        navigation.goBack();
      }
    };

    loadSixes(); // Call the renamed function
  }, [userId, navigation, initialSixId]); // Added initialSixId dependency

  const handleVideoProgress = useCallback((value: number) => {
    setProgress(value);
  }, []);

  // Renamed from handleStoryEnd
  const handleSixEnd = useCallback(() => {
    console.log('[ModularSixesViewer] handleSixEnd triggered'); // Updated log
    if (userSixes?.sixes && currentIndex < userSixes.sixes.length - 1) {
      // Check userSixes.sixes
      handleNext();
    } else {
      // Decide where to navigate after the last six (e.g., back or home)
      console.log('[ModularSixesViewer] End of sixes, navigating back.'); // Updated log
      navigation.goBack();
      // navigation.navigate('Home', { refresh: true }); // Alternative
    }
  }, [userSixes, currentIndex, navigation]); // Removed handleNext dependency

  const handleNext = useCallback(() => {
    console.log('[ModularSixesViewer] handleNext triggered'); // Updated log
    if (!userSixes?.sixes?.length) return; // Check userSixes.sixes

    if (currentIndex < userSixes.sixes.length - 1) {
      // Check userSixes.sixes
      const nextIndex = currentIndex + 1;
      console.log('[ModularSixesViewer] Moving to next six, index:', nextIndex); // Updated log
      setCurrentIndex(nextIndex);
      setProgress(0);
      setIsPaused(false);
      setShowCommentInput(false);

      scrollViewRef.current?.scrollTo({
        y: SCREEN_HEIGHT * nextIndex,
        animated: true,
      });

      // Mark six as viewed (if applicable)
      try {
        if (userSixes.sixes[nextIndex]?._id) {
          // Use userSixes.sixes
          console.log(
            '[ModularSixesViewer] Marking next six as viewed:',
            userSixes.sixes[nextIndex]._id
          ); // Updated log
          sixesService.viewSix(userSixes.sixes[nextIndex]._id); // Use sixesService
        }
      } catch (error) {
        console.error('Error marking six as viewed:', error); // Updated log
      }
    } else {
      console.log('[ModularSixesViewer] End of sixes, navigating back.'); // Updated log
      navigation.goBack();
      // navigation.navigate('Home', { refresh: true }); // Alternative
    }
  }, [userSixes, currentIndex, navigation]);

  const handlePrevious = useCallback(() => {
    console.log('[ModularSixesViewer] handlePrevious triggered'); // Updated log
    if (!userSixes?.sixes?.length) return; // Check userSixes.sixes

    if (currentIndex > 0) {
      const prevIndex = currentIndex - 1;
      console.log(
        '[ModularSixesViewer] Moving to previous six, index:',
        prevIndex
      ); // Updated log
      setCurrentIndex(prevIndex);
      setProgress(0);
      setIsPaused(false);
      setShowCommentInput(false);

      scrollViewRef.current?.scrollTo({
        y: SCREEN_HEIGHT * prevIndex,
        animated: true,
      });
    } else {
      console.log('[ModularSixesViewer] Beginning of sixes, navigating back.'); // Updated log
      navigation.goBack();
      // navigation.navigate('Home', { refresh: true }); // Alternative
    }
  }, [userSixes, currentIndex, navigation]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = event.nativeEvent.contentOffset.y;
      const newIndex = Math.round(offsetY / SCREEN_HEIGHT);

      if (
        newIndex !== currentIndex &&
        newIndex >= 0 &&
        newIndex < (userSixes?.sixes.length || 0)
      ) {
        // Check userSixes.sixes
        console.log('[ModularSixesViewer] Scrolled to index:', newIndex); // Updated log
        setCurrentIndex(newIndex);
        setProgress(0);
        setShowCommentInput(false);

        // Mark six as viewed (if applicable)
        try {
          if (userSixes?.sixes[newIndex]?._id) {
            // Use userSixes.sixes
            console.log(
              '[ModularSixesViewer] Marking scrolled six as viewed:',
              userSixes.sixes[newIndex]._id
            ); // Updated log
            sixesService.viewSix(userSixes.sixes[newIndex]._id); // Use sixesService
          }
        } catch (error) {
          console.error('Error marking six as viewed:', error); // Updated log
        }
      }
    },
    [currentIndex, userSixes?.sixes]
  ); // Use userSixes.sixes

  // Renamed from handleStoryUpdate
  const handleSixUpdate = useCallback(
    (updatedSix: Six | null) => {
      // Allow null
      if (!updatedSix) return; // Don't update if null
      console.log(
        '[ModularSixesViewer] handleSixUpdate called for six:',
        updatedSix._id,
        'Data:',
        JSON.stringify(updatedSix)
      );
      if (!userSixes) return;

      setUserSixes((prev) => {
        if (!prev) return null;

        // Create a new sixes array with the updated six
        const updatedSixesArray = prev.sixes.map(
          (
            six: Six // Add type Six
          ) => (six._id === updatedSix._id ? { ...updatedSix } : six)
        );

        // Return a completely new userSixes object
        return {
          ...prev,
          sixes: updatedSixesArray, // Use the new sixes array
        };
      });
    },
    [userSixes]
  );

  // Handle liking a six
  const handleLike = useCallback(
    async (sixId: string) => {
      if (!userSixes || !user) return;

      const sixIndex = userSixes.sixes.findIndex((s: Six) => s._id === sixId); // Add type Six
      if (sixIndex === -1) return;

      const sixToUpdate = userSixes.sixes[sixIndex];
      if (!sixToUpdate) {
        console.error(
          `[ModularSixesViewer] Six with id ${sixId} not found in current state.`
        ); // Updated log
        return;
      }
      const newLikedState = !sixToUpdate.liked;

      console.log(
        `[ModularSixesViewer] Attempting to ${newLikedState ? 'like' : 'unlike'} six: ${sixId}`
      ); // Updated log

      // Optimistic UI Update
      setUserSixes((prev) => {
        // Update userSixes state
        if (!prev) return null;
        const updatedSixes = [...prev.sixes]; // Create new sixes array
        const currentSix = updatedSixes[sixIndex];
        if (currentSix) {
          updatedSixes[sixIndex] = {
            ...currentSix,
            liked: newLikedState,
            likesCount: newLikedState
              ? (currentSix.likesCount || 0) + 1
              : Math.max(0, (currentSix.likesCount || 0) - 1),
          };
        }
        return { ...prev, sixes: updatedSixes }; // Return new userSixes object
      });

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      // Persist like state locally for sixes
      try {
        const likedSixesJson =
          (await AsyncStorage.getItem('likedSixes')) || '{}'; // Use 'likedSixes' key
        const likedSixes = JSON.parse(likedSixesJson);
        if (newLikedState) {
          likedSixes[sixId] = true;
        } else {
          delete likedSixes[sixId];
        }
        await AsyncStorage.setItem('likedSixes', JSON.stringify(likedSixes)); // Use 'likedSixes' key
      } catch (storageError) {
        console.error('Failed to save six like state locally:', storageError); // Updated log
      }

      // Call API using sixesService
      try {
        console.log(`[ModularSixesViewer] Calling sixesService.likeSix API...`); // Updated log
        const serverUpdatedSix = await sixesService.likeSix(sixId);
        console.log(
          `[ModularSixesViewer] sixesService.likeSix returned:`,
          JSON.stringify(serverUpdatedSix)
        );

        // Update state with confirmed data from server, only if not null
        if (serverUpdatedSix) {
          setUserSixes((prev) => {
            if (!prev) return null;
            const finalUpdatedSixes = prev.sixes.map(
              (
                six: Six // Add type Six
              ) =>
                six._id === sixId
                  ? {
                      ...six, // Keep optimistic liked state? Or use serverUpdatedSix.liked?
                      liked: serverUpdatedSix.liked, // Use server's state
                      likesCount: serverUpdatedSix.likesCount,
                      likes: serverUpdatedSix.likes || [],
                    }
                  : six
            );
            return { ...prev, sixes: finalUpdatedSixes };
          });
        } else {
          console.warn(
            '[ModularSixesViewer] likeSix returned null, state not updated with server data.'
          );
        } // Added closing brace for if(serverUpdatedSix)
      } catch (error) {
        console.error('Failed to like six:', error);
        // Revert optimistic UI update on error
        setUserSixes((prev) => {
          if (!prev) return null;
          const revertedSixes = [...prev.sixes];
          const sixIndexToRevert = revertedSixes.findIndex(
            (s: Six) => s._id === sixId
          );
          if (sixIndexToRevert !== -1) {
            const currentSix = revertedSixes[sixIndexToRevert];
            // Ensure currentSix is not undefined before spreading
            if (currentSix) {
              revertedSixes[sixIndexToRevert] = {
                ...currentSix, // Spread the original six object first
                liked: !newLikedState, // Then overwrite liked status
                likesCount: !newLikedState
                  ? (currentSix.likesCount || 0) + 1 // Revert count increment
                  : Math.max(0, (currentSix.likesCount || 0) - 1), // Revert count decrement
              };
            }
          }
          return { ...prev, sixes: revertedSixes };
        });
        // Revert local storage change for sixes
        try {
          const likedSixesJson =
            (await AsyncStorage.getItem('likedSixes')) || '{}'; // Use 'likedSixes' key
          const likedSixes = JSON.parse(likedSixesJson);
          if (!newLikedState) {
            likedSixes[sixId] = true;
          } else {
            delete likedSixes[sixId];
          }
          await AsyncStorage.setItem('likedSixes', JSON.stringify(likedSixes)); // Use 'likedSixes' key
        } catch (storageError) {
          console.error(
            'Failed to revert six like state locally:',
            storageError
          ); // Updated log
        }
        Alert.alert('Error', 'Failed to update like status.');
      }
    },
    [userSixes, user, handleSixUpdate]
  ); // Use userSixes and handleSixUpdate

  const togglePause = useCallback(() => {
    console.log('[ModularSixesViewer] togglePause called'); // Updated log
    setIsPaused((prev) => !prev);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const handleOpenComments = useCallback(() => {
    setShowCommentInput(true);
    setTimeout(() => {
      commentInputRef.current?.focus();
    }, 100);
  }, []);

  // Function to handle comment submission for sixes
  const handleCommentSubmit = async () => {
    const currentSixForComment = userSixes?.sixes[currentIndex]; // Get current six
    if (!commentText.trim() || !currentSixForComment?._id || !user?.id) return;

    const sixId = currentSixForComment._id; // Use sixId
    const content = commentText.trim();

    console.log(`Submitting comment "${content}" for six ${sixId}`); // Updated log
    setCommentText('');
    Keyboard.dismiss();
    setShowCommentInput(false);

    try {
      console.log(`Calling sixesService.commentOnSix for six ${sixId}`); // Use correct method name
      const updatedSix = await sixesService.commentOnSix(sixId, content); // Use correct method name
      console.log('Comment added successfully, updating six state.');
      handleSixUpdate(updatedSix); // Pass potentially null value
    } catch (error) {
      console.error('Error submitting comment:', error);
      Alert.alert('Error', 'Failed to submit comment.');
    }
  };

  // --- REMOVED Simplified Loading State Return ---

  // --- Check for data after loading ---
  // This check should now handle the initial loading state as well
  if (isLoading || !userSixes || !userSixes.sixes[currentIndex]) {
    // Handle case where data isn't ready after loading (e.g., return null or an error message)
    console.warn('[ModularSixesViewer] Data not ready after loading state.');
    return null; // Or some placeholder/error component
  }

  const currentSix = userSixes.sixes[currentIndex]; // Get current six

  // --- Define Inline SixHeader ---
  const SixHeader: React.FC<{ six: Six; user: SimplifiedUser | null }> = ({
    six,
    user,
  }) => {
    if (!six || !user) return;
    return (
      <View style={styles.inlineHeader}>
        <ProfileAvatar
          username={user.username || 'Unknown'}
          profilePicture={user.profilePicture || null}
          size={28}
          containerStyle={{ marginRight: 8 }}
        />
        <View>
          <Text style={styles.inlineUsername}>
            {user.username || 'Unknown'}
          </Text>
          <Text style={styles.inlineTimestamp}>
            {/* Explicitly cast to string just in case */}
            {String(
              six.createdAt
                ? formatDistanceToNow(new Date(six.createdAt), {
                    addSuffix: true,
                  })
                : ''
            )}
          </Text>
        </View>
        <View style={{ flex: 1 }} />
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{ padding: 12 }}
        >
          <Feather name="x" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    );
  };
  // --- End Inline SixHeader ---

  // --- Define Inline SixActions ---
  const SixActions: React.FC<{
    six: Six;
    isMuted?: boolean;
    toggleMute?: () => void;
    onLike?: (sixId: string) => void;
    onCommentPress?: () => void;
  }> = ({ six, isMuted, toggleMute, onLike, onCommentPress }) => {
    return (
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.5)']}
        style={styles.inlineActionsContainer}
      >
        <View style={styles.inlineActionsContent}>
          {/* Left Action (Mute/Unmute) */}
          <TouchableOpacity
            style={styles.inlineActionButton}
            onPress={toggleMute}
          >
            <Ionicons
              name={isMuted ? 'volume-mute' : 'volume-high'}
              size={24}
              color="#FFFFFF"
            />
          </TouchableOpacity>
          {/* Right Actions */}
          <View style={styles.inlineRightActions}>
            <TouchableOpacity
              style={styles.inlineActionButton}
              onPress={() => onLike?.(six._id)}
            >
              <Ionicons
                name={six.liked ? 'heart' : 'heart-outline'}
                size={26}
                color={six.liked ? '#EF4444' : '#FFFFFF'}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.inlineActionButton}
              onPress={onCommentPress}
            >
              <Ionicons name="chatbubble-outline" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    );
  };
  // --- End Inline SixActions ---

  // Construct the prop object expected by SixHeader (if implemented)
  // const sixHeaderProps = {
  //   ...currentSix,
  //   user: userSixes.user // Note: userSixes.user might be null
  // };
  // --- BEGIN ADDED LOG ---

  // --- END ADDED LOG ---

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0} // Adjust if needed
    >
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        {/* Vertical Scrollable Six Container - Restoring */}
        <Animated.ScrollView // Using standard Animated.ScrollView for now
          ref={scrollViewRef}
          style={styles.scrollView}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          onMomentumScrollEnd={handleScroll}
          decelerationRate={0.99} // Consider adjusting if not smooth
          snapToInterval={SCREEN_HEIGHT}
          snapToAlignment="start" // Ensures snapping to the start of the item
          scrollEventThrottle={16} // Standard value for smooth scroll events
          contentContainerStyle={styles.scrollContent} // May need adjustment if content doesn't fill height
          bounces={true} // Allows bouncing past edges, standard iOS feel
          onScroll={Animated.event(
            // Attach scroll event listener
            [{ nativeEvent: { contentOffset: { y: scrollY } } }], // Extract y offset
            {
              // Configuration for the event listener
              useNativeDriver: true, // Use native driver for performance
            }
          )}
          onScrollBeginDrag={() => {
            // Handle beginning of scroll drag
            if (showCommentInput) {
              // If comment input is visible
              Keyboard.dismiss(); // Dismiss the keyboard
              setShowCommentInput(false); // Hide the comment input
            }
          }}
          keyboardShouldPersistTaps="handled" // Ensures taps inside ScrollView work as expected
        >
          {userSixes.sixes.map(
            (
              six,
              index // Map over the sixes array
            ) => (
              <React.Fragment key={six._id}>
                <View style={styles.sixContainer}>
                  {/* Media Component - SixMedia - Restoring */}
                  <SixMedia
                    six={six} // Pass the current six object
                    isActive={index === currentIndex} // Only active if it's the current index
                    isPaused={isPaused} // Pass down paused state
                    isMuted={isMuted} // Pass down muted state
                    onVideoProgress={
                      index === currentIndex ? handleVideoProgress : undefined
                    } // Only track progress for active video
                    onVideoEnd={
                      index === currentIndex ? handleSixEnd : undefined
                    } // Only handle end for active video
                    videoRef={index === currentIndex ? videoRef : undefined} // Pass ref only to active video
                    onLike={handleLike} // Pass like handler
                  />

                  {/* Touch/Gesture Handlers - Restoring */}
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

                  {/* Use Inline SixHeader */}
                  <SixHeader six={six} user={userSixes.user} />

                  {/* Use Inline SixActions */}
                  <SixActions
                    six={six} // Pass current six data
                    isMuted={isMuted} // Pass muted state
                    toggleMute={toggleMute} // Pass mute toggle handler
                    onLike={handleLike} // Pass like handler
                    onCommentPress={handleOpenComments} // Pass comment press handler
                  />
                </View>
              </React.Fragment>
            )
          )}
        </Animated.ScrollView>
        {/* End Restored ScrollView */}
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
  sixContainer: {
    // Renamed style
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
  // Ensure duplicate styles are removed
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
  // Ensuring only one definition for prevArea, centerArea, nextArea remains
  prevArea: {
    flex: 1,
    height: '100%',
  },
  centerArea: {
    // Keep this definition
    flex: 2,
    height: '100%',
  },
  nextArea: {
    // Keep this definition
    flex: 1,
    height: '100%',
  },
  // Removed duplicate style definitions below if they existed from previous merge

  // --- Inline Header Styles ---
  inlineHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop:
      (Platform.OS === 'ios'
        ? StatusBar.currentHeight || 0
        : StatusBar.currentHeight || 0) + 15, // Adjust padding & provide fallback
    paddingHorizontal: 16,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
    // backgroundColor: 'rgba(0,0,0,0.2)', // Optional subtle background
  },
  inlineUsername: {
    fontFamily: 'Roobert-Medium',
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  inlineTimestamp: {
    fontFamily: 'Roobert-Medium',
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.7,
  },
  // --- Inline Actions Styles ---
  inlineActionsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 32, // Adjust as needed for safe area
    paddingTop: 60, // Gradient height
    zIndex: 5,
  },
  inlineActionsContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  inlineRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  inlineActionButton: {
    padding: 8,
  },
});

export default ModularSixesViewer;

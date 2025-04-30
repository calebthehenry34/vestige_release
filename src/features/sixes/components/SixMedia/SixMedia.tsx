import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
  Text, // Import Text component
} from 'react-native';
import { Video, AVPlaybackStatus, ResizeMode } from 'expo-av';
import { Six } from '../../../../types/six';
import { TapGestureHandler, State } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface SixMediaProps {
  // Renamed from StoryMediaProps
  six: Six; // Changed from story: Story to six: Six
  isActive: boolean;
  isPaused: boolean;
  onVideoProgress?: (progress: number) => void;
  onVideoEnd?: () => void;
  videoRef?: React.RefObject<Video>;
  isMuted?: boolean; // Add isMuted prop
  onLike?: (sixId: string) => void; // Changed storyId to sixId
}

const SixMedia: React.FC<SixMediaProps> = ({
  // Renamed from StoryMedia
  six, // Changed from story
  isActive,
  isPaused,
  onVideoProgress,
  onVideoEnd,
  videoRef,
  isMuted,
  onLike,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [mediaError, setMediaError] = useState<string | null>(null);

  // Log the incoming story object structure for debugging
  // console.log('[SixMedia] Received six prop structure:', six ? Object.keys(six) : 'null');

  // Use the direct videoUrl from the Six type
  const mediaUrl = six?.videoUrl || ''; // Changed from using getMediaUrl(six.media)

  // Log the derived mediaUrl
  console.log('[SixMedia] Using mediaUrl:', mediaUrl); // Updated log message

  useEffect(() => {
    // Log when mediaUrl changes or component mounts
    // console.log('[SixMedia] useEffect - mediaUrl:', mediaUrl);
    if (!mediaUrl) {
      console.error(
        '[SixMedia] useEffect detected media URL is empty or invalid.'
      ); // Changed component name
      setMediaError('Media URL not available');
      setIsLoading(false);
    } else {
      setMediaError(null); // Reset error if URL becomes valid
      setIsLoading(true); // Reset loading state when URL changes
    }
  }, [mediaUrl]); // Depend only on mediaUrl

  const handleVideoStatus = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) {
      if (status.error) {
        console.error('[SixMedia] Video loading error:', status.error); // Added component name
        setMediaError(`Failed to load video: ${status.error}`);
        setIsLoading(false);
      }
      return;
    }

    if (status.isLoaded) {
      if (isLoading) {
        setIsLoading(false);
      }

      // Check if video exceeds 6 seconds
      if (status.positionMillis > 6000) {
        console.log('[SixMedia] Video exceeded 6 seconds, stopping.');
        videoRef?.current?.stopAsync(); // Stop the video
        if (onVideoEnd) {
          onVideoEnd(); // Trigger the end callback
        }
        return; // Don't process further status updates for this cycle
      }

      // Calculate progress based on 6 seconds max duration
      if (onVideoProgress && status.positionMillis && status.durationMillis) {
        // Use actual duration for calculation unless it's longer than 6s
        const effectiveDuration = Math.min(status.durationMillis, 6000);
        const progress = (status.positionMillis / effectiveDuration) * 100;
        onVideoProgress(Math.min(progress, 100)); // Cap progress at 100
      }

      // Handle natural video end (if shorter than 6s)
      if (status.didJustFinish && onVideoEnd) {
        console.log('[SixMedia] Video finished naturally.');
        onVideoEnd();
      }
    }
  };

  const onDoubleTap = useCallback(
    (event: any) => {
      if (event.nativeEvent.state === State.ACTIVE) {
        if (onLike && six?._id) {
          // Changed story to six
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onLike(six._id); // Changed story._id to six._id
        }
      }
    },
    [onLike, six?._id]
  ); // Changed story to six

  if (mediaError) {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: '#222',
            justifyContent: 'center',
            alignItems: 'center',
          },
        ]}
      >
        <Text style={{ color: 'white', marginBottom: 10 }}>
          Error loading media
        </Text>
        <Text style={{ color: 'grey', fontSize: 12 }}>{mediaError}</Text>
      </View>
    );
  }

  const renderMediaContent = () => {
    if (!mediaUrl) {
      // Render placeholder or error if URL is still invalid after useEffect check
      return (
        <View
          style={[
            styles.container,
            {
              backgroundColor: '#111',
              justifyContent: 'center',
              alignItems: 'center',
            },
          ]}
        >
          <Text style={{ color: 'grey' }}>Media not available</Text>
        </View>
      );
    }

    // Sixes are always video, so no need to check type
    return (
      <Video
        ref={videoRef}
        source={{ uri: mediaUrl }}
        style={[styles.media, { opacity: !isLoading ? 1 : 0 }]}
        resizeMode={ResizeMode.COVER} // Keep COVER for full screen
        shouldPlay={isActive && !isPaused}
        isMuted={isMuted} // Pass isMuted prop here
        isLooping={false} // Sixes don't loop
        onPlaybackStatusUpdate={handleVideoStatus}
        onLoadStart={() => {
          setIsLoading(true);
          setMediaError(null);
        }}
        onError={(error) => {
          console.error('[SixMedia] Video error:', error);
          setMediaError(`Failed to play video: ${error}`);
          setIsLoading(false);
        }}
        onLoad={() => {
          if (isLoading) setIsLoading(false);
        }}
        progressUpdateIntervalMillis={100} // More frequent updates for smoother progress bar
      />
    );
    // Removed the 'else' block that handled non-video types
  };

  return (
    <TapGestureHandler onHandlerStateChange={onDoubleTap} numberOfTaps={2}>
      <View style={styles.container}>
        {renderMediaContent()}
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFFFFF" />
          </View>
        )}
      </View>
    </TapGestureHandler>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  media: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
});

export default SixMedia; // Renamed export

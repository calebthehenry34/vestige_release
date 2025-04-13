import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Image,
  ActivityIndicator,
  Dimensions,
  Text, // Import Text component
} from 'react-native';
import { Video, AVPlaybackStatus, ResizeMode } from 'expo-av';
import { Story } from '../../../../types/story';
import { TapGestureHandler, State } from 'react-native-gesture-handler'; // Import gesture handler components
import * as Haptics from 'expo-haptics'; // Import haptics
import { getMediaUrl } from '../../../../utils/imageUtils'; // Import getMediaUrl

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface StoryMediaProps {
  story: Story;
  isActive: boolean;
  isPaused: boolean;
  onVideoProgress?: (progress: number) => void;
  onVideoEnd?: () => void;
  videoRef?: React.RefObject<Video>;
  isMuted?: boolean; // Add isMuted prop
  onLike?: (storyId: string) => void; // Keep onLike prop
}

const StoryMedia: React.FC<StoryMediaProps> = ({
  story,
  isActive,
  isPaused,
  onVideoProgress,
  onVideoEnd,
  videoRef,
  isMuted, // Destructure isMuted
  onLike,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [mediaError, setMediaError] = useState<string | null>(null);

  // Log the incoming story object structure for debugging
  // console.log('[StoryMedia] Received story prop structure:', story ? Object.keys(story) : 'null');

  // Log the media object specifically before calling getMediaUrl
  console.log('[StoryMedia] Calling getMediaUrl with media object:', JSON.stringify(story?.media, null, 2));
  // Use getMediaUrl to handle potential variants and ensure correct URL format
  const mediaUrl = story?.media ? getMediaUrl(story.media) : '';

  // Log the derived mediaUrl
  console.log('[StoryMedia] Derived mediaUrl:', mediaUrl);

  useEffect(() => {
    // Log when mediaUrl changes or component mounts
    // console.log('[StoryMedia] useEffect - mediaUrl:', mediaUrl);
    if (!mediaUrl) {
      console.error('[StoryMedia] useEffect detected media URL is empty or invalid.');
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
        console.error('Video loading error:', status.error);
        setMediaError(`Failed to load video: ${status.error}`);
        setIsLoading(false);
      }
      return;
    }

    if (status.isLoaded) {
      if (isLoading) {
         setIsLoading(false);
      }
      if (onVideoProgress && status.positionMillis && status.durationMillis) {
        const progress = (status.positionMillis / status.durationMillis) * 100;
        onVideoProgress(progress);
      }
      if (status.didJustFinish && onVideoEnd) {
        onVideoEnd();
      }
    }
  };

  const onDoubleTap = useCallback((event: any) => {
    if (event.nativeEvent.state === State.ACTIVE) {
      if (onLike && story?._id) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onLike(story._id);
      }
    }
  }, [onLike, story?._id]);

  if (mediaError) {
    return (
      <View style={[styles.container, { backgroundColor: '#222', justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: 'white', marginBottom: 10 }}>Error loading media</Text>
        <Text style={{ color: 'grey', fontSize: 12 }}>{mediaError}</Text>
      </View>
    );
  }

  const renderMediaContent = () => {
    if (!mediaUrl) {
       // Render placeholder or error if URL is still invalid after useEffect check
       return (
         <View style={[styles.container, { backgroundColor: '#111', justifyContent: 'center', alignItems: 'center' }]}>
           <Text style={{ color: 'grey' }}>Media not available</Text>
         </View>
       );
    }

    if (story.media.type === 'video') {
      return (
        <Video
          ref={videoRef}
          source={{ uri: mediaUrl }}
          style={[styles.media, { opacity: !isLoading ? 1 : 0 }]}
          resizeMode={ResizeMode.COVER}
          shouldPlay={isActive && !isPaused}
          isMuted={isMuted} // Pass isMuted prop here
          isLooping={false}
          onPlaybackStatusUpdate={handleVideoStatus}
          onLoadStart={() => { setIsLoading(true); setMediaError(null); }}
          onError={(error) => { console.error('Video error:', error); setMediaError(`Failed to play video: ${error}`); setIsLoading(false); }}
          onLoad={() => { if (isLoading) setIsLoading(false); }}
        />
      );
    } else {
      return (
        <Image
          source={{ uri: mediaUrl }}
          style={styles.media}
          resizeMode="cover"
          onLoadStart={() => { setIsLoading(true); setMediaError(null); }}
          onLoad={() => setIsLoading(false)}
          onError={(error) => { console.error('[StoryMedia] Image error:', error.nativeEvent.error); setMediaError('Failed to load image'); setIsLoading(false); }}
        />
      );
    }
  };

  return (
    <TapGestureHandler
      onHandlerStateChange={onDoubleTap}
      numberOfTaps={2}
    >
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

export default StoryMedia;

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  TouchableWithoutFeedback,
} from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Feather } from '@expo/vector-icons';
import { getMediaUrl } from '../../utils/imageUtils';
import { LinearGradient } from 'expo-linear-gradient';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SixesVideoPlayerProps {
  uri: string;
  onVideoEnd?: () => void;
  autoPlay?: boolean;
  poster?: string;
  username?: string;
  caption?: string;
  onUserPress?: () => void;
}

const SixesVideoPlayer: React.FC<SixesVideoPlayerProps> = ({
  uri,
  onVideoEnd,
  autoPlay = true,
  poster,
  username,
  caption,
  onUserPress,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const player = useVideoPlayer(getMediaUrl(uri));
  
  useEffect(() => {
    if (!player) return;
    
    player.muted = false;
    player.loop = true;
    
    const loadingSubscription = player.addListener('statusChange', (event) => {
      if (event.status === 'readyToPlay') {
        setIsLoading(false);
        if (autoPlay) {
          player.play();
          setIsPlaying(true);
        }
      } else if (event.status === 'error') {
        setError('Failed to load video');
        setIsLoading(false);
      }
    });
    
    // Listen for playback progress to detect when video ends
    const completionSubscription = player.addListener('timeUpdate', (event) => {
      // Check if we're at the end of the video
      if (player.duration && event.currentTime >= player.duration - 0.1) {
        onVideoEnd?.();
      }
    });
    
    return () => {
      loadingSubscription.remove();
      completionSubscription.remove();
      player.pause();
    };
  }, [player, autoPlay, onVideoEnd]);
  
  const togglePlayback = () => {
    if (!player) return;
    
    if (isPlaying) {
      player.pause();
    } else {
      player.play();
    }
    
    setIsPlaying(!isPlaying);
  };
  
  return (
    <View style={styles.container}>
      <TouchableWithoutFeedback onPress={togglePlayback}>
        <View style={styles.videoContainer}>
          {isLoading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#FFFFFF" />
            </View>
          )}
          
          {error && (
            <View style={styles.errorContainer}>
              <Feather name="alert-circle" size={32} color="#FFFFFF" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
          
          <VideoView
            player={player}
            style={styles.video}
            contentFit="cover"
          />
          
          {!isPlaying && !isLoading && (
            <View style={styles.playButtonContainer}>
              <TouchableOpacity
                style={styles.playButton}
                onPress={togglePlayback}
              >
                <Feather name="play" size={40} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          )}
          
          {/* User info overlay at bottom */}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)']}
            style={styles.userInfoContainer}
          >
            <TouchableOpacity 
              onPress={onUserPress}
              style={styles.usernameContainer}
            >
              <Text style={styles.username}>@{username || 'username'}</Text>
            </TouchableOpacity>
            
            {caption && (
              <Text style={styles.caption} numberOfLines={2}>
                {caption}
              </Text>
            )}
          </LinearGradient>
        </View>
      </TouchableWithoutFeedback>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  videoContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  video: {
    width: SCREEN_WIDTH,
    height: '100%',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 10,
  },
  errorContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    zIndex: 10,
    gap: 12,
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
  },
  playButtonContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    zIndex: 5,
  },
  playButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userInfoContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingBottom: 32,
    zIndex: 20,
  },
  usernameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  username: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  caption: {
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.9,
  },
});

export default SixesVideoPlayer;

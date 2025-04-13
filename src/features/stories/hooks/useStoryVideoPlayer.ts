import { useEffect, useRef, useState } from 'react';
import { Video, AVPlaybackStatus } from 'expo-av';

export const useStoryVideoPlayer = (
  mediaUrl: string,
  isPaused: boolean,
  onProgress: (progress: number) => void,
  onEnd: () => void
) => {
  const [isReady, setIsReady] = useState(false);
  const videoRef = useRef<Video>(null);
  const isActive = useRef(true);
  const retryTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    isActive.current = true;
    return () => {
      isActive.current = false;
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!mediaUrl) return;

    const loadVideo = async (retryCount = 0) => {
      try {
        if (!videoRef.current || !isActive.current) {
          console.log('Video ref not ready or component inactive');
          return;
        }

        // Unload any existing video first
        try {
          await videoRef.current.unloadAsync();
        } catch (unloadError) {
          console.log('Error unloading previous video:', unloadError);
        }

        // Fix double S3 URL issue and use CloudFront
        let finalUrl = mediaUrl;
        try {
          // First decode the URL to handle any encoding
          const decodedUrl = decodeURIComponent(mediaUrl);
          
          // Extract the actual video path
          const match = decodedUrl.match(/https:\/\/vestige\.s3\.us-east-2\.amazonaws\.com\/(stories\/videos\/[^?]+)/);
          if (match) {
            const videoPath = match[1];
            // Use CloudFront domain instead of S3
            finalUrl = `https://d39l3zp79tl0pd.cloudfront.net/${videoPath}`;
            console.log('Using CloudFront URL:', finalUrl);
          } else {
            console.error('Could not extract video path from URL');
            return;
          }

          // Load the video
          await videoRef.current.loadAsync(
            { uri: finalUrl },
            { shouldPlay: !isPaused },
            true // isMuted
          );
          console.log('Video loaded successfully');
          setIsReady(true);
        } catch (loadError: any) {
          console.error('Error loading video:', {
            error: loadError,
            code: loadError.code,
            message: loadError.message,
            originalUrl: mediaUrl,
            processedUrl: finalUrl
          });

          // Handle NSURLErrorDomain error
          if ((loadError.code === -1100 || loadError.code === -1102) && retryCount < 3) {
            const delay = Math.min(1000 * Math.pow(2, retryCount), 5000);
            console.log(`Retrying video load in ${delay}ms (attempt ${retryCount + 1})`);
            retryTimeoutRef.current = setTimeout(() => {
              if (isActive.current) {
                loadVideo(retryCount + 1);
              }
            }, delay);
          } else {
            console.error('Failed to load video after retries');
            // Skip to next story on unrecoverable error
            onEnd();
          }
        }
      } catch (error) {
        console.error('Unexpected error in video loading:', error);
        onEnd();
      }
    };

    loadVideo(0);

    return () => {
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
      if (videoRef.current) {
        try {
          videoRef.current.unloadAsync();
        } catch (error) {
          console.log('Error unloading video:', error);
        }
      }
      setIsReady(false);
    };
  }, [mediaUrl, isPaused, onEnd]);

  useEffect(() => {
    if (!videoRef.current || !isReady) return;

    const updatePlaybackStatus = async () => {
      try {
        if (isPaused) {
          await videoRef.current?.pauseAsync();
          console.log('Video paused');
        } else {
          await videoRef.current?.playAsync();
          console.log('Video playing');
        }
      } catch (error) {
        console.error('Error updating video playback:', error);
        // Skip to next story on unrecoverable playback error
        onEnd();
      }
    };

    updatePlaybackStatus();
  }, [isPaused, isReady, onEnd]);

  const handlePlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (!status.isLoaded || !isActive.current) return;

    try {
      const progress = (status.positionMillis / status.durationMillis!) * 100;
      onProgress(progress);

      if (status.didJustFinish) {
        console.log('Video finished, moving to next story');
        onEnd();
      }
    } catch (error) {
      console.error('Error in playback status update:', error);
      onEnd();
    }
  };

  return {
    player: videoRef,
    isReady,
    onPlaybackStatusUpdate: handlePlaybackStatusUpdate
  };
};

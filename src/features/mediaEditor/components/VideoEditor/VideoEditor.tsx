import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  ScrollView,
  Dimensions,
  PanResponder,
  Animated,
  Platform,
} from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import Icon from 'react-native-vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import TextEditor from './TextEditor';
import StickerPicker from './StickerPicker';
import DraggableOverlay from './DraggableOverlay';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const THUMBNAIL_WIDTH = 60;
const TRIM_HANDLE_WIDTH = 20;
const MIN_TRIM_DURATION = 1; // 1 second
const MAX_TRIM_DURATION = 60; // 60 seconds

interface VideoEditorProps {
  uri: string;
  onSave: (options: {
    uri: string;
    trimStart: number;
    trimEnd: number;
    text: Array<{
      content: string;
      position: { x: number; y: number };
      style?: {
        fontSize?: number;
        color?: string;
        fontFamily?: string;
      };
    }>;
    stickers: Array<{
      type: 'gif' | 'emoji';
      uri?: string;
      code?: string;
      position: { x: number; y: number };
      scale?: number;
    }>;
  }) => void;
  onCancel: () => void;
}

const VideoEditor: React.FC<VideoEditorProps> = ({ uri, onSave, onCancel }) => {
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedTool, setSelectedTool] = useState<'trim' | 'text' | 'stickers' | null>(null);
  const [text, setText] = useState<Array<{
    id: string;
    content: string;
    position: { x: number; y: number };
    style?: { fontSize?: number; color?: string; fontFamily?: string };
  }>>([]);
  const [stickers, setStickers] = useState<Array<{
    id: string;
    type: 'gif' | 'emoji';
    uri?: string;
    code?: string;
    position: { x: number; y: number };
    scale: number;
  }>>([]);

  const processedUri = Platform.OS === 'ios' ? uri.replace('file://', '') : uri;
  const player = useVideoPlayer(processedUri);
  const scrollViewRef = useRef<ScrollView & { contentOffset?: { x: number; y: number } }>(null);
  const trimStartAnim = useRef(new Animated.Value(0)).current;
  const trimEndAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let isMounted = true;
    let cleanupFn: (() => void) | undefined;

    const initializePlayer = () => {
      try {
        player.loop = true;
        player.muted = false;

        const subscription = player.addListener('statusChange', (event) => {
          if (!isMounted) return;

          if (event.status === 'readyToPlay') {
            const videoDuration = player.duration;
            setDuration(videoDuration);
            setTrimStart(0);
            setTrimEnd(Math.min(60, videoDuration));
            player.play();
            setIsPlaying(true);
          }
        });

        const timeSubscription = player.addListener('timeUpdate', (event) => {
          if (!isMounted) return;
          setCurrentTime(event.currentTime);

          // Loop within trim points
          if (event.currentTime >= trimEnd) {
            player.currentTime = trimStart;
          }
        });

        cleanupFn = () => {
          subscription.remove();
          timeSubscription.remove();
          try {
            player.pause();
          } catch (error) {
            console.warn('Failed to pause video during cleanup:', error);
          }
        };
      } catch (error) {
        console.error('Failed to initialize video player:', error);
      }
    };

    initializePlayer();

    return () => {
      isMounted = false;
      cleanupFn?.();
    };
  }, [player]);

  const createTrimPanResponder = (isStart: boolean) => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        try {
          player.pause();
          setIsPlaying(false);
        } catch (error) {
          console.warn('Failed to pause on trim start:', error);
        }
      },
      onPanResponderMove: (_, gestureState) => {
        const scrollOffset = (scrollViewRef.current as any)?.contentOffset?.x || 0;
        const position = (gestureState.moveX + scrollOffset) / THUMBNAIL_WIDTH;
        const newTime = position * (duration / (duration / 2));

        if (isStart) {
          const newStart = Math.max(0, Math.min(newTime, trimEnd - MIN_TRIM_DURATION));
          setTrimStart(newStart);
          Animated.spring(trimStartAnim, {
            toValue: newStart * (THUMBNAIL_WIDTH / (duration / 2)),
            useNativeDriver: false,
          }).start();
        } else {
          const newEnd = Math.min(duration, Math.max(newTime, trimStart + MIN_TRIM_DURATION));
          setTrimEnd(newEnd);
          Animated.spring(trimEndAnim, {
            toValue: newEnd * (THUMBNAIL_WIDTH / (duration / 2)),
            useNativeDriver: false,
          }).start();
        }
      },
      onPanResponderRelease: () => {
        try {
          player.currentTime = trimStart;
          player.play();
          setIsPlaying(true);
        } catch (error) {
          console.warn('Failed to resume after trim:', error);
        }
      },
    });
  };

  const startHandlePanResponder = useRef(createTrimPanResponder(true)).current;
  const endHandlePanResponder = useRef(createTrimPanResponder(false)).current;

  const handleSave = () => {
    onSave({
      uri,
      trimStart,
      trimEnd,
      text: text.map(({ content, position, style }) => ({ content, position, style })),
      stickers: stickers.map(({ type, uri, code, position, scale }) => ({
        type,
        uri,
        code,
        position,
        scale,
      })),
    });
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onCancel} style={styles.headerButton}>
          <Icon name="close" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTools}>
          <TouchableOpacity
            style={[styles.toolButton, selectedTool === 'text' && styles.toolButtonActive]}
            onPress={() => setSelectedTool(selectedTool === 'text' ? null : 'text')}
          >
            <Icon name="text" size={24} color={selectedTool === 'text' ? "#000000" : "#FFFFFF"} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toolButton, selectedTool === 'stickers' && styles.toolButtonActive]}
            onPress={() => setSelectedTool(selectedTool === 'stickers' ? null : 'stickers')}
          >
            <Icon name="happy" size={24} color={selectedTool === 'stickers' ? "#000000" : "#FFFFFF"} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toolButton, selectedTool === 'trim' && styles.toolButtonActive]}
            onPress={() => setSelectedTool(selectedTool === 'trim' ? null : 'trim')}
          >
            <Icon name="cut" size={24} color={selectedTool === 'trim' ? "#000000" : "#FFFFFF"} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={handleSave} style={styles.headerButton}>
          <Icon name="checkmark" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        activeOpacity={1}
        style={styles.videoContainer}
        onPress={() => {
          try {
            if (isPlaying) {
              player.pause();
            } else {
              player.play();
            }
            setIsPlaying(!isPlaying);
          } catch (error) {
            console.warn('Failed to toggle playback:', error);
          }
        }}
      >
        <VideoView
          player={player}
          style={styles.video}
          contentFit="cover"
        />

        {/* Render active text and stickers */}
        {text.map((item) => (
          <DraggableOverlay
            key={item.id}
            id={item.id}
            position={item.position}
            onMove={(id, newPosition) => {
              setText(text.map((t) =>
                t.id === id ? { ...t, position: newPosition } : t
              ));
            }}
            onDelete={(id) => {
              setText(text.filter((t) => t.id !== id));
            }}
          >
            <Text
              style={[
                styles.overlayText,
                item.style && {
                  fontSize: item.style.fontSize,
                  color: item.style.color,
                  fontFamily: item.style.fontFamily,
                },
              ]}
            >
              {item.content}
            </Text>
          </DraggableOverlay>
        ))}

        {stickers.map((item) => (
          <DraggableOverlay
            key={item.id}
            id={item.id}
            position={item.position}
            onMove={(id, newPosition) => {
              setStickers(stickers.map((s) =>
                s.id === id ? { ...s, position: newPosition } : s
              ));
            }}
            onDelete={(id) => {
              setStickers(stickers.filter((s) => s.id !== id));
            }}
          >
            <Text style={[styles.overlayEmoji, { transform: [{ scale: item.scale }] }]}>
              {item.code}
            </Text>
          </DraggableOverlay>
        ))}
      </TouchableOpacity>

      {selectedTool === 'trim' && (
        <BlurView intensity={80} style={styles.trimmerContainer}>
          <ScrollView
            ref={scrollViewRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.thumbnailScroller}
          >
            {/* TODO: Add video frame thumbnails */}
            <View style={[styles.thumbnailContainer, { width: THUMBNAIL_WIDTH * (duration / 2) }]}>
              <Animated.View
                style={[
                  styles.trimWindow,
                  {
                    left: trimStartAnim,
                    width: Animated.subtract(trimEndAnim, trimStartAnim),
                  },
                ]}
              />
              <View
                {...startHandlePanResponder.panHandlers}
                style={[styles.trimHandle, { left: trimStartAnim }]}
              />
              <View
                {...endHandlePanResponder.panHandlers}
                style={[styles.trimHandle, { left: trimEndAnim }]}
              />
            </View>
          </ScrollView>
          <Text style={styles.trimmerText}>
            {Math.round(trimEnd - trimStart)}s selected
          </Text>
        </BlurView>
      )}

      {selectedTool === 'text' && (
        <TextEditor
          onAdd={(newText) => {
            setText([
              ...text,
              {
                id: `text-${Date.now()}`,
                ...newText,
              },
            ]);
            setSelectedTool(null);
          }}
          onCancel={() => setSelectedTool(null)}
        />
      )}

      {selectedTool === 'stickers' && (
        <StickerPicker
          onAdd={(newSticker) => {
            setStickers([
              ...stickers,
              {
                id: `sticker-${Date.now()}`,
                ...newSticker,
              },
            ]);
            setSelectedTool(null);
          }}
          onCancel={() => setSelectedTool(null)}
        />
      )}
    </GestureHandlerRootView>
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
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  headerButton: {
    padding: 8,
  },
  headerTools: {
    flexDirection: 'row',
    gap: 16,
  },
  toolButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  toolButtonActive: {
    backgroundColor: '#FFFFFF',
  },
  videoContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  video: {
    flex: 1,
  },
  trimmerContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  thumbnailScroller: {
    height: 60,
  },
  thumbnailContainer: {
    height: 60,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 4,
  },
  trimWindow: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  trimHandle: {
    position: 'absolute',
    top: 0,
    width: TRIM_HANDLE_WIDTH,
    height: 60,
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
  },
  trimmerText: {
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 10,
    fontSize: 16,
  },
  overlayText: {
    color: '#FFFFFF',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  overlayEmoji: {
    fontSize: 40,
  },
});

export default VideoEditor;

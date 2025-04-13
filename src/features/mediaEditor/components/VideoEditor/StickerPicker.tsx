import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Text,
  Platform,
  Dimensions,
  PanResponder,
} from 'react-native';
import { BlurView } from 'expo-blur';
import Icon from 'react-native-vector-icons/Ionicons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface StickerPickerProps {
  onAdd: (sticker: {
    type: 'gif' | 'emoji';
    uri?: string;
    code?: string;
    position: { x: number; y: number };
    scale: number;
  }) => void;
  onCancel: () => void;
}

const EMOJI_LIST = [
  '😀', '😂', '🥰', '😎', '🤩', '🔥', '💯', '❤️', '✨', '🎉',
  '👍', '🙌', '👏', '🎵', '💃', '🕺', '🌟', '💫', '💥', '💪'
];

const StickerPicker: React.FC<StickerPickerProps> = ({ onAdd, onCancel }) => {
  const [selectedEmoji, setSelectedEmoji] = useState<string | null>(null);
  const [position, setPosition] = useState({ x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2 });
  const [scale, setScale] = useState(1);

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gestureState) => {
      setPosition({
        x: position.x + gestureState.dx,
        y: position.y + gestureState.dy,
      });
    },
  });

  const handleAdd = () => {
    if (selectedEmoji) {
      onAdd({
        type: 'emoji',
        code: selectedEmoji,
        position,
        scale,
      });
    }
    onCancel();
  };

  return (
    <View style={styles.container}>
      <BlurView intensity={80} style={styles.toolbar}>
        <TouchableOpacity onPress={onCancel} style={styles.toolbarButton}>
          <Icon name="close" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.toolbarControls}>
          <TouchableOpacity
            onPress={() => setScale(Math.max(0.5, scale - 0.1))}
            style={styles.toolbarButton}
            disabled={!selectedEmoji}
          >
            <Icon name="remove" size={24} color={selectedEmoji ? "#FFFFFF" : "#999999"} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setScale(Math.min(2, scale + 0.1))}
            style={styles.toolbarButton}
            disabled={!selectedEmoji}
          >
            <Icon name="add" size={24} color={selectedEmoji ? "#FFFFFF" : "#999999"} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          onPress={handleAdd}
          style={[styles.toolbarButton, !selectedEmoji && styles.toolbarButtonDisabled]}
          disabled={!selectedEmoji}
        >
          <Icon name="checkmark" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </BlurView>

      {selectedEmoji && (
        <View
          {...panResponder.panHandlers}
          style={[
            styles.selectedEmojiContainer,
            {
              top: position.y,
              left: position.x,
              transform: [
                { translateX: -25 * scale },
                { translateY: -25 * scale },
                { scale },
              ],
            },
          ]}
        >
          <Text style={styles.selectedEmoji}>{selectedEmoji}</Text>
        </View>
      )}

      <BlurView intensity={80} style={styles.pickerContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.emojiGrid}>
            {EMOJI_LIST.map((emoji) => (
              <TouchableOpacity
                key={emoji}
                style={[
                  styles.emojiButton,
                  selectedEmoji === emoji && styles.emojiButtonSelected,
                ]}
                onPress={() => {
                  setSelectedEmoji(emoji);
                  // Reset position when selecting new emoji
                  setPosition({ x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2 });
                  setScale(1);
                }}
              >
                <Text style={styles.emoji}>{emoji}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </BlurView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  toolbar: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  toolbarButton: {
    padding: 8,
  },
  toolbarButtonDisabled: {
    opacity: 0.5,
  },
  toolbarControls: {
    flexDirection: 'row',
    gap: 16,
  },
  selectedEmojiContainer: {
    position: 'absolute',
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedEmoji: {
    fontSize: 40,
  },
  pickerContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 20,
    left: 0,
    right: 0,
    padding: 20,
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  emojiButton: {
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  emojiButtonSelected: {
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  emoji: {
    fontSize: 30,
  },
});

export default StickerPicker;

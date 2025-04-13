import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
  Dimensions,
  PanResponder,
  Text,
  ScrollView,
} from 'react-native';
import { BlurView } from 'expo-blur';
import Icon from 'react-native-vector-icons/Ionicons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface TextEditorProps {
  onAdd: (text: {
    content: string;
    position: { x: number; y: number };
    style?: {
      fontSize?: number;
      color?: string;
      fontFamily?: string;
    };
  }) => void;
  onCancel: () => void;
}

const COLORS = ['#FFFFFF', '#FF5252', '#FFD740', '#69F0AE', '#40C4FF', '#FF4081'];
const FONT_SIZES = [16, 24, 32, 40, 48];

const TextEditor: React.FC<TextEditorProps> = ({ onAdd, onCancel }) => {
  const [text, setText] = useState('');
  const [position, setPosition] = useState({ x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2 });
  const [fontSize, setFontSize] = useState(32);
  const [color, setColor] = useState('#FFFFFF');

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
    if (text.trim()) {
      onAdd({
        content: text,
        position,
        style: {
          fontSize,
          color,
        },
      });
    }
    onCancel();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <BlurView intensity={80} style={styles.toolbar}>
        <TouchableOpacity onPress={onCancel} style={styles.toolbarButton}>
          <Icon name="close" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.toolbarControls}>
          <TouchableOpacity
            onPress={() => setFontSize(Math.max(16, fontSize - 4))}
            style={styles.toolbarButton}
            disabled={!text}
          >
            <Icon name="remove" size={24} color={text ? "#FFFFFF" : "#999999"} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setFontSize(Math.min(48, fontSize + 4))}
            style={styles.toolbarButton}
            disabled={!text}
          >
            <Icon name="add" size={24} color={text ? "#FFFFFF" : "#999999"} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          onPress={handleAdd}
          style={[styles.toolbarButton, !text.trim() && styles.toolbarButtonDisabled]}
          disabled={!text.trim()}
        >
          <Icon name="checkmark" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </BlurView>

      <View
        {...panResponder.panHandlers}
        style={[
          styles.textContainer,
          {
            top: position.y,
            left: position.x,
          },
        ]}
      >
        <TextInput
          style={[
            styles.textInput,
            {
              fontSize,
              color,
            },
          ]}
          value={text}
          onChangeText={setText}
          placeholder="Type something..."
          placeholderTextColor="rgba(255,255,255,0.5)"
          multiline
          autoFocus
        />
      </View>

      <BlurView intensity={80} style={styles.colorPicker}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.colorGrid}>
            {COLORS.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.colorButton,
                  { backgroundColor: c },
                  color === c && styles.colorButtonSelected,
                ]}
                onPress={() => setColor(c)}
              />
            ))}
          </View>
        </ScrollView>
      </BlurView>
    </KeyboardAvoidingView>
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
  textContainer: {
    position: 'absolute',
    minWidth: 100,
    transform: [{ translateX: -50 }, { translateY: -20 }],
  },
  textInput: {
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
    padding: 8,
  },
  colorPicker: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 20,
    left: 0,
    right: 0,
    padding: 20,
  },
  colorGrid: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  colorButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  colorButtonSelected: {
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.2 }],
  },
});

export default TextEditor;

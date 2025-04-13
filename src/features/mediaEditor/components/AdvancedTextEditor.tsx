import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  TextInput,
  StatusBar, // <-- Import StatusBar
  StyleSheet,
  TouchableOpacity,
  Text,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Define available fonts
const FONTS = [
  { name: 'System Default', family: Platform.OS === 'ios' ? 'System' : 'sans-serif' },
  { name: 'Serif', family: 'serif' },
  { name: 'Monospace', family: 'monospace' },
  // Add more custom fonts if available and configured in your project
  // { name: 'Custom Font', family: 'YourCustomFontFamily' },
];

type AdvancedTextEditorProps = {
  onAdd: (textData: {
    content: string;
    position: { x: number; y: number };
    scale: number;
    style: {
      fontFamily: string;
      color: string; // Add color later if needed
    };
    // mentions?: string[]; // Add mentions later
  }) => void;
  onCancel: () => void;
};

const AdvancedTextEditor: React.FC<AdvancedTextEditorProps> = ({ onAdd, onCancel }) => {
  const [text, setText] = useState('');
  const [selectedFont, setSelectedFont] = useState(FONTS[0]);
  const [textColor, setTextColor] = useState('#FFFFFF'); // Default color

  // Reanimated values for position and scale
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(SCREEN_HEIGHT / 3); // Initial position
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(SCREEN_HEIGHT / 3);

  const inputRef = useRef<TextInput>(null);

  // Focus input on mount
  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 100); // Small delay for keyboard
  }, []);

  const handleAddText = useCallback(() => {
    if (text.trim()) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onAdd({
        content: text,
        position: { x: savedTranslateX.value, y: savedTranslateY.value },
        scale: savedScale.value,
        style: {
          fontFamily: selectedFont.family, // Revert: selectedFont is guaranteed to be defined
          color: textColor,
        },
      });
    } else {
      onCancel(); // Cancel if no text entered
    }
  }, [text, onAdd, onCancel, selectedFont, textColor, savedScale, savedTranslateX, savedTranslateY]);

  // --- Gesture Handlers ---

  // Pan Gesture for Positioning
  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = savedTranslateX.value + event.translationX;
      translateY.value = savedTranslateY.value + event.translationY;
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  // Pinch Gesture for Scaling (To be added in the next step)
  // const pinchGesture = Gesture.Pinch()...

  // Combine gestures (will add pinch later)
  const composedGesture = Gesture.Simultaneous(panGesture); // Add pinchGesture here later

  // Animated style for the text container
  const animatedTextStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.keyboardAvoidingContainer}
    >
      <View style={styles.overlayContainer}>
        {/* Cancel Button */}
        <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>

        {/* Done Button */}
        <TouchableOpacity style={styles.doneButton} onPress={handleAddText}>
          <Text style={styles.doneButtonText}>Done</Text>
        </TouchableOpacity>

        {/* Font Selector */}
        <View style={styles.fontSelectorContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {FONTS.map((font) => (
              <TouchableOpacity
                key={font.name}
                style={[
                  styles.fontButton,
                  selectedFont.family === font.family && styles.fontButtonSelected, // Revert: selectedFont is guaranteed
                ]}
                onPress={() => setSelectedFont(font)}
              >
                <Text style={[styles.fontButtonText, { fontFamily: font.family }]}>Aa</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Gesture Detector and Text Input Area */}
        <GestureDetector gesture={composedGesture}>
          <Animated.View style={[styles.textInputWrapper, animatedTextStyle]}>
            <TextInput
              ref={inputRef}
              style={[
                styles.textInput,
                { fontFamily: selectedFont.family, color: textColor }, // Revert: selectedFont is guaranteed
                // Add scale transform directly? No, handled by Animated.View
              ]}
              value={text}
              onChangeText={setText}
              placeholder="Enter text..."
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              multiline
              autoFocus
              textAlign='center' // Center text within the input
              selectionColor={'#ae25e3'} // Use app's theme color
            />
          </Animated.View>
        </GestureDetector>

        {/* Tagging UI (Placeholder for now) */}
        {/* <View style={styles.taggingContainer}>
          <Text style={styles.taggingText}>Tag Users</Text>
        </View> */}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardAvoidingContainer: {
    flex: 1,
  },
  overlayContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)', // Semi-transparent background
  },
  cancelButton: {
    position: 'absolute',
    top: (StatusBar.currentHeight || 0) + 20,
    left: 20,
    padding: 10,
    zIndex: 10,
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  doneButton: {
    position: 'absolute',
    top: (StatusBar.currentHeight || 0) + 20,
    right: 20,
    backgroundColor: '#ae25e3', // Theme color
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    zIndex: 10,
  },
  doneButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  fontSelectorContainer: {
    position: 'absolute',
    top: (StatusBar.currentHeight || 0) + 70, // Below header buttons
    left: 0,
    right: 0,
    paddingHorizontal: 10,
    zIndex: 5,
  },
  fontButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginHorizontal: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
  },
  fontButtonSelected: {
    backgroundColor: 'rgba(174, 37, 227, 0.5)', // Theme color semi-transparent
    borderColor: '#ae25e3',
    borderWidth: 1,
  },
  fontButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
  },
  textInputWrapper: {
    // Position is controlled by reanimated values
    // Width can be dynamic based on text or fixed with padding
    paddingHorizontal: 20,
    paddingVertical: 10,
    // backgroundColor: 'rgba(0,0,0,0.3)', // Optional background for visibility
    borderRadius: 5,
    minWidth: 50, // Ensure it's tappable even when empty
    alignItems: 'center', // Center the TextInput inside
  },
  textInput: {
    fontSize: 28, // Base font size, scale will modify this visually
    fontWeight: 'bold',
    textAlign: 'center',
    minWidth: 1, // Important for multiline inputs to allow interaction
    maxWidth: SCREEN_WIDTH * 0.9, // Limit width
    padding: 0, // Remove default padding if needed
  },
  // Tagging styles (placeholder)
  // taggingContainer: { ... }
  // taggingText: { ... }
});

export default AdvancedTextEditor;

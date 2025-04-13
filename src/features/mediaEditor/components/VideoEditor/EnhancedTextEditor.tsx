import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
  Dimensions,
  Text,
  Modal,
  SafeAreaView,
  StatusBar,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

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
    mentions: string[]; // Make mentions required and non-optional
  }) => void;
  onCancel: () => void;
}

const COLORS = ['#FFFFFF', '#FF5252', '#FFD740', '#69F0AE', '#40C4FF', '#FF4081'];

const EnhancedTextEditor: React.FC<TextEditorProps> = ({ onAdd, onCancel }) => {
  const [text, setText] = useState('');
  const [position, setPosition] = useState({ x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT * 0.4 });
  const [fontSize, setFontSize] = useState(32);
  const [color, setColor] = useState('#FFFFFF');
  const textInputRef = useRef<TextInput>(null);

  // Focus the text input when the component mounts
  useEffect(() => {
    const focusTimeout = setTimeout(() => {
      textInputRef.current?.focus();
    }, 100);
    
    return () => clearTimeout(focusTimeout);
  }, []);

  const handleAdd = () => {
    if (text.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onAdd({
        content: text,
        position,
        style: {
          fontSize,
          color,
        },
        mentions: [], // Always pass an empty array
      });
    }
    onCancel();
  };

  return (
    <Modal
      visible={true}
      animationType="fade"
      transparent={false}
      onRequestClose={onCancel}
    >
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        
        {/* Fixed header with controls that stay in place */}
        <View style={styles.fixedHeader}>
          {/* Top row: Cancel/Done buttons */}
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={onCancel} style={styles.headerButton}>
              <Text style={styles.headerButtonText}>Cancel</Text>
            </TouchableOpacity>
            
            <Text style={styles.headerTitle}>Add Text</Text>
            
            <TouchableOpacity 
              onPress={handleAdd}
              disabled={!text.trim()}
              style={[styles.headerButton, !text.trim() && styles.disabledButton]}
            >
              <Text style={[styles.headerButtonText, styles.doneButtonText]}>Done</Text>
            </TouchableOpacity>
          </View>
          
          {/* Font size controls */}
          <View style={styles.controlRow}>
            <Text style={styles.controlLabel}>Size:</Text>
            <View style={styles.sizeControls}>
              <TouchableOpacity 
                onPress={() => setFontSize(Math.max(16, fontSize - 4))}
                style={styles.sizeButton}
              >
                <Feather name="minus" size={18} color="#FFFFFF" />
              </TouchableOpacity>
              
              <Text style={styles.sizeText}>{fontSize}</Text>
              
              <TouchableOpacity 
                onPress={() => setFontSize(Math.min(48, fontSize + 4))}
                style={styles.sizeButton}
              >
                <Feather name="plus" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
          
          {/* Color picker */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.colorRow}
          >
            {COLORS.map(c => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.colorButton,
                  { backgroundColor: c },
                  color === c && styles.selectedColor
                ]}
                onPress={() => setColor(c)}
              />
            ))}
          </ScrollView>
        </View>
        
        {/* Scrollable content area with the text input */}
        <ScrollView 
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.textAreaContainer}>
            <TextInput
              ref={textInputRef}
              style={[
                styles.textInput,
                {
                  fontSize,
                  color,
                },
              ]}
              value={text}
              onChangeText={setText}
              placeholder="Type your text..."
              placeholderTextColor="rgba(255,255,255,0.5)"
              multiline
              autoCapitalize="sentences"
              selectTextOnFocus={true}
              keyboardAppearance="dark"
            />
          </View>
          
          {/* Add extra padding space at the bottom for keyboard */}
          <View style={{ height: 300 }} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  fixedHeader: {
    backgroundColor: '#111111',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingBottom: 8,
    zIndex: 10, // Ensure it stays on top
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerButton: {
    padding: 8,
    minWidth: 60,
  },
  headerButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  disabledButton: {
    opacity: 0.5,
  },
  doneButtonText: {
    color: '#ae25e3',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  controlLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 12,
  },
  sizeControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(60, 60, 60, 0.5)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sizeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  sizeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
    width: 40,
    textAlign: 'center',
  },
  colorRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
  },
  colorButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 8,
  },
  selectedColor: {
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.2 }],
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  textAreaContainer: {
    width: '90%',
    minHeight: 120,
    backgroundColor: 'rgba(40, 40, 40, 0.6)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  textInput: {
    textAlign: 'center',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
});

export default EnhancedTextEditor;

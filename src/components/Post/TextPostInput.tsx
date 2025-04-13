import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  InputAccessoryView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface TextPostInputProps {
  isDark: boolean;
  onShare?: (text: string) => void;
}

const TextPostInput: React.FC<TextPostInputProps> = ({ 
  isDark,
  onShare,
}) => {
  const [text, setText] = useState('');
  const maxChars = 250;
  const inputAccessoryViewID = 'uniqueID';

  const handleAddPhoto = () => {
    // TODO: Implement photo selection
  };

  const handleAddLink = () => {
    // TODO: Implement link handling
  };

  const renderMenuBar = () => (
    <View style={[
      styles.menuBar,
      { backgroundColor: isDark ? '#1a1a1a' : '#f5f5f5' }
    ]}>
      <View style={styles.menuLeft}>
        <TouchableOpacity 
          style={styles.menuButton}
          onPress={handleAddPhoto}
        >
          <MaterialCommunityIcons 
            name="image-plus" 
            size={24} 
            color={isDark ? '#fff' : '#000'} 
          />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.menuButton}
          onPress={handleAddLink}
        >
          <MaterialCommunityIcons 
            name="link" 
            size={24} 
            color={isDark ? '#fff' : '#000'} 
          />
        </TouchableOpacity>
      </View>
      <View style={styles.menuRight}>
        <Text style={[
          styles.charCount,
          { color: isDark ? '#666' : '#999' }
        ]}>
          {text.length}/{maxChars}
        </Text>
        <TouchableOpacity 
          style={[
            styles.shareButton,
            { backgroundColor: isDark ? '#fff' : '#000' }
          ]}
          onPress={() => onShare?.(text)}
        >
          <Text style={[
            styles.shareButtonText,
            { color: isDark ? '#000' : '#fff' }
          ]}>
            Share
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View 
      style={[
        styles.container,
        { backgroundColor: isDark ? '#000' : '#fff' }
      ]}
    >
      <TextInput
        style={[
          styles.input,
          { color: isDark ? '#fff' : '#000' }
        ]}
        placeholder="Write something..."
        placeholderTextColor={isDark ? '#666' : '#999'}
        value={text}
        onChangeText={setText}
        multiline
        maxLength={maxChars}
        autoFocus
        textAlignVertical="top"
        inputAccessoryViewID={Platform.OS === 'ios' ? inputAccessoryViewID : undefined}
      />
      {Platform.OS === 'ios' ? (
        <InputAccessoryView nativeID={inputAccessoryViewID}>
          {renderMenuBar()}
        </InputAccessoryView>
      ) : (
        <KeyboardAvoidingView behavior="height">
          {renderMenuBar()}
        </KeyboardAvoidingView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  input: {
    flex: 1,
    fontSize: 18,
    lineHeight: 24,
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 16 : 60,
  },
  menuBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(128,128,128,0.2)',
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuButton: {
    padding: 8,
    marginRight: 8,
  },
  shareButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    marginLeft: 12,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  charCount: {
    fontSize: 14,
  },
});

export default TextPostInput;

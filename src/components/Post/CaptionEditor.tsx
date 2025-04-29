import React, { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';

type CaptionEditorProps = {
  caption: string;
  tags: string[];
  onCaptionChange: (text: string) => void;
  onTagsChange: (tags: string[]) => void;
  onNext: () => void;
};

const CaptionEditor: React.FC<CaptionEditorProps> = ({
  caption,
  tags,
  onCaptionChange,
  onTagsChange,
  onNext,
}) => {
  const { themeMode } = useTheme();
  const isDarkMode = themeMode === 'dark';
  const [inputText, setInputText] = useState(caption);

  const handleTextChange = (text: string) => {
    setInputText(text);
    onCaptionChange(text);
    // Basic tag extraction (can be enhanced later)
    const extractedTags = text.match(/#\w+/g) || [];
    onTagsChange(extractedTags.map((tag) => tag.slice(1)));
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#000' : '#fff' },
      ]}
    >
      <TextInput
        style={[
          styles.input,
          {
            color: isDarkMode ? '#fff' : '#000',
            borderColor: isDarkMode ? '#444' : '#ddd',
          },
        ]}
        placeholder="Write a caption..."
        placeholderTextColor={isDarkMode ? '#666' : '#999'}
        multiline
        value={inputText}
        onChangeText={handleTextChange}
        autoFocus
      />

      {tags.length > 0 && (
        <View style={styles.tagsContainer}>
          {tags.map((tag, index) => (
            <View
              key={index}
              style={[
                styles.tag,
                { backgroundColor: isDarkMode ? '#333' : '#eee' },
              ]}
            >
              <Text style={{ color: isDarkMode ? '#fff' : '#000' }}>
                #{tag}
              </Text>
            </View>
          ))}
        </View>
      )}

      <TouchableOpacity
        style={[
          styles.nextButton,
          { backgroundColor: isDarkMode ? '#1DA1F2' : '#1DA1F2' },
        ]}
        onPress={onNext}
      >
        <Text style={styles.nextButtonText}>Next</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  input: {
    flex: 1,
    fontSize: 16,
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
  },
  nextButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CaptionEditor;


import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
  ScrollView, 
  Animated,
  Keyboard,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RichEditor, RichToolbar, actions } from 'react-native-pell-rich-editor';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

interface MicroblogContentProps {
  isDark: boolean;
  onAddPhoto: () => void;
  onAddLink: () => void;
  username: string;
}

const MicroblogContent: React.FC<MicroblogContentProps> = ({
  isDark,
  onAddPhoto,
  onAddLink,
  username,
}) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [coverPhoto, setCoverPhoto] = useState<string | null>(null);
  const richText = useRef<RichEditor>(null);

  const handleCoverPhotoSelect = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [4, 5],
        quality: 1,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const uri = Platform.OS === 'android' && !result.assets[0].uri.startsWith('file://')
          ? `file://${result.assets[0].uri}`
          : result.assets[0].uri;

        // Process image with progressive quality reduction
        let quality = 1;
        let manipResult: ImageManipulator.ImageResult | null = null;
        
        while (quality >= 0.1) {
          const processedResult = await ImageManipulator.manipulateAsync(
            uri,
            [], // No resizing needed since ImagePicker handles aspect ratio
            { 
              format: ImageManipulator.SaveFormat.JPEG,
              compress: quality
            }
          );

          if (!processedResult.uri) {
            throw new Error('Failed to process image');
          }

          // Check if file size is reasonable (roughly < 10MB)
          const response = await fetch(processedResult.uri);
          const blob = await response.blob();
          if (blob.size < 10 * 1024 * 1024) {
            manipResult = processedResult;
            break;
          }
          
          quality -= 0.2;
        }

        if (!manipResult?.uri) {
          throw new Error('Failed to process image');
        }

        setCoverPhoto(manipResult.uri);
      }
    } catch (error) {
      console.error('Error selecting cover photo:', error);
      // You might want to show an error message to the user here
    }
  };

  const wordCount = (text: string) => {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  };

  const titleWordCount = wordCount(title);
  const bodyWordCount = wordCount(body.replace(/<[^>]*>/g, ' '));

  return (
    <ScrollView 
      style={styles.container}
      keyboardShouldPersistTaps="always"
    >
      {/* Cover Photo Section */}
      <TouchableOpacity 
        style={[
          styles.coverPhotoContainer,
          { backgroundColor: isDark ? '#222' : '#f0f0f0' }
        ]}
        onPress={handleCoverPhotoSelect}
      >
        {coverPhoto ? (
          <Image 
            source={{ uri: coverPhoto }} 
            style={styles.coverPhoto}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.coverPhotoPlaceholder}>
            <MaterialCommunityIcons 
              name="image-plus" 
              size={32} 
              color={isDark ? '#666' : '#999'} 
            />
            <Text style={[styles.coverPhotoText, { color: isDark ? '#666' : '#999' }]}>
              Add Cover Photo (4:5)
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Title Input */}
      <View style={styles.titleContainer}>
        <TextInput
          style={[
            styles.titleInput,
            { color: isDark ? '#fff' : '#000' }
          ]}
          placeholder="Title"
          placeholderTextColor={isDark ? '#666' : '#999'}
          value={title}
          onChangeText={setTitle}
          maxLength={100} // Approximate limit for 25 words
        />
        <Text style={[styles.wordCount, { color: isDark ? '#666' : '#999' }]}>
          {titleWordCount}/25 words
        </Text>
      </View>

      {/* Rich Text Editor */}
      <RichToolbar
        editor={richText}
        actions={[
          actions.setBold,
          actions.setItalic,
          actions.setUnderline,
          actions.heading1,
          actions.heading2,
          actions.insertBulletsList,
          actions.insertOrderedList,
          actions.insertLink,
          actions.keyboard,
          actions.setStrikethrough,
          actions.alignLeft,
          actions.alignCenter,
          actions.alignRight,
        ]}
        iconMap={{
          [actions.heading1]: ({ tintColor }: { tintColor: string }) => (
            <Text style={[styles.toolbarButton, { color: tintColor }]}>H1</Text>
          ),
          [actions.heading2]: ({ tintColor }: { tintColor: string }) => (
            <Text style={[styles.toolbarButton, { color: tintColor }]}>H2</Text>
          ),
        }}
        style={[
          styles.richToolbar,
          { backgroundColor: isDark ? '#222' : '#f0f0f0' }
        ]}
      />
      
      <RichEditor
        ref={richText}
        onChange={text => {
          // Ensure text uses Roobert font and update word count
          const formattedText = text.replace(
            /(<[^>]*style="[^"]*)(font-family:[^;"]*;?)([^"]*"[^>]*>)/g,
            '$1font-family: Roobert !important;$3'
          );
          // Wrap any unwrapped text in a div with Roobert font
          const wrappedText = formattedText.replace(
            />([^<]+)</g,
            '><span style="font-family: Roobert !important;">$1</span><'
          );
          setBody(wrappedText);
        }}
        placeholder="Write your story..."
        initialHeight={200}
        style={styles.richEditor}
        editorStyle={{
          backgroundColor: isDark ? '#000' : '#fff',
          color: isDark ? '#fff' : '#000',
          placeholderColor: isDark ? '#666' : '#999',
          contentCSSText: `
            @font-face {
              font-family: 'Roobert';
              src: local('Roobert');
              font-weight: normal;
            }
            * { 
              color: ${isDark ? '#fff !important' : '#000 !important'};
              font-family: 'Roobert' !important;
            }
            body { 
              background-color: ${isDark ? '#000' : '#fff'};
              font-family: 'Roobert' !important;
            }
            p, div, span, h1, h2, h3, h4, h5, h6, li, a, blockquote, pre, code {
              color: ${isDark ? '#fff !important' : '#000 !important'};
              font-family: 'Roobert' !important;
            }
            [style*="font-family"] {
              font-family: 'Roobert' !important;
            }
            .editor-content {
              font-family: 'Roobert' !important;
            }
            .editor-content * {
              font-family: 'Roobert' !important;
            }
            #editor {
              font-family: 'Roobert' !important;
            }
            #editor * {
              font-family: 'Roobert' !important;
            }
          `,
        }}
        pasteAsPlainText={true}
        useContainer={true}
        initialFocus={false}
        onPaste={() => {
          // Force re-render with Roobert font after paste
          setTimeout(() => {
            if (richText.current) {
              const currentHtml = body;
              richText.current.setContentHTML(
                `<div style="font-family: Roobert !important;">${currentHtml}</div>`
              );
            }
          }, 0);
        }}
      />

      {/* Bottom Bar */}
      <View style={[
        styles.bottomBar,
        { borderTopColor: isDark ? '#333' : '#ddd' }
      ]}>
        <Text style={[styles.wordCount, { color: isDark ? '#666' : '#999' }]}>
          {bodyWordCount}/1000 words
        </Text>
        <View style={styles.attachmentButtons}>
          <TouchableOpacity 
            style={styles.attachmentButton}
            onPress={onAddPhoto}
          >
            <MaterialCommunityIcons 
              name="image" 
              size={24} 
              color={isDark ? '#fff' : '#000'} 
            />
            <Text style={[styles.attachmentButtonText, { color: isDark ? '#fff' : '#000' }]}>
              Photo
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.attachmentButton}
            onPress={onAddLink}
          >
            <MaterialCommunityIcons 
              name="link" 
              size={24} 
              color={isDark ? '#fff' : '#000'} 
            />
            <Text style={[styles.attachmentButtonText, { color: isDark ? '#fff' : '#000' }]}>
              Link
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  coverPhotoContainer: {
    height: 250,
    margin: 16,
    borderRadius: 8,
    overflow: 'hidden',
  },
  coverPhoto: {
    width: '100%',
    height: '100%',
  },
  coverPhotoPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  coverPhotoText: {
    marginTop: 8,
    fontSize: 14,
    fontFamily: 'Roobert',
  },
  titleContainer: {
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleInput: {
    fontSize: 24,
    fontWeight: '600',
    padding: 0,
    fontFamily: 'Roobert',
  },
  richToolbar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#333',
  },
  richEditor: {
    flex: 1,
    minHeight: 200,
  },
  toolbarButton: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Roobert',
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  wordCount: {
    fontSize: 14,
    fontFamily: 'Roobert',
  },
  attachmentButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  attachmentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#666',
  },
  attachmentButtonText: {
    fontSize: 16,
    fontFamily: 'Roobert',
  },
});

export default MicroblogContent;

import React, { useState, useRef } from 'react';
import config from '../../config/config';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Dimensions,
  NativeSyntheticEvent,
  Alert,
  Platform,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  RichEditor,
  RichToolbar,
  actions,
} from 'react-native-pell-rich-editor';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types/navigation';
import { postService } from '../../services/postService';
import { Post } from '../../types/post';
import { titleCase, extractFormattingFromHTML } from '../../utils/textUtils';

interface MicroblogInputProps {
  isDark: boolean;
  username: string;
  profileImage?: string;
  onClose?: () => void;
  onPostCreated?: (post: Post) => void;
}

const MicroblogInput: React.FC<MicroblogInputProps> = ({
  isDark,
  username,
  profileImage,
  onClose,
  onPostCreated,
}) => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [body, setBody] = useState('');
  const [currentWordCount, setCurrentWordCount] = useState(0);
  const [coverPhoto, setCoverPhoto] = useState<string | null>(null);
  const [isTitleExpanded, setIsTitleExpanded] = useState(true);
  const [isEditorExpanded, setIsEditorExpanded] = useState(false);
  const [isPreviewExpanded, setIsPreviewExpanded] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const richText = useRef<RichEditor>(null);

  const countWords = (text: string) => {
    return text
      .trim()
      .split(/\s+/)
      .filter((word) => word.length > 0).length;
  };

  const maxWords = 2000;
  const maxTitleWords = 12;
  const titleWordCount = countWords(title);

  const handleCoverPhotoSelect = async (): Promise<string | null> => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please allow access to your photo library to select a cover photo.'
        );
        return null;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.8,
        base64: false,
        exif: false,
        selectionLimit: 1,
        allowsMultipleSelection: false,
      });

      if (!result.canceled && result.assets[0].uri) {
        return result.assets[0].uri;
      }
    } catch (error) {
      console.error('Error selecting image:', error);
      Alert.alert('Error', 'Failed to select cover photo');
    }
    return null;
  };

  const handleEditorScroll = (event: NativeSyntheticEvent<any>) => {
    const offset = event.nativeEvent.contentOffset?.y || 0;
    setShowScrollTop(offset > 200);
  };

  const scrollToTop = () => {
    if (richText.current) {
      richText.current.focusContentEditor();
      richText.current.setContentHTML(body);
    }
  };

  const handlePost = async () => {
    if (!title.trim() || !body.trim() || !coverPhoto) {
      Alert.alert(
        'Missing Content',
        'Please add a title, content, and cover photo before posting.'
      );
      return;
    }

    try {
      setIsPosting(true);

      // Create form data with both image and post data
      const formData = new FormData();

      // Add the image file
      const imageUri =
        Platform.OS === 'ios' ? coverPhoto.replace('file://', '') : coverPhoto;
      console.log('Image URI:', imageUri);

      // Create image file object
      const timestamp = Date.now();
      const imageFile = {
        uri: imageUri,
        type: 'image/jpeg',
        name: `cover-${timestamp}.jpg`,
      };
      console.log('Image file:', imageFile);

      // Append image to form data with proper iOS path handling
      formData.append('image', {
        ...imageFile,
        uri: Platform.OS === 'ios' ? imageUri.replace('file://', '') : imageUri,
      } as any);

      // Extract formatting and clean text from HTML
      const { text, formatting } = extractFormattingFromHTML(body);

      // Add post metadata
      formData.append(
        'content',
        JSON.stringify({
          type: 'microblog',
          title: titleCase(title.trim()),
          body: text.trim(),
          formatting,
          location: location.trim() || undefined,
        })
      );

      console.log('Creating microblog post:', {
        url: `${config.API_URL}/posts`,
        content: {
          type: 'microblog',
          title: title.trim(),
          body: body.trim(),
          location: location.trim() || undefined,
        },
        imageFile,
      });

      // Create post with image using postService
      const result = await postService.createMicroblogPreviewPost({
        content: formData,
      });
      console.log('Post created successfully:', result);

      // Normalize the response before passing to parent
      const normalizedPost = {
        ...result,
        updatedAt: result.updatedAt || result.createdAt,
        likes: result.likes || [],
        comments: result.comments || [],
        likesCount: result.likesCount || 0,
        commentsCount: result.commentsCount || 0,
        liked: result.liked || false,
        user: {
          _id: result.user?._id || '',
          username: result.user?.username || 'Unknown User',
          profilePicture: result.user?.profilePicture,
        },
      };

      if (onClose) {
        onClose();
      }

      if (onPostCreated) {
        onPostCreated(normalizedPost);
      }
    } catch (error) {
      console.error('Failed to create post:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to create post';
      if (
        errorMessage.includes('Session expired') ||
        errorMessage.includes('Please log in')
      ) {
        Alert.alert(
          'Session Expired',
          'Your session has expired. Please log in again.'
        );
        // Let the parent component handle navigation to login
        if (onClose) {
          onClose();
        }
      } else {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <ScrollView
      ref={scrollViewRef}
      style={styles.container}
      keyboardShouldPersistTaps="always"
    >
      {/* Title Section */}
      <TouchableOpacity
        style={[
          styles.section,
          { backgroundColor: isDark ? '#222' : '#f0f0f0' },
        ]}
        onPress={() => setIsTitleExpanded(!isTitleExpanded)}
        activeOpacity={0.7}
      >
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons
            name={isTitleExpanded ? 'chevron-up' : 'chevron-down'}
            size={24}
            color={isDark ? '#fff' : '#000'}
          />
          <Text
            style={[styles.sectionTitle, { color: isDark ? '#fff' : '#000' }]}
          >
            Title
          </Text>
        </View>
        {isTitleExpanded && (
          <View style={styles.titleContainer}>
            <View style={styles.titleInputContainer}>
              <TextInput
                style={[styles.titleInput, { color: isDark ? '#fff' : '#000' }]}
                placeholder="Add a title..."
                placeholderTextColor={isDark ? '#666' : '#999'}
                value={title}
                onChangeText={(text) => setTitle(titleCase(text))}
                multiline
                maxLength={100}
              />
              <Text
                style={[
                  styles.wordCounter,
                  { color: isDark ? '#666' : '#999' },
                ]}
              >
                {titleWordCount}/{maxTitleWords}
              </Text>
            </View>
            <View style={styles.locationContainer}>
              <MaterialCommunityIcons
                name="map-marker"
                size={24}
                color={isDark ? '#fff' : '#000'}
              />
              <TextInput
                style={[
                  styles.locationInput,
                  { color: isDark ? '#fff' : '#000' },
                ]}
                placeholder="Add location"
                placeholderTextColor={isDark ? '#666' : '#999'}
                value={location}
                onChangeText={setLocation}
              />
            </View>
          </View>
        )}
      </TouchableOpacity>

      {/* Rich Text Editor Section */}
      <View
        style={[
          styles.section,
          { backgroundColor: isDark ? '#222' : '#f0f0f0' },
        ]}
      >
        <TouchableOpacity
          onPress={() => setIsEditorExpanded(!isEditorExpanded)}
          activeOpacity={0.7}
        >
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons
              name={isEditorExpanded ? 'chevron-up' : 'chevron-down'}
              size={24}
              color={isDark ? '#fff' : '#000'}
            />
            <Text
              style={[styles.sectionTitle, { color: isDark ? '#fff' : '#000' }]}
            >
              Content
            </Text>
          </View>
        </TouchableOpacity>
        {isEditorExpanded && (
          <View style={styles.editorContainer}>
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
                  <Text style={[styles.toolbarButton, { color: tintColor }]}>
                    H1
                  </Text>
                ),
                [actions.heading2]: ({ tintColor }: { tintColor: string }) => (
                  <Text style={[styles.toolbarButton, { color: tintColor }]}>
                    H2
                  </Text>
                ),
              }}
              style={[
                styles.richToolbar,
                { backgroundColor: isDark ? '#222' : '#f0f0f0' },
              ]}
            />

            <RichEditor
              ref={richText}
              onChange={(text) => {
                try {
                  // Store raw text for word count
                  const textOnly = text.replace(/<[^>]*>/g, ' ').trim();
                  setCurrentWordCount(countWords(textOnly));

                  // Store content directly
                  setBody(text);
                } catch (error) {
                  console.error('Error processing rich text:', error);
                  setBody(text);
                  setCurrentWordCount(
                    countWords(text.replace(/<[^>]*>/g, ' '))
                  );
                }
              }}
              initialContentHTML={`<div style="font-family: Roobert !important;"><p style="font-family: Roobert !important;">${body || '<br>'}</p></div>`}
              placeholder="Write your story..."
              initialHeight={200}
              style={styles.richEditor}
              initialFocus={false}
              editorInitializedCallback={() => {
                if (richText.current) {
                  const initialContent = `<div style="font-family: Roobert !important;">${body || '<p style="font-family: Roobert !important;"><br></p>'}</div>`;
                  richText.current.setContentHTML(initialContent);
                }
              }}
              editorStyle={{
                backgroundColor: isDark ? '#000' : '#fff',
                color: isDark ? '#fff' : '#000',
                placeholderColor: isDark ? '#666' : '#999',
                contentCSSText: `
                  @font-face {
                    font-family: 'Roobert';
                    src: local('Roobert');
                  }
                  * {
                    font-family: 'Roobert' !important;
                  }
                  body {
                    background-color: ${isDark ? '#000' : '#fff'};
                    color: ${isDark ? '#fff' : '#000'};
                    font-family: 'Roobert' !important;
                  }
                  div, p, span, h1, h2, h3, h4, h5, h6, li, a, blockquote, pre, code {
                    font-family: 'Roobert' !important;
                  }
                  [contenteditable="true"] {
                    font-family: 'Roobert' !important;
                  }
                  .editor-content {
                    font-family: 'Roobert' !important;
                  }
                  #editor-container *:not(script):not(style) {
                    font-family: 'Roobert' !important;
                  }
                  /* Force font on paste */
                  .ql-editor * {
                    font-family: 'Roobert' !important;
                  }
                  /* Force font on new elements */
                  .ql-editor > * {
                    font-family: 'Roobert' !important;
                  }
                `,
              }}
              onScroll={(event) => handleEditorScroll(event)}
              pasteAsPlainText={true}
              useContainer={true}
              onFocus={() => {
                if (!isEditorExpanded) {
                  setIsEditorExpanded(true);
                }
              }}
              onTouchStart={() => {
                if (!isEditorExpanded) {
                  setIsEditorExpanded(true);
                }
              }}
              onPaste={(data) => {
                try {
                  if (richText.current) {
                    // Convert pasted content to plain text
                    const plainText = data.replace(/<[^>]*>/g, ' ').trim();

                    // Insert at cursor position
                    richText.current.insertText(plainText);

                    return false; // Prevent default paste behavior
                  }
                } catch (error) {
                  console.error('Error handling paste:', error);
                  return true; // Allow default paste behavior as fallback
                }
              }}
            />

            <View style={styles.editorOverlay}>
              <Text
                style={[
                  styles.editorWordCounter,
                  { color: isDark ? '#fff' : '#000' },
                  currentWordCount > maxWords && styles.wordCounterError,
                ]}
              >
                {currentWordCount}/{maxWords}
              </Text>
              {showScrollTop && (
                <TouchableOpacity
                  style={[
                    styles.scrollTopButton,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255,255,255,0.1)'
                        : 'rgba(0,0,0,0.1)',
                    },
                  ]}
                  onPress={scrollToTop}
                >
                  <MaterialCommunityIcons
                    name="chevron-up"
                    size={24}
                    color={isDark ? '#fff' : '#000'}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </View>

      {/* Preview Section */}
      <TouchableOpacity
        style={[
          styles.section,
          { backgroundColor: isDark ? '#222' : '#f0f0f0' },
        ]}
        onPress={() => setIsPreviewExpanded(!isPreviewExpanded)}
        activeOpacity={0.7}
      >
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons
            name={isPreviewExpanded ? 'chevron-up' : 'chevron-down'}
            size={24}
            color={isDark ? '#fff' : '#000'}
          />
          <Text
            style={[styles.sectionTitle, { color: isDark ? '#fff' : '#000' }]}
          >
            Preview
          </Text>
        </View>
        {isPreviewExpanded && (
          <View style={styles.previewContainer}>
            <TouchableOpacity
              style={styles.previewImageContainer}
              onPress={async () => {
                try {
                  const result = await handleCoverPhotoSelect();
                  if (result) {
                    setCoverPhoto(result);
                  }
                } catch (error) {
                  console.error('Error selecting cover photo:', error);
                  Alert.alert('Error', 'Failed to select cover photo');
                }
              }}
            >
              {coverPhoto ? (
                <>
                  <Image
                    source={{ uri: coverPhoto }}
                    style={styles.previewImage}
                    resizeMode="cover"
                  />
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.8)']}
                    style={styles.previewOverlay}
                  >
                    <View style={styles.previewContent}>
                      <Text style={styles.previewTitle} numberOfLines={3}>
                        {title || 'Add a title...'}
                      </Text>
                      <View style={styles.previewMetadata}>
                        <View style={styles.previewUser}>
                          {profileImage ? (
                            <Image
                              source={{ uri: profileImage }}
                              style={styles.previewAvatar}
                            />
                          ) : (
                            <View
                              style={[
                                styles.previewAvatarPlaceholder,
                                { backgroundColor: isDark ? '#333' : '#ddd' },
                              ]}
                            >
                              <Text style={styles.previewAvatarInitial}>
                                {username?.charAt(0)?.toUpperCase()}
                              </Text>
                            </View>
                          )}
                          <Text style={styles.previewUsername}>{username}</Text>
                        </View>
                        <Text style={styles.previewDot}>•</Text>
                        <Text style={styles.previewDate}>
                          {new Date().toLocaleDateString()}
                        </Text>
                        {location && (
                          <>
                            <Text style={styles.previewDot}>•</Text>
                            <Text style={styles.previewLocation}>
                              <MaterialCommunityIcons
                                name="map-marker"
                                size={14}
                                color="#fff"
                              />{' '}
                              {location}
                            </Text>
                          </>
                        )}
                      </View>
                    </View>
                  </LinearGradient>
                </>
              ) : (
                <View style={styles.previewPlaceholder}>
                  <MaterialCommunityIcons
                    name="image-plus"
                    size={32}
                    color={isDark ? '#666' : '#999'}
                  />
                  <Text
                    style={[
                      styles.previewPlaceholderText,
                      { color: isDark ? '#666' : '#999' },
                    ]}
                  >
                    Add Cover Photo (4:5)
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.postButton,
                { backgroundColor: isDark ? '#fff' : '#000' },
                (!title.trim() || !body.trim() || !coverPhoto || isPosting) &&
                  styles.postButtonDisabled,
              ]}
              onPress={handlePost}
              disabled={
                !title.trim() || !body.trim() || !coverPhoto || isPosting
              }
            >
              <Text
                style={[
                  styles.postButtonText,
                  { color: isDark ? '#000' : '#fff' },
                ]}
              >
                {isPosting ? 'Posting...' : 'Post'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  titleContainer: {
    padding: 16,
  },
  titleInputContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  titleInput: {
    fontSize: 18,
    fontWeight: '500',
    padding: 0,
    width: SCREEN_WIDTH - 64,
    fontFamily: 'Roobert',
  },
  wordCounter: {
    position: 'absolute',
    top: 0,
    right: 0,
    fontSize: 12,
    padding: 4,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 4,
    fontFamily: 'Roobert',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  locationInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: 8,
    padding: 0,
    fontFamily: 'Roobert',
  },
  section: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
    fontFamily: 'Roobert',
  },
  editorContainer: {
    position: 'relative',
  },
  richToolbar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#333',
  },
  richEditor: {
    minHeight: 200,
  },
  toolbarButton: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Roobert',
  },
  editorOverlay: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editorWordCounter: {
    fontSize: 14,
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 4,
    color: '#fff',
    fontFamily: 'Roobert',
  },
  wordCounterError: {
    color: '#ff4444',
  },
  scrollTopButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  previewContainer: {
    padding: 16,
  },
  previewImageContainer: {
    width: '100%',
    aspectRatio: 4 / 5,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingTop: 32,
  },
  previewContent: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  previewTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'left',
    fontFamily: 'Roobert',
  },
  previewMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  previewUser: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 8,
  },
  previewAvatarPlaceholder: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  previewAvatarInitial: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
    fontFamily: 'Roobert',
  },
  previewUsername: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'Roobert',
  },
  previewDate: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Roobert',
  },
  previewLocation: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Roobert',
  },
  previewDot: {
    color: '#fff',
    fontSize: 14,
    opacity: 0.8,
    fontFamily: 'Roobert',
  },
  previewPlaceholder: {
    width: '100%',
    aspectRatio: 4 / 5,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 8,
    marginBottom: 16,
  },
  previewPlaceholderText: {
    marginTop: 8,
    fontSize: 14,
    fontFamily: 'Roobert',
  },
  postButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  postButtonDisabled: {
    opacity: 0.5,
  },
  postButtonText: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Roobert',
  },
});

export default MicroblogInput;

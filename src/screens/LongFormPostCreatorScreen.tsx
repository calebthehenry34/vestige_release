import React, { useState, useCallback, useRef } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { TextPost, MediaItem } from '../types/post';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
  Dimensions,
  NativeSyntheticEvent,
  TextInputSelectionChangeEventData,
  Keyboard,
  NativeScrollEvent,
  findNodeHandle,
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import { postService } from '../services/postService';
import { MainStackScreenProps } from '../types/navigation';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import ProfileAvatar from '../components/Common/ProfileAvatar';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { titleCase } from '../utils/textUtils';

type Props = MainStackScreenProps<'LongFormPostCreator'>;

const TITLE_WORD_LIMIT = 12;
const TITLE_CHAR_LIMIT = 60;
const BODY_WORD_LIMIT = 2000;
const IMAGE_ASPECT_RATIO = 4 / 5;

enum Screen {
  Content = 'content',
  Cover = 'cover',
}

const LongFormPostCreatorScreen: React.FC<Props> = ({ navigation, route }) => {
  const { themeMode } = useTheme();
  const { user, isAuthenticated, accessToken } = useAuth();
  const isDark = themeMode === 'dark';
  const [currentScreen, setCurrentScreen] = useState<Screen>(Screen.Content);
  const scrollViewRef = useRef<ScrollView>(null);
  const textInputRef = useRef<TextInput>(null);

  // Content screen state
  const [title, setTitle] = useState(
    route.params?.initialTitle ? titleCase(route.params.initialTitle) : ''
  );
  const [richText, setRichText] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wordCount, setWordCount] = useState(0);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [screenHeight, setScreenHeight] = useState(
    Dimensions.get('window').height
  );

  // Cover screen state
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [location, setLocation] = useState('');

  // Initialize richText from route params
  React.useEffect(() => {
    if (route.params?.initialContent) {
      setRichText(route.params.initialContent);
      setWordCount(
        route.params.initialContent
          .trim()
          .split(/\s+/)
          .filter((word: string) => word.length > 0).length
      );
    }
  }, [route.params?.initialContent]);

  React.useEffect(() => {
    const keyboardShow =
      Platform.OS === 'ios'
        ? Keyboard.addListener('keyboardWillShow', (e) => {
            setKeyboardHeight(e.endCoordinates.height);
          })
        : Keyboard.addListener('keyboardDidShow', (e) => {
            setKeyboardHeight(e.endCoordinates.height);
          });

    const keyboardHide =
      Platform.OS === 'ios'
        ? Keyboard.addListener('keyboardWillHide', () => {
            setKeyboardHeight(0);
          })
        : Keyboard.addListener('keyboardDidHide', () => {
            setKeyboardHeight(0);
          });

    const dimensionsChange = Dimensions.addEventListener(
      'change',
      ({ window }) => {
        setScreenHeight(window.height);
      }
    );

    return () => {
      keyboardShow.remove();
      keyboardHide.remove();
      dimensionsChange.remove();
    };
  }, []);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      setScrollOffset(event.nativeEvent.contentOffset.y);
    },
    []
  );

  const handleSelectionChange = useCallback(
    (event: NativeSyntheticEvent<TextInputSelectionChangeEventData>) => {
      const { selection } = event.nativeEvent;
      if (selection && textInputRef.current && scrollViewRef.current) {
        textInputRef.current.measureInWindow((x, y, width, height) => {
          const lineHeight = 28;
          const linesBeforeSelection = richText
            .slice(0, selection.end)
            .split('\n').length;
          const approximateY = y + linesBeforeSelection * lineHeight;
          const visibleHeight = screenHeight - keyboardHeight - 100;
          const buffer = 150;

          if (approximateY > scrollOffset + visibleHeight - buffer) {
            scrollViewRef.current?.scrollTo({
              y:
                scrollOffset +
                (approximateY - (scrollOffset + visibleHeight - buffer)),
              animated: true,
            });
          } else if (approximateY < scrollOffset + buffer) {
            scrollViewRef.current?.scrollTo({
              y: Math.max(0, approximateY - buffer),
              animated: true,
            });
          }
        });
      }
    },
    [scrollOffset, keyboardHeight, screenHeight, richText]
  );

  const pickImage = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission needed',
        'Please grant permission to access your photos'
      );
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 5],
        quality: 1,
      });

      if (!result.canceled && result.assets[0]) {
        const image = result.assets[0];
        const { width, height } = image;

        // Calculate dimensions for 4:5 aspect ratio
        let cropWidth, cropHeight;
        if (width / height > 4 / 5) {
          // Image is too wide - use height to determine width
          cropHeight = height;
          cropWidth = height * (4 / 5);
        } else {
          // Image is too tall - use width to determine height
          cropWidth = width;
          cropHeight = width * (5 / 4);
        }

        // First crop to exact 4:5 aspect ratio
        const cropResult = await manipulateAsync(
          image.uri,
          [
            {
              crop: {
                originX: (width - cropWidth) / 2,
                originY: (height - cropHeight) / 2,
                width: cropWidth,
                height: cropHeight,
              },
            },
          ],
          { format: SaveFormat.JPEG }
        );

        // Then resize to final dimensions
        const manipResult = await manipulateAsync(
          cropResult.uri,
          [
            {
              resize: {
                width: 1080,
                height: 1350,
              },
            },
          ],
          {
            compress: 0.9,
            format: SaveFormat.JPEG,
          }
        );
        setCoverImage(manipResult.uri);
      }
    } catch (error) {
      console.error('Failed to process image:', error);
      Alert.alert('Error', 'Failed to process image. Please try again.');
    }
  }, []);

  const handleNext = () => {
    const titleWords = title.trim().split(/\s+/).length;
    if (titleWords > TITLE_WORD_LIMIT || title.length > TITLE_CHAR_LIMIT) {
      Alert.alert(
        'Error',
        `Title cannot be longer than ${TITLE_WORD_LIMIT} words or ${TITLE_CHAR_LIMIT} characters`
      );
      return;
    }
    if (wordCount > BODY_WORD_LIMIT) {
      Alert.alert(
        'Error',
        `Text cannot be longer than ${BODY_WORD_LIMIT} words`
      );
      return;
    }
    setCurrentScreen(Screen.Cover);
  };

  const handlePost = async () => {
    if (!coverImage) {
      Alert.alert('Error', 'Please select a cover image');
      return;
    }

    if (!isAuthenticated || !accessToken) {
      Alert.alert('Error', 'Please log in to create a post');
      return;
    }

    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        Alert.alert(
          'Error',
          'No internet connection. Please check your network and try again.'
        );
        return;
      }

      setError(null);
      setIsPosting(true);

      const formData = new FormData();

      if (coverImage) {
        const imageUri =
          Platform.OS === 'ios'
            ? coverImage.replace('file://', '')
            : coverImage;
        formData.append('media', {
          uri: imageUri,
          type: 'image/jpeg',
          name: 'cover-image.jpg',
        } as any);
      }

      const contentJson = JSON.stringify({
        title: title.trim(),
        body: richText.trim(),
        location: location.trim() || undefined,
      });
      formData.append('content', contentJson);

      const post = await postService.createMicroblogPreviewPost(formData);
      console.log('Post created successfully');
      setError(null);

      // Navigate to Home with refresh param
      navigation.navigate('Home', { refresh: true });

      // Then reset the navigation stack to prevent going back
      setTimeout(() => {
        navigation.reset({
          index: 0,
          routes: [
            {
              name: 'Home',
              params: {
                refresh: true,
              },
            },
          ],
        });
      }, 100);
    } catch (error: any) {
      console.error('Failed to create post:', error);

      let errorMessage = 'Failed to create post. Please try again.';

      if (error.message?.includes('Network error')) {
        errorMessage =
          'Unable to connect to the server. Please check your connection and try again.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Your session has expired. Please log in again.';
      } else if (error.message?.includes('validation failed')) {
        errorMessage =
          'Invalid post format. Please check your content and try again.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert('Error', errorMessage);
      setError(errorMessage);
    } finally {
      setIsPosting(false);
    }
  };

  const renderContentScreen = () => {
    const titleWords = title.trim().split(/\s+/).length;
    const isNextDisabled =
      !title.trim() ||
      !richText.trim() ||
      titleWords > TITLE_WORD_LIMIT ||
      title.length > TITLE_CHAR_LIMIT ||
      wordCount > BODY_WORD_LIMIT;

    return (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              onPress={() => {
                if (richText.trim() || title.trim()) {
                  Alert.alert(
                    'Discard Post',
                    'Are you sure you want to discard this post?',
                    [
                      {
                        text: 'Keep Editing',
                        style: 'cancel',
                      },
                      {
                        text: 'Discard',
                        style: 'destructive',
                        onPress: () => navigation.goBack(),
                      },
                    ]
                  );
                } else {
                  navigation.goBack();
                }
              }}
            >
              <Icon
                name="close"
                type="material-community"
                color={isDark ? '#FFFFFF' : '#000000'}
                size={24}
              />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>New Post</Text>
          </View>
          <TouchableOpacity
            style={[styles.nextButton, isNextDisabled && styles.disabledButton]}
            onPress={handleNext}
            disabled={isNextDisabled}
          >
            <Text style={styles.nextButtonText}>Next</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.contentContainer}>
          <ScrollView
            ref={scrollViewRef}
            style={styles.content}
            keyboardDismissMode="interactive"
            scrollEnabled={true}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={true}
            onScroll={handleScroll}
            keyboardShouldPersistTaps="always"
          >
            <TextInput
              value={title}
              onChangeText={(text) => {
                if (text.length <= TITLE_CHAR_LIMIT) {
                  setTitle(titleCase(text));
                }
              }}
              placeholder="Title"
              placeholderTextColor={isDark ? '#A3A3A3' : '#737373'}
              style={styles.titleInput}
              multiline
              autoFocus
            />
            <Text style={styles.limitText}>
              {titleWords}/{TITLE_WORD_LIMIT} words • {title.length}/
              {TITLE_CHAR_LIMIT} characters
            </Text>

            <TextInput
              value={richText}
              onChangeText={(text) => {
                setRichText(text);
                setWordCount(
                  text
                    .trim()
                    .split(/\s+/)
                    .filter((word: string) => word.length > 0).length
                );
              }}
              placeholder="Write your story..."
              placeholderTextColor={isDark ? '#A3A3A3' : '#737373'}
              style={[
                styles.bodyInput,
                { color: isDark ? '#FFFFFF' : '#000000' },
              ]}
              multiline
              scrollEnabled={true}
              onSelectionChange={handleSelectionChange}
              textAlignVertical="top"
              autoCapitalize="sentences"
              keyboardType="default"
              returnKeyType="default"
              ref={textInputRef}
            />
            <View style={{ height: 200 }} />
          </ScrollView>

          <View
            style={[
              styles.wordCountContainer,
              Platform.OS === 'ios'
                ? styles.wordCountIOS
                : styles.wordCountAndroid,
            ]}
          >
            <Text style={styles.wordCountText}>
              {wordCount}/{BODY_WORD_LIMIT} words
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    );
  };

  const renderCoverScreen = () => {
    const screenWidth = Dimensions.get('window').width;

    return (
      <>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => setCurrentScreen(Screen.Content)}>
              <Icon
                name="arrow-left"
                type="material-community"
                color={isDark ? '#FFFFFF' : '#000000'}
                size={24}
              />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Cover Image</Text>
          </View>
          <TouchableOpacity
            style={[styles.postButton, !coverImage && styles.disabledButton]}
            onPress={handlePost}
            disabled={!coverImage || isPosting}
          >
            {isPosting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.postButtonText}>Post</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          <TouchableOpacity
            style={[
              styles.coverImageContainer,
              { width: screenWidth - 32, height: (screenWidth - 32) * (5 / 4) },
            ]}
            onPress={pickImage}
          >
            {coverImage ? (
              <>
                <Image source={{ uri: coverImage }} style={styles.coverImage} />
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.7)']}
                  style={styles.gradient}
                >
                  <Text style={styles.overlayTitle} numberOfLines={3}>
                    {title}
                  </Text>
                  <View style={styles.overlayUserInfo}>
                    <Text style={styles.overlayUsername}>{user?.username}</Text>
                    {location && (
                      <>
                        <Text style={styles.overlayDot}>•</Text>
                        <Text style={styles.overlayLocation}>{location}</Text>
                      </>
                    )}
                    <Text style={styles.overlayDot}>•</Text>
                    <Text style={styles.overlayDate}>
                      {format(new Date(), 'MMM d, yyyy')}
                    </Text>
                  </View>
                </LinearGradient>
              </>
            ) : (
              <View style={styles.coverImagePlaceholder}>
                <Icon
                  name="image-plus"
                  type="material-community"
                  color={isDark ? '#FFFFFF' : '#000000'}
                  size={35}
                />
                <Text style={styles.coverImagePlaceholderText}>
                  Add Cover Image (4:5)
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TextInput
            value={location}
            onChangeText={setLocation}
            placeholder="Add location (optional)"
            placeholderTextColor={isDark ? '#A3A3A3' : '#737373'}
            style={styles.locationInput}
          />
        </ScrollView>
      </>
    );
  };

  return (
    <View style={styles.container}>
      {currentScreen === Screen.Content
        ? renderContentScreen()
        : renderCoverScreen()}

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  contentContainer: {
    flex: 1,
    position: 'relative',
  },
  content: {
    flex: 1,
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 180 : 220,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#262626',
    backgroundColor: '#000000',
    zIndex: 2,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    fontFamily: 'Roobert-Medium',
    color: '#FFFFFF',
  },
  titleInput: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 8,
    textAlignVertical: 'top',
  },
  bodyInput: {
    fontFamily: 'Roobert-Regular',
    fontSize: 18,
    lineHeight: 28,
    textAlignVertical: 'top',
    marginTop: 16,
    padding: 0,
  },
  limitText: {
    color: '#A3A3A3',
    fontFamily: 'Roobert-Regular',
    fontSize: 12,
    marginBottom: 16,
  },
  wordCountContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: '#000000',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#262626',
    alignItems: 'center',
    zIndex: 1,
  },
  wordCountIOS: {
    bottom: 0,
  },
  wordCountAndroid: {
    bottom: 48,
  },
  wordCountText: {
    color: '#A3A3A3',
    fontFamily: 'Roobert-Regular',
    fontSize: 12,
  },
  nextButton: {
    backgroundColor: '#0F62FE',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 16,
  },
  postButton: {
    backgroundColor: '#0F62FE',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 16,
  },
  disabledButton: {
    opacity: 0.5,
  },
  errorContainer: {
    padding: 16,
    backgroundColor: '#FF3B30',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 8,
  },
  errorText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
  },
  coverImageContainer: {
    width: '100%',
    backgroundColor: '#262626',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
  },
  coverImage: {
    width: '100%',
    aspectRatio: 4 / 5,
    resizeMode: 'cover',
  },
  coverImagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
  },
  coverImagePlaceholderText: {
    color: '#A3A3A3',
    fontFamily: 'Roobert-Regular',
    fontSize: 16,
    marginTop: 8,
  },
  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 180,
    padding: 16,
    justifyContent: 'flex-end',
  },
  overlayTitle: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 40,
    fontWeight: '600',
    marginBottom: 8,
    flexWrap: 'wrap',
    lineHeight: 48,
  },
  overlayUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  overlayUsername: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
  },
  overlayDot: {
    color: '#FFFFFF',
    marginHorizontal: 4,
  },
  overlayLocation: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
  },
  overlayDate: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
  },
  locationInput: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Regular',
    fontSize: 16,
    padding: 12,
    backgroundColor: '#262626',
    borderRadius: 8,
  },
});

export default LongFormPostCreatorScreen;

import React, { useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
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
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import { validateVideoUrl } from '../utils/videoUtils';
import { postService } from '../services/postService';
import { MainStackScreenProps, RootStackNavProp } from '../types/navigation';

type Props = MainStackScreenProps<'TextPostCreator'> & {
  rootNavigation?: RootStackNavProp<'Root'>;
};

const WORD_LIMIT = 500;

const TextPostCreatorScreen = ({ navigation, rootNavigation }: Props) => {
  const { themeMode } = useTheme();
  const { user, isAuthenticated, accessToken } = useAuth();
  const isDark = themeMode === 'dark';
  const [body, setBody] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;

  const handlePost = async () => {
    if (!body.trim() || isPosting || wordCount > WORD_LIMIT) return;

    const trimmedBody = body.trim();
    // Check if the body contains a YouTube/Vimeo link
    if (validateVideoUrl(trimmedBody)) {
      // Redirect to WatchVideoCreator with the URL
      navigation.navigate('WatchVideoCreator', { videoUri: trimmedBody });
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

      console.log('Attempting to create post:', { body });
      setError(null);
      setIsPosting(true);

      try {
        const post = await postService.createTextPost({
          mediaType: 'text',
          content: {
            type: 'text',
            body: body.trim(),
            format: 'plain',
            caption: body.trim(),
          },
          hashtags: [],
          mentions: [],
        });

        console.log('Post created successfully:', post);
        setError(null);

        navigation.navigate('Home', { refresh: true });
      } catch (postError: any) {
        if (postError.response?.status === 401) {
          Alert.alert(
            'Session Expired',
            'Your session has expired. Please log in again.',
            [
              {
                text: 'OK',
                onPress: () => rootNavigation?.navigate('Login'),
              },
            ]
          );
        } else {
          Alert.alert(
            'Error',
            postError.message || 'Failed to create post. Please try again.'
          );
        }
        throw postError;
      }
    } catch (error: any) {
      console.error('Failed to create post:', error);

      if (error.message.includes('Network error')) {
        Alert.alert(
          'Network Error',
          'Unable to connect to the server. Please check your connection and try again.'
        );
      } else if (error.response?.status === 401) {
        Alert.alert(
          'Authentication Error',
          'Your session has expired. Please log in again.'
        );
      } else {
        Alert.alert(
          'Error',
          error.message || 'Failed to create post. Please try again.'
        );
      }

      setError(error.message || 'Failed to create post');
    } finally {
      setIsPosting(false);
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#000000' : '#FFFFFF',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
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
      color: isDark ? '#FFFFFF' : '#000000',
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
    disabledButton: {
      opacity: 0.5,
    },
    postButtonText: {
      color: '#FFFFFF',
      fontFamily: 'Roobert-Medium',
      fontSize: 16,
    },
    toolbar: {
      flexDirection: 'row',
      padding: 8,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
      backgroundColor: isDark ? '#1A1A1A' : '#F5F5F5',
    },
    toolbarButton: {
      width: 40,
      height: 40,
      justifyContent: 'center',
      alignItems: 'center',
      marginHorizontal: 4,
      borderRadius: 20,
    },
    activeToolbarButton: {
      backgroundColor: isDark ? '#262626' : '#E5E5E5',
    },
    content: {
      flex: 1,
      padding: 16,
    },
    titleInput: {
      color: isDark ? '#FFFFFF' : '#000000',
      fontFamily: 'Roobert-Medium',
      fontSize: 24,
      fontWeight: '600',
      marginBottom: 16,
      textAlignVertical: 'top',
    },
    bodyInput: {
      flex: 1,
      color: isDark ? '#FFFFFF' : '#000000',
      fontFamily: 'Roobert-Regular',
      fontSize: 16,
      textAlignVertical: 'top',
      minHeight: 120,
    },
    footer: {
      padding: 16,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#262626' : '#E5E5E5',
    },
    footerContent: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    footerText: {
      color: isDark ? '#A3A3A3' : '#737373',
      fontFamily: 'Roobert-Regular',
      fontSize: 14,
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
    dispatchButton: {
      backgroundColor: isDark ? '#262626' : '#F5F5F5',
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    dispatchButtonText: {
      color: isDark ? '#FFFFFF' : '#000000',
      fontFamily: 'Roobert-Regular',
      fontSize: 14,
    },
    wordCount: {
      position: 'absolute',
      bottom: 8,
      left: 16,
      color: isDark ? '#A3A3A3' : '#737373',
      fontFamily: 'Roobert-Regular',
      fontSize: 12,
    },
  });

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => {
              if (body.trim()) {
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
          style={[
            styles.postButton,
            (!body.trim() || isPosting || wordCount > WORD_LIMIT) &&
              styles.disabledButton,
          ]}
          onPress={handlePost}
          disabled={!body.trim() || isPosting || wordCount > WORD_LIMIT}
        >
          {isPosting ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.postButtonText}>Post</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <ScrollView style={{ flex: 1 }}>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="What's on your mind?"
            placeholderTextColor={isDark ? '#A3A3A3' : '#737373'}
            style={styles.bodyInput}
            multiline
            autoFocus
          />
        </ScrollView>
        <Text
          style={[
            styles.wordCount,
            wordCount > WORD_LIMIT && { color: '#FF3B30' },
          ]}
        >
          {wordCount}/{WORD_LIMIT} words
        </Text>
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.footer}>
        <View style={styles.footerContent}>
          <Text style={styles.footerText}>
            {user?.username} • {format(new Date(), 'MMM d, yyyy')}
          </Text>
          <TouchableOpacity
            style={styles.dispatchButton}
            onPress={() =>
              navigation.navigate('LongFormPostCreator', {
                initialContent: body,
              })
            }
          >
            <Text style={styles.dispatchButtonText}>Create a dispatch</Text>
            <Icon
              name="chevron-right"
              type="material-community"
              color={isDark ? '#FFFFFF' : '#000000'}
              size={20}
            />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default TextPostCreatorScreen;

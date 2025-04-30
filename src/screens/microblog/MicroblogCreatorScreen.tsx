import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import postService from '../services/postService';
import { MainStackScreenProps } from '../types/navigation';
import { titleCase } from '../utils/textUtils';
import { router } from 'expo-router';

type Props = MainStackScreenProps<'MicroblogCreator'>;

const MicroblogCreatorScreen = ({ navigation }: Props) => {
  const { themeMode } = useTheme();
  const { user } = useAuth();
  const isDark = themeMode === 'dark';
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [wordCount, setWordCount] = useState(0);
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formatting, setFormatting] = useState<
    Array<{
      type: 'bold' | 'italic' | 'underline' | 'link';
      start: number;
      end: number;
      url?: string;
    }>
  >([]);

  const handlePost = async () => {
    if (!content.trim() || isPosting || wordCount > 2000) return;

    try {
      console.log('Attempting to create post with content:', content.trim());
      setError(null);
      setIsPosting(true);

      const post = await postService.createTextPost({
        mediaType: 'text',
        content: {
          type: 'text',
          title: titleCase(title.trim()),
          body: content.trim(),
          format: 'longform',
          formatting,
        },
        attachments: [],
        hashtags: [],
        mentions: [],
      });

      console.log('Post created successfully:', post);
      // navigation.navigate('Home', { refresh: true });
      router.push({
        pathname: '/(app)/(stacks)/(tabs)',
        params: { refresh: true },
      });
    } catch (error: any) {
      setError(error.message || 'Failed to create post');
      console.error('Failed to create post:', error);
    } finally {
      setIsPosting(false);
    }
  };

  const applyFormatting = (type: 'bold' | 'italic' | 'underline' | 'link') => {
    const selection = {
      start: content.length,
      end: content.length,
    };

    if (selection.start !== selection.end) {
      setFormatting([
        ...formatting,
        {
          type,
          start: selection.start,
          end: selection.end,
          ...(type === 'link' ? { url: '' } : {}),
        },
      ]);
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
      opacity: !content.trim() || isPosting || wordCount > 2000 ? 0.5 : 1,
    },
    postButtonText: {
      color: '#FFFFFF',
      fontFamily: 'Roobert-Medium',
      fontSize: 16,
    },
    content: {
      flex: 1,
      padding: 16,
    },
    titleInput: {
      color: isDark ? '#FFFFFF' : '#000000',
      fontFamily: 'Roobert-Medium',
      fontSize: 24,
      marginBottom: 16,
    },
    input: {
      flex: 1,
      color: isDark ? '#FFFFFF' : '#000000',
      fontFamily: 'Roobert-Regular',
      fontSize: 18,
      lineHeight: 28,
      textAlignVertical: 'top',
      minHeight: 300,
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
      color: '#FF3B30',
      fontFamily: 'Roobert-Regular',
      fontSize: 14,
    },
    formatBar: {
      flexDirection: 'row',
      padding: 16,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#262626' : '#E5E5E5',
      gap: 24,
    },
    formatButton: {
      opacity: 0.7,
    },
  });

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon
              name="close"
              type="material-community"
              color={isDark ? '#FFFFFF' : '#000000'}
              size={24}
            />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New Microblog</Text>
        </View>
        <TouchableOpacity
          style={styles.postButton}
          onPress={handlePost}
          disabled={!content.trim() || isPosting || wordCount > 2000}
        >
          <Text style={styles.postButtonText}>Post</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <TextInput
          value={title}
          onChangeText={(text) => setTitle(titleCase(text))}
          placeholder="Add title..."
          placeholderTextColor={isDark ? '#A3A3A3' : '#737373'}
          style={styles.titleInput}
        />
        <TextInput
          value={content}
          onChangeText={(text) => {
            setContent(text);
            setWordCount(
              text
                .trim()
                .split(/\s+/)
                .filter((word) => word.length > 0).length
            );
          }}
          placeholder="Write your story..."
          placeholderTextColor={isDark ? '#A3A3A3' : '#737373'}
          style={styles.input}
          multiline
          autoFocus
        />
      </ScrollView>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.formatBar}>
        <TouchableOpacity
          style={styles.formatButton}
          onPress={() => applyFormatting('bold')}
        >
          <Icon
            name="format-bold"
            type="material-community"
            color={isDark ? '#FFFFFF' : '#000000'}
            size={24}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.formatButton}
          onPress={() => applyFormatting('italic')}
        >
          <Icon
            name="format-italic"
            type="material-community"
            color={isDark ? '#FFFFFF' : '#000000'}
            size={24}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.formatButton}
          onPress={() => applyFormatting('underline')}
        >
          <Icon
            name="format-underline"
            type="material-community"
            color={isDark ? '#FFFFFF' : '#000000'}
            size={24}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.formatButton}
          onPress={() => applyFormatting('link')}
        >
          <Icon
            name="link"
            type="material-community"
            color={isDark ? '#FFFFFF' : '#000000'}
            size={24}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <View style={styles.footerContent}>
          <Text style={styles.footerText}>
            Posted by {user?.username} • {format(new Date(), 'MMM d, yyyy')}
          </Text>
          <Text
            style={[styles.footerText, wordCount > 2000 && styles.errorText]}
          >
            {wordCount}/2000 words
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default MicroblogCreatorScreen;

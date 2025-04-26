import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import ParsedText from 'react-native-parsed-text';
import HashtagText from '../Common/HashtagText';
import AutoScaleImage from '../Common/AutoScaleImage';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Post, TextPost } from '../../types/post';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import ProfileAvatar from '../Common/ProfileAvatar';
import {
  extractSocialMediaContent,
  getSocialMediaPreviewUrl,
} from '../../utils/socialMediaUtils';
import VimeoThumbnail from './VimeoThumbnail';
import TwitterPreview from './TwitterPreview';
import { router } from 'expo-router';

interface TextPostPreviewProps {
  post: Post;
  onRefresh?: (post: Post) => void;
}

const TextPostPreview: React.FC<TextPostPreviewProps> = ({
  post,
  onRefresh,
}) => {
  const { width: SCREEN_WIDTH } = useWindowDimensions();

  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const { user } = useAuth();
  const [isLiking, setIsLiking] = useState(false);
  const [fallbackImage, setFallbackImage] = useState(false);

  const toProfilePictureNull = useCallback(
    (picture?: string | null): string | undefined => picture || undefined,
    []
  );

  // Initialize with normalized content
  const [localPost, setLocalPost] = useState<Post>(() => {
    // First normalize the base post fields
    const normalizedPost = {
      ...post,
      updatedAt: post.updatedAt || post.createdAt,
      likes: post.likes || [],
      comments: post.comments || [],
      likesCount: post.likesCount || 0,
      commentsCount: post.commentsCount || 0,
      liked: post.liked || false,
      user: {
        _id: post.user?._id || '',
        username: post.user?.username || 'Unknown User',
        profilePicture: post.user?.profilePicture,
      },
    };

    // Handle different content structures
    if (post.content?.type === 'text') {
      // New format with content object
      return {
        ...normalizedPost,
        content: post.content as TextPost,
      };
    } else if (post.title || post.body) {
      // Legacy format with direct title/body
      return {
        ...normalizedPost,
        content: {
          type: 'text' as const,
          title: post.title || '',
          body: post.body || '',
        },
      };
    }

    // Default empty text post
    return {
      ...normalizedPost,
      content: {
        type: 'text' as const,
        title: '',
        body: '',
      },
    };
  });

  const getTextContent = (): { title: string; body: string } => {
    if (localPost.content?.type === 'text') {
      return {
        title: localPost.content.title || '',
        body: localPost.content.body || '',
      };
    }
    return {
      title: localPost.title || '',
      body: localPost.body || '',
    };
  };

  const { title, body } = getTextContent();

  const handleHashtagPress = (hashtag: string) => {
    // Remove # if present
    const cleanTag = hashtag.startsWith('#') ? hashtag.substring(1) : hashtag;

    // Navigate directly to the HashtagResults screen for simplicity
    router.push(`/(app)/(main)/hashtag-results?tag=${cleanTag}`);
    // router.push('HashtagResults', { tag: cleanTag });
  };

  const handleUserTagPress = (userTag: string) => {
    // Remove the @ symbol
    const username = userTag.substring(1);
    // Navigate to user profile by username
    router.push(`/(app)/(settings)/profile?username=${username}`);
    // navigation.navigate('UserProfile', { username });
  };

  const renderFormattedText = (
    text: string,
    formatting?: Array<{
      type: 'bold' | 'italic' | 'list' | 'quote';
      start: number;
      end: number;
    }>
  ) => {
    if (!formatting || formatting.length === 0) {
      return (
        <ParsedText
          style={[styles.body, { color: isDark ? '#fff' : '#444' }]}
          parse={[
            {
              pattern: /#([^\s#]+)/g,
              style: [
                styles.hashtag,
                { color: isDark ? '#ae52e3' : '#ae25e3' },
              ],
              onPress: handleHashtagPress,
            },
            {
              pattern: /@([^\s@]+)/g,
              style: [
                styles.userTag,
                { color: isDark ? '#0F62FE' : '#0A84FF' },
              ],
              onPress: handleUserTagPress,
            },
          ]}
        >
          {text}
        </ParsedText>
      );
    }

    // Sort formatting by start position
    const sortedFormatting = [...formatting].sort((a, b) => a.start - b.start);
    const textParts: JSX.Element[] = [];
    let lastIndex = 0;

    sortedFormatting.forEach((format, idx) => {
      // Add unformatted text before this format
      if (format.start > lastIndex) {
        textParts.push(
          <ParsedText
            key={`text-${idx}`}
            style={[styles.body, { color: isDark ? '#fff' : '#444' }]}
            parse={[
              {
                pattern: /#([^\s#]+)/g,
                style: [
                  styles.hashtag,
                  { color: isDark ? '#ae52e3' : '#ae25e3' },
                ],
                onPress: handleHashtagPress,
              },
              {
                pattern: /@([^\s@]+)/g,
                style: [
                  styles.userTag,
                  { color: isDark ? '#0F62FE' : '#0A84FF' },
                ],
                onPress: handleUserTagPress,
              },
            ]}
          >
            {text.slice(lastIndex, format.start)}
          </ParsedText>
        );
      }

      // Add formatted text
      const style: any = {};

      if (format.type === 'bold') {
        style.fontWeight = 'bold';
      } else if (format.type === 'italic') {
        style.fontStyle = 'italic';
      } else if (format.type === 'list') {
        style.marginLeft = 20;
      } else if (format.type === 'quote') {
        (style.borderLeftWidth = 2), (style.borderLeftColor = '#ae52e3');
        style.paddingLeft = 10;
      }

      textParts.push(
        <ParsedText
          key={`format-${idx}`}
          style={[styles.body, style, { color: isDark ? '#fff' : '#444' }]}
          parse={[
            {
              pattern: /#([^\s#]+)/g,
              style: [
                styles.hashtag,
                { color: isDark ? '#ae52e3' : '#ae25e3' },
              ],
              onPress: handleHashtagPress,
            },
            {
              pattern: /@([^\s@]+)/g,
              style: [
                styles.userTag,
                { color: isDark ? '#0F62FE' : '#0A84FF' },
              ],
              onPress: handleUserTagPress,
            },
          ]}
        >
          {text.slice(format.start, format.end)}
        </ParsedText>
      );

      lastIndex = format.end;
    });

    // Add any remaining unformatted text
    if (lastIndex < text.length) {
      textParts.push(
        <ParsedText
          key="text-end"
          style={[styles.body, { color: isDark ? '#fff' : '#444' }]}
          parse={[
            {
              pattern: /#([^\s#]+)/g,
              style: [
                styles.hashtag,
                { color: isDark ? '#ae52e3' : '#ae25e3' },
              ],
              onPress: handleHashtagPress,
            },
            {
              pattern: /@([^\s@]+)/g,
              style: [
                styles.userTag,
                { color: isDark ? '#0F62FE' : '#0A84FF' },
              ],
              onPress: handleUserTagPress,
            },
          ]}
        >
          {text.slice(lastIndex)}
        </ParsedText>
      );
    }

    return textParts;
  };

  const displayText = title || body;
  if (!displayText) {
    return null; // Don't render empty posts
  }

  // Extract social media content
  const { cleanedText, match } = extractSocialMediaContent(displayText);
  const words = cleanedText.split(/\s+/).filter(Boolean);
  const isLongForm =
    localPost.content?.type === 'text' &&
    localPost.content.format === 'longform';
  const truncatedText = words.slice(0, match ? 15 : 50).join(' ');
  const hasMoreWords = words.length > (match ? 15 : 50);

  const handlePress = () => {
    router.push(`/(app)/(main)/post?postId=${localPost._id}`);
  };

  const handleLongPress = () => {
    router.push(`/(app)/(main)/post?postId=${localPost._id}`);
  };

  return (
    <Pressable
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#000' : '#fff',
          borderWidth: 1,
          borderColor: isDark ? '#333' : '#ddd',
        },
      ]}
      onPress={handlePress}
      onLongPress={handleLongPress}
      delayLongPress={200}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.userInfo}
          onPress={() => {
            if (localPost.user?._id && localPost.user?.username) {
              router.push(
                `/(app)/(settings)/profile?userId=${localPost.user._id}&username=${localPost.user.username}`
              );
            }
          }}
        >
          <ProfileAvatar
            username={localPost.user?.username ?? 'Unknown User'}
            profilePicture={toProfilePictureNull(
              localPost.user?.profilePicture
            )}
            size={30}
            containerStyle={styles.avatar}
            updatedAt={localPost.updatedAt}
          />
          <Text style={[styles.username, { color: isDark ? '#fff' : '#000' }]}>
            {localPost.user?.username ?? 'Unknown User'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.content, match && styles.socialMediaContent]}>
        {title && (
          <Text style={[styles.title, { color: isDark ? '#fff' : '#000' }]}>
            {title}
          </Text>
        )}
        {isLongForm && localPost.content?.type === 'text' ? (
          renderFormattedText(truncatedText, localPost.content.formatting)
        ) : (
          <View>
            <HashtagText
              text={truncatedText}
              style={{
                ...styles.body,
                color: isDark ? '#fff' : '#444',
              }}
              hashtagStyle={{
                ...styles.hashtag,
                color: isDark ? '#ae52e3' : '#ae25e3',
              }}
              onHashtagPress={handleHashtagPress}
            />
            {hasMoreWords && (
              <Text style={[styles.body, { color: isDark ? '#fff' : '#444' }]}>
                {' ... Read More'}
              </Text>
            )}
          </View>
        )}
        {match && (
          <View style={styles.thumbnailContainer}>
            {match.type === 'youtube' && (
              <>
                <AutoScaleImage
                  source={{
                    uri: fallbackImage
                      ? `https://img.youtube.com/vi/${match.id}/hqdefault.jpg`
                      : `https://img.youtube.com/vi/${match.id}/maxresdefault.jpg`,
                  }}
                  width={SCREEN_WIDTH - 32}
                  style={styles.thumbnail}
                  onError={() => setFallbackImage(true)}
                />
                <View style={styles.playButtonOverlay}>
                  <MaterialCommunityIcons
                    name="play-circle"
                    size={64}
                    color="#ffffff"
                  />
                </View>
              </>
            )}
            {match.type === 'vimeo' && (
              <VimeoThumbnail
                videoId={match.id}
                width={SCREEN_WIDTH - 32}
                style={styles.thumbnail}
              />
            )}
            {match.type === 'tiktok' && (
              <>
                <View
                  style={[styles.placeholderContainer, { aspectRatio: 9 / 16 }]}
                >
                  <MaterialCommunityIcons
                    name="music-note"
                    size={48}
                    color="#ffffff"
                  />
                  <Text style={styles.placeholderText}>TikTok Video</Text>
                </View>
              </>
            )}
            {match.type === 'twitter' && <TwitterPreview tweetId={match.id} />}
            {match.type === 'instagram' && (
              <View
                style={[styles.placeholderContainer, styles.errorContainer]}
              >
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={48}
                  color="#FF453A"
                />
                <Text style={styles.errorText}>
                  Instagram links are not currently supported
                </Text>
                <Text style={styles.errorSubtext}>
                  Please share content directly on Vestige instead
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={[styles.timestamp, { color: isDark ? '#999' : '#666' }]}>
          {localPost.content?.location
            ? `${localPost.content.location} | `
            : ''}
          {new Date(localPost.createdAt).toLocaleDateString()}
        </Text>
        <Text style={[styles.readMore, { color: isDark ? '#999' : '#666' }]}>
          See All
        </Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  hashtag: {
    fontWeight: '600',
  },
  userTag: {
    fontWeight: '600',
  },
  socialMediaContent: {
    gap: 8,
  },
  thumbnailContainer: {
    width: '100%',
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
  },
  thumbnail: {
    width: '100%',
    height: undefined,
  },
  playButtonOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  placeholderContainer: {
    width: '100%',
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
    minHeight: 200,
    gap: 8,
  },
  placeholderText: {
    color: '#ffffff',
    fontFamily: 'Roobert-Regular',
    fontSize: 16,
  },
  errorContainer: {
    backgroundColor: '#1C1C1E',
  },
  errorText: {
    color: '#ffffff',
    fontFamily: 'Roobert-Medium',
    fontSize: 16,
    textAlign: 'center',
  },
  errorSubtext: {
    color: '#ffffff99',
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    textAlign: 'center',
  },
  container: {
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderColor: '#000',
    borderStyle: 'solid',
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    borderRadius: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#ae52e3',
  },
  username: {
    fontFamily: 'Roobert-Regular',
    fontSize: 16,
    fontWeight: '600',
  },
  timestamp: {
    fontFamily: 'Roobert-Regular',
    fontSize: 12,
    letterSpacing: 0.2,
    color: '#666',
  },
  content: {
    padding: 8,
    gap: 8,
  },
  title: {
    fontFamily: 'Roobert-Medium',
    fontSize: 24,
    fontWeight: '600',
    lineHeight: 32,
  },
  body: {
    fontFamily: 'Roobert-Regular',
    fontSize: 16,
    lineHeight: 24,
  },
  readMore: {
    fontFamily: 'Roobert-Regular',
    color: '#666',
    fontWeight: '600',
    fontSize: 13,
    marginLeft: 8,
    letterSpacing: 0.2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 8,
  },
});

export default TextPostPreview;

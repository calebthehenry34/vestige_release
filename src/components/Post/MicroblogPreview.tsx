import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { Text } from '@rneui/themed';
import { Post } from '../../types/post';
import ProfileAvatar from '../Common/ProfileAvatar';
import { useTheme } from '../../context/ThemeContext';

interface MicroblogPreviewProps {
  post: Post;
  onPress?: () => void;
}

const { width } = Dimensions.get('window');
const PADDING = 16;
const CONTENT_WIDTH = width - PADDING * 2;

const MicroblogPreview: React.FC<MicroblogPreviewProps> = ({
  post,
  onPress,
}) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';

  const styles = StyleSheet.create({
    container: {
      width: '100%',
      backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF',
      borderRadius: 12,
      marginBottom: 0,
      overflow: 'hidden',
    },
    content: {
      padding: PADDING,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    userInfo: {
      marginLeft: 12,
      flex: 1,
    },
    username: {
      fontSize: 14,
      fontFamily: 'Roobert-Medium',
      color: isDark ? '#FFFFFF' : '#000000',
    },
    date: {
      fontSize: 12,
      color: '#666666',
      fontFamily: 'Roobert-Regular',
    },
    title: {
      fontSize: 18,
      fontFamily: 'Roobert-SemiBold',
      color: isDark ? '#FFFFFF' : '#000000',
      marginBottom: 8,
    },
    preview: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#E0E0E0' : '#333333',
      marginBottom: 12,
      lineHeight: 20,
    },
    coverImage: {
      width: CONTENT_WIDTH,
      height: CONTENT_WIDTH * 0.5,
      borderRadius: 8,
      marginBottom: 12,
    },
  });

  const getCoverImageUrl = (): string | null => {
    if (
      post.content?.type === 'microblog' &&
      post.content.coverImage?.variants?.medium?.urls?.jpeg
    ) {
      return post.content.coverImage.variants.medium.urls.jpeg;
    }
    return null;
  };

  const getPreviewText = (): string => {
    if (post.content?.type === 'microblog') {
      return post.content.body.length > 120
        ? post.content.body.substring(0, 120) + '...'
        : post.content.body;
    }
    return '';
  };

  const coverImageUrl = getCoverImageUrl();
  const previewText = getPreviewText();

  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      <View style={styles.content}>
        <View style={styles.header}>
          <ProfileAvatar
            size={40}
            profilePicture={post.user.profilePicture || null}
            username={post.user.username}
            updatedAt={post.updatedAt}
          />
          <View style={styles.userInfo}>
            <Text style={styles.username}>{post.user.username}</Text>
            <Text style={styles.date}>
              {new Date(post.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>

        {post.content?.type === 'microblog' && (
          <>
            <Text style={styles.title}>{post.content.title}</Text>
            {coverImageUrl && (
              <Image
                source={{ uri: coverImageUrl }}
                style={styles.coverImage}
                resizeMode="cover"
              />
            )}
            <Text style={styles.preview}>{previewText}</Text>
          </>
        )}
      </View>
    </TouchableOpacity>
  );
};

export default MicroblogPreview;

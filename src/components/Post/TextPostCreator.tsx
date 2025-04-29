import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
// import MicroblogInput from './MicroblogInput';
import TextPostInput from './TextPostInput';
import { Post } from '../../types/post';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { postService } from '../../services/postService';
import MicroblogInput from '@/src/screens/microblog/MicroblogInput';

interface TextPostCreatorProps {
  isDark: boolean;
  username: string;
  profileImage?: string;
  onClose: () => void;
  onPostCreated: (post: Post) => void;
}

const TextPostCreator: React.FC<TextPostCreatorProps> = ({
  isDark,
  username,
  profileImage,
  onClose,
  onPostCreated,
}) => {
  const [activeTab, setActiveTab] = useState<'text' | 'microblog'>('text');

  const handleAddPhoto = () => {
    // TODO: Implement photo handling
  };

  const handleAddLink = () => {
    // TODO: Implement link handling
  };

  const initial = username ? username.charAt(0).toUpperCase() : '?';

  return (
    <View style={styles.container}>
      {/* User Profile Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: isDark ? '#1a1a1a' : '#f5f5f5' },
        ]}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={onClose} style={styles.backButton}>
            <MaterialCommunityIcons
              name="chevron-left"
              size={32}
              color={isDark ? '#fff' : '#000'}
            />
          </TouchableOpacity>
          <View style={styles.profileContainer}>
            {profileImage ? (
              <Image
                source={{ uri: profileImage }}
                style={styles.profileImage}
              />
            ) : (
              <View
                style={[
                  styles.profilePlaceholder,
                  { backgroundColor: isDark ? '#333' : '#ddd' },
                ]}
              >
                <Text
                  style={[
                    styles.profileInitial,
                    { color: isDark ? '#fff' : '#000' },
                  ]}
                >
                  {initial}
                </Text>
              </View>
            )}
            <Text
              style={[styles.username, { color: isDark ? '#fff' : '#000' }]}
            >
              {username || 'Anonymous'}
            </Text>
          </View>
        </View>
      </View>

      {/* Tab Selector */}
      <View
        style={[
          styles.tabContainer,
          { backgroundColor: isDark ? '#1a1a1a' : '#f5f5f5' },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'text' && [
              styles.activeTab,
              { borderBottomColor: isDark ? '#fff' : '#000' },
            ],
          ]}
          onPress={() => setActiveTab('text')}
        >
          <Text
            style={[
              styles.tabText,
              { color: isDark ? '#fff' : '#000' },
              activeTab === 'text' && styles.activeTabText,
            ]}
          >
            Text Post
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'microblog' && [
              styles.activeTab,
              { borderBottomColor: isDark ? '#fff' : '#000' },
            ],
          ]}
          onPress={() => setActiveTab('microblog')}
        >
          <Text
            style={[
              styles.tabText,
              { color: isDark ? '#fff' : '#000' },
              activeTab === 'microblog' && styles.activeTabText,
            ]}
          >
            Microblog
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View
        style={[styles.content, { backgroundColor: isDark ? '#000' : '#fff' }]}
      >
        {activeTab === 'text' ? (
          <TextPostInput
            isDark={isDark}
            onShare={async (text) => {
              try {
                const trimmedText = text.trim();
                if (!trimmedText) {
                  Alert.alert('Error', 'Please enter some text for your post');
                  return;
                }

                const post = await postService.createTextPost({
                  body: trimmedText,
                  attachments: [],
                  hashtags: [], // Extract hashtags from text if needed
                  mentions: [], // Extract mentions from text if needed
                });

                // Normalize the response before passing to parent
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
                  content: {
                    type: 'text' as const,
                    body: trimmedText,
                  },
                };
                onPostCreated(post);
                onClose();
              } catch (error) {
                console.error('Error creating post:', error);
                Alert.alert(
                  'Error',
                  'Failed to create post. Please try again.'
                );
              }
            }}
          />
        ) : (
          <MicroblogInput
            isDark={isDark}
            username={username}
            profileImage={profileImage}
            onClose={onClose}
            onPostCreated={onPostCreated}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(128,128,128,0.2)',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 16,
    marginLeft: -8,
  },
  profileContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  profilePlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInitial: {
    fontSize: 20,
    fontWeight: '600',
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(128,128,128,0.2)',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
  },
  activeTabText: {
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
});

export default TextPostCreator;

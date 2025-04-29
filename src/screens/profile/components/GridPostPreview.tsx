import React, { useState, useEffect } from 'react';
import {
  View,
  Image,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Text,
} from 'react-native';
import { getCachedImage } from '../../../utils/ImageCacheService';
import SkeletonLoader from '../../../components/Common/SkeletonLoader';
import Icon from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../../context/ThemeContext';
import type { Post } from '../../../types/post';

// Define grid dimensions for consistency
const { width } = Dimensions.get('window');
const GRID_SPACING = 10;
const NUM_COLUMNS = 2;
const GRID_ITEM_WIDTH =
  (width - GRID_SPACING * (NUM_COLUMNS + 1)) / NUM_COLUMNS;
const GRID_ITEM_HEIGHT = GRID_ITEM_WIDTH;

interface Props {
  post: Post;
  onPress: () => void;
}

/**
 * GridPostPreview component that displays a post thumbnail in a grid layout
 * Uses optimized image loading with skeleton placeholders
 */
const GridPostPreview: React.FC<Props> = ({ post, onPress }) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Determine if post is a video
  const isVideoContent =
    post.content?.type === 'video' ||
    (post.content?.type === 'media' && post.content.mediaType === 'video') ||
    post.mediaType === 'video';

  // Create styles with theme support
  const styles = React.useMemo(() => createStyles(isDark), [isDark]);

  useEffect(() => {
    let isMounted = true;

    const loadImage = async () => {
      try {
        setLoading(true);
        setError(false);

        // Try to find the best image URL from the post
        let imageSource: string | null = null;

        // Check different possible image sources in order of preference
        if (post.content?.type === 'video' && post.content.thumbnailUri) {
          imageSource = await getCachedImage(post.content.thumbnailUri);
        } else if (
          post.content?.type === 'media' &&
          post.content.mediaItems?.[0]
        ) {
          // Try to get thumbnail from variants first
          if (post.content.mediaItems[0].variants?.thumbnail?.urls?.jpeg) {
            imageSource = await getCachedImage(
              post.content.mediaItems[0].variants.thumbnail.urls.jpeg
            );
          }
          // Fall back to medium size
          else if (post.content.mediaItems[0].variants?.medium?.urls?.jpeg) {
            imageSource = await getCachedImage(
              post.content.mediaItems[0].variants.medium.urls.jpeg
            );
          }
          // Fall back to direct URL
          else if (post.content.mediaItems[0].url) {
            imageSource = await getCachedImage(post.content.mediaItems[0].url);
          }
        }
        // Legacy formats
        else if (post.mediaItems?.[0]) {
          if (post.mediaItems[0].variants?.thumbnail?.urls?.jpeg) {
            imageSource = await getCachedImage(
              post.mediaItems[0].variants.thumbnail.urls.jpeg
            );
          } else if (post.mediaItems[0].url) {
            imageSource = await getCachedImage(post.mediaItems[0].url);
          }
        }

        if (isMounted) {
          setImageUrl(imageSource);
          setLoading(false);
        }
      } catch (error) {
        console.error('[GridPostPreview] Error loading image:', error);
        if (isMounted) {
          setError(true);
          setLoading(false);
        }
      }
    };

    loadImage();

    return () => {
      isMounted = false;
    };
  }, [post._id]); // Reload if post ID changes

  // Render placeholder for missing images
  const renderPlaceholder = () => (
    <View style={[styles.content, styles.placeholderContainer]}>
      <Icon
        name="image-outline"
        size={32}
        color={isDark ? '#555555' : '#CCCCCC'}
      />
      {typeof post._id === 'string' && post._id.includes('temp-media') && (
        <Text style={styles.debugText}>temp</Text>
      )}
    </View>
  );

  // Render the content of the grid item
  const renderContent = () => {
    // Show skeleton loader while loading
    if (loading) {
      return (
        <View style={styles.content}>
          <SkeletonLoader
            style={styles.skeletonStyle}
            width={GRID_ITEM_WIDTH}
            height={GRID_ITEM_HEIGHT}
            borderRadius={12}
          />
        </View>
      );
    }

    // Show placeholder if no image or error
    if (!imageUrl || error) {
      return renderPlaceholder();
    }

    // Show the actual image
    return (
      <View style={styles.content}>
        <Image
          source={{ uri: imageUrl }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setError(true)}
        />
        {isVideoContent && (
          <View style={styles.videoIndicator}>
            <Icon name="play-circle" size={32} color="#FFFFFF" />
          </View>
        )}
      </View>
    );
  };

  return (
    <TouchableOpacity
      style={[styles.container, { height: GRID_ITEM_HEIGHT }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {renderContent()}
    </TouchableOpacity>
  );
};

// Create styles with theme support
const createStyles = (isDark: boolean) =>
  StyleSheet.create({
    container: {
      width: GRID_ITEM_WIDTH,
      backgroundColor: isDark ? '#000000' : '#FFFFFF',
      overflow: 'hidden',
      borderRadius: 12,
      margin: GRID_SPACING / 2,
    },
    content: {
      flex: 1,
      backgroundColor: isDark ? '#000000' : '#F5F5F5',
    },
    image: {
      width: '100%',
      height: '100%',
    },
    skeletonStyle: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    },
    placeholderContainer: {
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: isDark ? '#111111' : '#EEEEEE',
    },
    videoIndicator: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.3)',
    },
    debugText: {
      fontSize: 8,
      color: isDark ? '#555555' : '#AAAAAA',
      position: 'absolute',
      bottom: 4,
      right: 4,
    },
  });

export default GridPostPreview;

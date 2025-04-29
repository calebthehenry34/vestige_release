import React, { useEffect, useState, useRef, memo } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { VideoView, useVideoPlayer, VideoPlayer } from 'expo-video';
import { Post } from '../types/post';
import { postService } from '../services/postService';

const { height } = Dimensions.get('window');

interface VideoItemProps {
  post: Post;
  isActive: boolean;
}

const VideoItem: React.FC<VideoItemProps> = memo(
  ({ post, isActive }) => {
    const videoUri =
      post.content?.type === 'media'
        ? post.content.mediaItems[0]?.variants.original.urls.video
        : undefined;

    if (!videoUri) return null;

    const player = useVideoPlayer(videoUri);

    useEffect(() => {
      player.loop = true;
      player.muted = false;
      if (isActive) {
        player.play();
      } else {
        player.pause();
      }
      return () => {
        player.pause();
      };
    }, [isActive, player]);

    return (
      <View style={styles.videoContainer}>
        <VideoView player={player} style={styles.video} contentFit="cover" />
      </View>
    );
  },
  (prevProps, nextProps) => {
    // Only re-render if isActive changes or if the post content changes
    return (
      prevProps.isActive === nextProps.isActive &&
      prevProps.post._id === nextProps.post._id
    );
  }
);

const ShortFormVideoScreen = () => {
  const [videos, setVideos] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const response = await postService.getExplorePosts();
        // Filter for video posts only
        const videoPosts = response.posts.filter(
          (post) =>
            post.content?.type === 'media' && post.content.mediaType === 'video'
        );
        setVideos(videoPosts);
      } catch (error) {
        console.error('Error fetching videos:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchVideos();
  }, []);

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      const index = viewableItems[0].index;
      setCurrentIndex(index);
    }
  }).current;

  const renderItem = ({ item, index }: { item: Post; index: number }) => (
    <VideoItem post={item} isActive={index === currentIndex} />
  );

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={videos}
        renderItem={renderItem}
        keyExtractor={(item) => item._id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{
          itemVisiblePercentThreshold: 50,
        }}
        getItemLayout={(_, index) => ({
          length: height,
          offset: height * index,
          index,
        })}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  videoContainer: {
    height: height,
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
});

export default ShortFormVideoScreen;

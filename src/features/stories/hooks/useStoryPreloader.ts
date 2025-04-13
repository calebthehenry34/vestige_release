import { useCallback, useEffect, useRef } from 'react';
import { Image } from 'react-native';
import { Story } from '../../../types/story';

export const useStoryPreloader = (stories: Story[], currentIndex: number) => {
  const preloadedStories = useRef<Set<string>>(new Set());

  const preloadStory = useCallback(async (story: Story) => {
    if (!story?.media?.variants?.original || preloadedStories.current.has(story._id)) {
      return;
    }

    try {
      // For images, use Image.prefetch
      if (story.media.type === 'image') {
        const imageUrl = story.media.variants.original.urls.jpeg;
        if (imageUrl) {
          await Image.prefetch(imageUrl);
        }
      }
      // For videos, we'll let the Video component handle loading when it's rendered
      preloadedStories.current.add(story._id);
    } catch (error) {
      console.error('Error preloading story:', error);
    }
  }, []);

  const preloadNextStories = useCallback(async () => {
    // Preload next 2 stories
    for (let i = 1; i <= 2; i++) {
      const nextIndex = currentIndex + i;
      if (nextIndex < stories.length) {
        await preloadStory(stories[nextIndex]);
      }
    }
  }, [stories, currentIndex, preloadStory]);

  useEffect(() => {
    preloadNextStories();
  }, [currentIndex, preloadNextStories]);

  return {
    preloadedStories: preloadedStories.current,
  };
};

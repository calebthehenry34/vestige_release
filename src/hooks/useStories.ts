import { useState, useEffect, useCallback } from 'react';
import { StoryGroup } from '../types/story';
import storyService from '../services/storyService';

export const useStories = () => {
  // State for tracking deletion status
  const [isDeleting, setIsDeleting] = useState(false);
  const [stories, setStories] = useState<StoryGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStories = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const feedStories = await storyService.getFeedStories();
      setStories(feedStories);
    } catch (err) {
      console.error('Error loading stories:', err);
      setError('Failed to load stories');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStories();
  }, [loadStories]);

  const refresh = useCallback(async () => {
    await loadStories();
  }, [loadStories]);

  const deleteStory = useCallback(async (storyId: string) => {
    try {
      setIsDeleting(true);
      await storyService.deleteStory(storyId);
      
      // Update local state to remove the deleted story
      setStories(prevStories => {
        // Create new array to avoid mutating state
        return prevStories
          .map(group => {
            // Find and remove the story from this group
            const updatedStories = group.stories.filter(story => story._id !== storyId);
            
            // If no stories left in this group, remove the group
            if (updatedStories.length === 0) {
              return null;
            }
            
            // Return updated group
            return {
              ...group,
              stories: updatedStories,
              hasUnviewed: updatedStories.some(story => !story.isViewed)
            };
          })
          .filter((group): group is StoryGroup => group !== null);
      });
    } catch (err) {
      console.error('Error deleting story:', err);
      setError('Failed to delete story');
      throw err;
    } finally {
      setIsDeleting(false);
    }
  }, []);

  return {
    stories,
    isLoading,
    isDeleting,
    error,
    refresh,
    deleteStory,
  };
};

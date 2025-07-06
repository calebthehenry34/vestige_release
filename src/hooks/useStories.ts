import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import storyService from "../services/storyService";
import { StoryGroup } from "../types/story";

export const useStories = () => {
  const queryClient = useQueryClient();

  // Main query for stories
  const query = useQuery({
    queryKey: ["stories", "feed"],
    queryFn: () => storyService.getFeedStories(),
    // staleTime: 2 * 60 * 1000, // 2 minutes
    // gcTime: 5 * 60 * 1000, // 5 minutes (replaces cacheTime)
  });

  // Delete story mutation
  const deleteStoryMutation = useMutation({
    mutationFn: (storyId: string) => storyService.deleteStory(storyId),
    onMutate: async (storyId: string) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["stories", "feed"] });

      // Snapshot the previous value
      const previousStories = queryClient.getQueryData(["stories", "feed"]);

      // Optimistically update the cache
      queryClient.setQueryData(
        ["stories", "feed"],
        (old: StoryGroup[] = []) => {
          return old
            .map((group) => {
              // Find and remove the story from this group
              const updatedStories = group.stories.filter(
                (story) => story._id !== storyId
              );

              // If no stories left in this group, remove the group
              if (updatedStories.length === 0) {
                return null;
              }

              // Return updated group
              return {
                ...group,
                stories: updatedStories,
                hasUnviewed: updatedStories.some((story) => !story.isViewed),
              };
            })
            .filter((group): group is StoryGroup => group !== null);
        }
      );

      // Return a context object with the snapshotted value
      return { previousStories };
    },
    onError: (err, storyId, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousStories) {
        queryClient.setQueryData(["stories", "feed"], context.previousStories);
      }
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({ queryKey: ["stories", "feed"] });
    },
  });

  // Refresh function
  const refresh = () => {
    return query.refetch();
  };

  // Delete story function
  const deleteStory = (storyId: string) => {
    return deleteStoryMutation.mutateAsync(storyId);
  };

  return {
    stories: query.data || [],
    isLoading: query.isLoading,
    isDeleting: deleteStoryMutation.isPending,
    error: query.error?.message || deleteStoryMutation.error?.message || null,
    refresh,
    deleteStory,
    // Additional React Query states for more control
    isRefetching: query.isRefetching,
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
};

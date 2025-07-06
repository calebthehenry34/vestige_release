import { useQuery } from "@tanstack/react-query";
import { postService } from "../services/postService";
import storyService from "../services/storyService";

// Hook for fetching watch videos (general videos, excluding Sixes)
export const useWatchVideos = () => {
  return useQuery({
    queryKey: ["watchVideos"],
    queryFn: async () => {
      const response = await postService.getFeed({ limit: 10 });

      console.log("responseresponseresponseresponse", response);
      return response.posts.filter(
        (post) => post.mediaType === "video" || post.mediaType === "sharedVideo"
      );
    },
    // staleTime: 5 * 60 * 1000, // 5 minutes
    // gcTime: 10 * 60 * 1000, // 10 minutes (replaces cacheTime)
  });
};

// Hook for fetching stories (used in VideoFeed context)
export const useStoriesQuery = () => {
  return useQuery({
    queryKey: ["stories", "feed"],
    queryFn: () => storyService.getFeedStories(),
    // staleTime: 2 * 60 * 1000, // 2 minutes
    // gcTime: 5 * 60 * 1000, // 5 minutes (replaces cacheTime)
  });
};

import { AxiosError } from "axios"; // Import AxiosError for error handling
import { Platform } from "react-native";
import { ENDPOINTS, UPLOAD_TIMEOUT } from "../config"; // Import endpoints and timeout
import { Post, SimplifiedUser } from "../types/post"; // Import Post and SimplifiedUser types
import { Six, postToSix } from "../types/six";
import { api } from "./AxiosService"; // Import the configured 'api' instance directly
import { postService } from "./postService"; // Keep for other methods like likeSix, commentOnSix etc.

class SixesService {
  // Get a feed of six-second videos using the dedicated endpoint
  async getFeedSixes(page: number = 1, limit: number = 20): Promise<Six[]> {
    try {
      console.log(
        `[sixesService.getFeedSixes] Calling GET /posts/sixes/feed with page: ${page}, limit: ${limit}`
      );
      const response = await api.get("/posts/sixes/feed", {
        params: { page, limit },
      });

      // The backend now returns posts already filtered for mediaType: 'six'
      // We just need to convert them
      const sixes = response.data.posts
        .map((post: Post) => postToSix(post)) // Convert valid posts to Six objects
        .filter((six: Six | null): six is Six => six !== null); // Ensure conversion was successful

      console.log(
        `[sixesService.getFeedSixes] Found ${sixes.length} sixes from dedicated feed.`
      );
      return sixes;
    } catch (error: any) {
      // Add more detailed error logging
      console.error("Error fetching dedicated sixes feed:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        config: error.config, // Log request config
        stack: error.stack, // Log stack trace
      });
      // Re-throw a potentially more informative error if possible
      if (error.response?.data?.error) {
        throw new Error(`Failed to load sixes: ${error.response.data.error}`);
      }
      throw new Error(
        "Failed to load sixes. Please check connection or try again."
      );
    }
  }

  // Get all Sixes for a specific user
  async getUserSixes(
    userId: string,
    page: number = 1,
    limit: number = 50
  ): Promise<{ sixes: Six[]; user: SimplifiedUser | null }> {
    try {
      console.log(
        `[sixesService.getUserSixes] Calling GET /posts/user/${userId}/sixes`
      );
      const response = await api.get(`/posts/user/${userId}/sixes`, {
        params: { page, limit },
      });

      // The backend returns posts already filtered for mediaType: 'six'
      const sixes = response.data.posts
        .map((post: Post) => postToSix(post))
        .filter((six: Six | null): six is Six => six !== null);

      // Extract user info if available in the response (controller might add it)
      const user =
        response.data.user || (sixes.length > 0 ? sixes[0].user : null);

      console.log(
        `[sixesService.getUserSixes] Found ${sixes.length} sixes for user ${userId}.`
      );
      return { sixes, user }; // Return both sixes and user info
    } catch (error: any) {
      console.error(`Error fetching sixes for user ${userId}:`, {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      throw new Error(`Failed to load sixes for user ${userId}.`);
    }
  }

  // Get a specific six by ID (assuming it's stored as a Post) - Original Correct Version
  async getSix(sixId: string): Promise<Six | null> {
    try {
      const post = await postService.getPost(sixId);
      // Convert only if it's the correct mediaType ('video' or 'six')
      if (post.mediaType === "video" || (post as any).mediaType === "six") {
        return postToSix(post);
      }
      console.warn(
        `[sixesService.getSix] Fetched post ${sixId} is not mediaType 'video' or 'six'.`
      );
      return null;
    } catch (error) {
      console.error(`Error fetching six with ID ${sixId}:`, error);
      throw error;
    }
  }

  // Like a six (reuses post liking)
  async likeSix(sixId: string): Promise<Six | null> {
    try {
      const updatedPost = await postService.likePost(sixId);
      return postToSix(updatedPost); // Assumes the liked post is convertible
    } catch (error) {
      console.error(`Error liking six with ID ${sixId}:`, error);
      throw error;
    }
  }

  // Comment on a six (reuses post commenting)
  async commentOnSix(sixId: string, content: string): Promise<Six | null> {
    try {
      const updatedPost = await postService.addComment(sixId, content);
      // Convert back, assuming the commented post is still identifiable as a Six if needed elsewhere
      return postToSix(updatedPost);
    } catch (error) {
      console.error(`Error commenting on six with ID ${sixId}:`, error);
      throw error;
    }
  }

  // Mark a six as viewed (reuses post fetching)
  async viewSix(sixId: string): Promise<Six | null> {
    try {
      const post = await postService.getPost(sixId);
      // Convert only if it's the correct mediaType ('video' or 'six')
      if (post.mediaType === "video" || (post as any).mediaType === "six") {
        return postToSix(post);
      }
      return null;
    } catch (error) {
      console.error(`Error marking six as viewed with ID ${sixId}:`, error);
      throw error;
    }
  }

  // Create a new six-second video post using the dedicated /posts/six endpoint
  async createSix(
    videoUri: string,
    thumbnailUri: string,
    title?: string, // Title is optional for Sixes
    onProgress?: (progress: number) => void // Add progress callback
  ): Promise<Six | null> {
    try {
      console.log("[sixesService.createSix] Starting Six creation with:", {
        videoUri,
        thumbnailUri,
        title,
      });

      const formData = new FormData();

      // Prepare video file object
      const videoTimestamp = Date.now();
      const videoRandomId = Math.random().toString(36).substring(7);
      const isMovFile = videoUri.toLowerCase().endsWith(".mov");
      const videoFileObject = {
        uri: Platform.OS === "ios" ? videoUri.replace("file://", "") : videoUri,
        type: isMovFile ? "video/quicktime" : "video/mp4",
        name: `six_video_${videoTimestamp}_${videoRandomId}.${
          isMovFile ? "mov" : "mp4"
        }`,
      };
      formData.append("video", videoFileObject as any); // Append video file
      console.log(
        "[sixesService.createSix] Appended video file:",
        videoFileObject.name
      );

      // Prepare thumbnail file object
      const thumbTimestamp = Date.now();
      const thumbRandomId = Math.random().toString(36).substring(7);
      const thumbFileObject = {
        uri:
          Platform.OS === "ios"
            ? thumbnailUri.replace("file://", "")
            : thumbnailUri,
        type: "image/jpeg", // Assuming thumbnail is always jpeg
        name: `six_thumb_${thumbTimestamp}_${thumbRandomId}.jpg`,
      };
      formData.append("thumbnail", thumbFileObject as any); // Append thumbnail file
      console.log(
        "[sixesService.createSix] Appended thumbnail file:",
        thumbFileObject.name
      );

      // Add title if provided (though usually empty for Sixes)
      if (title) {
        formData.append("title", title);
      }

      console.log(
        "[sixesService.createSix] Making API request to create Six..."
      );
      const { data } = await api.post(ENDPOINTS.POSTS.CREATE_SIX, formData, {
        timeout: UPLOAD_TIMEOUT,
        headers: {
          "Content-Type": "multipart/form-data", // Important for file uploads
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = progressEvent.loaded / progressEvent.total;
            onProgress?.(progress); // Call the progress callback
            console.log(
              `[sixesService.createSix] Upload Progress: ${Math.round(
                progress * 100
              )}%`
            );
          }
        },
      });

      console.log("[sixesService.createSix] API response received:", data);

      // Assuming the backend returns the created Post object directly now
      if (!data) {
        throw new Error("Invalid response structure from server");
      }

      // Convert the created Post object back to a Six object
      const createdSix = postToSix(data);
      if (!createdSix) {
        console.error(
          "[sixesService.createSix] Failed to convert response post to Six:",
          data.data
        );
        throw new Error("Failed to process server response.");
      }

      console.log(
        "[sixesService.createSix] Six created successfully:",
        createdSix._id
      );
      return createdSix;
    } catch (error: any) {
      console.error("[sixesService.createSix] Error creating six:", error);
      if (error instanceof AxiosError) {
        console.error("[sixesService.createSix] Axios error details:", {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
        });
      }
      // Re-throw the error to be handled by the caller (e.g., SixesCreator)
      throw error; // Consider using a more specific error handling/reporting mechanism if needed
    }
  }
}

// Create a singleton instance
const sixesService = new SixesService();
export default sixesService;

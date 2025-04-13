import { MediaItem } from './post';
import { SimplifiedUser } from './user';

export interface Story {
  _id: string;
  user: SimplifiedUser;
  media: MediaItem;
  createdAt: string;
  views: {
    user: SimplifiedUser;
    viewedAt: string;
  }[];
  viewsCount: number;
  isViewed: boolean;
  likes?: SimplifiedUser[];
  likesCount?: number;
  liked?: boolean;
}

export interface StoryViewerState {
  currentStoryIndex: number;
  currentUserIndex: number;
  isPaused: boolean;
  isLoading: boolean;
}

export interface UserStories {
  user: SimplifiedUser;
  stories: Story[];
  hasUnviewed: boolean;
}

export interface StoryGroup {
  _id: string; // user id
  user: SimplifiedUser;
  stories: Story[];
  hasUnviewed: boolean;
}

export interface UserSettings {
  privacy: {
    profileVisibility: 'public' | 'private';
    isPrivate?: boolean;
    showLikesModal?: boolean;
    showFollowersFollowing?: boolean;
  };
  notifications?: {
    push?: boolean;
    email?: boolean;
    inApp?: boolean;
  };
  theme?: 'light' | 'dark' | 'system';
  language?: string;
}

export interface User {
  id: string; // Supabase Auth User ID (UUID)
  _id?: string; // MongoDB ID
  profileId?: string | null; // MongoDB ID (explicitly added)
  email: string;
  name?: string; // Often combination of first/last
  username: string;
  displayName?: string; // Add displayName
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  city?: string;
  state?: string;
  bio?: string;
  picture?: string;
  profilePicture?: string;
  isAdmin?: boolean;
  accountStatus?: 'active' | 'restricted' | 'suspended';
  settings?: UserSettings;
  onboardingComplete?: boolean;
  createdAt: string;
  updatedAt: string;
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
  // Arrays of user IDs for followers and following
  followers?: string[];
  following?: string[];
  // Add back subscription fields managed by backend/Stripe
  subscriptionStatus?: string; // Use appropriate enum if available
  subscriptionTier?: string | null;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  subscriptionCancelAtPeriodEnd?: boolean;
  subscriptionEndDate?: string | null; // Store as string (ISO format)
  trialEndNotified?: boolean;
  trialEndDate?: string | null; // Store as string (ISO format)
}

// For backward compatibility
export type UserProfile = User;

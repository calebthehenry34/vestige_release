export interface Profile {
  _id: string;
  username: string;
  email: string;
  bio?: string;
  profilePicture?: string;
  onboardingComplete: boolean;
  followersCount: number;
  followingCount: number;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  city?: string;
  state?: string;
  location?: string;
  website?: string;
}

export interface OnboardingData {
  bio?: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  city: string;
  state: string;
  profilePicture?: {
    uri: string;
    type: string;
    name: string;
  };
}

export interface ProfileUpdateData {
  bio?: string;
  location?: string;
  website?: string;
}

export interface ProfileResponse {
  user: Profile;
  message?: string;
}

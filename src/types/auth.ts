export type AccountStatus = 'active' | 'restricted';

export type SubscriptionStatus = 'active' | 'canceled' | 'past_due' | 'unpaid' | 'incomplete' | 'incomplete_expired' | 'trialing' | 'paused' | 'none';

import { User } from './user';


export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  accessToken: string | null;
  subscriptionStatus?: SubscriptionStatus;
  isVerificationPending?: boolean; // Added flag for pending verification state
}

export interface ApiError {
  response?: {
    data?: {
      error?: string;
      message?: string;
    };
    status?: number;
  };
  message?: string;
}

export interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string, username: string, validationToken?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<boolean>;
  resetPassword: (email: string) => Promise<void>;
  setState: React.Dispatch<React.SetStateAction<AuthState>>;
  updateProfilePicture: (imageUrl: string) => Promise<User>;
  resendVerificationEmail: (email: string) => Promise<void>;
  simulateSuccessfulVerification: (email: string) => Promise<void>; // Add signature for dev skip function
}

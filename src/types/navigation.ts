import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp, NavigatorScreenParams } from '@react-navigation/native'; // Import NavigatorScreenParams
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp } from '@react-navigation/native';
import { DraftImage } from './draft';

// Root Stack (Main App Navigation)
export type RootStackParamList = {
  Root: {
    screen?: string;
    params?: any;
  };
  Onboarding: undefined;
  Auth: undefined;
  SubscriptionRequired: undefined;
  DrawerNavigator: undefined;
  SplashScreen: undefined; // Added SplashScreen
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  TabNavigator: undefined;
  TextPostCreator: undefined;
  LongFormPostCreator: {
    initialTitle?: string;
    initialContent?: string;
  };
  TextPostDetail: { postId: string };
  MicroblogDetail: { postId: string };
  AdminDashboard: undefined;
  UserDetail: { userId: string };
  PostReview: {
    images: DraftImage[];
    caption?: string;
    location?: string;
    draftId?: string;
    taggedUsers?: string;
  };
  Settings: undefined;
  EditProfile: { editedImageUri?: string; sourceRoute?: string } | undefined; // Added params
};

// Tab Navigation
export type TabParamList = {
  Home: { refresh?: boolean };
  Explore: undefined;
  PostCreator: undefined;
  Profile: { userId?: string };
  Search: undefined;
  Create: undefined;
  Activity: undefined;
  VideoFeed: undefined;
};

// Drawer Navigation
export type DrawerParamList = {
  MainStack: undefined;
  Settings: undefined;
  Help: undefined;
};

// Main Stack (Post Creation Flow)
export type MainStackParamList = {
  Home: { refresh?: boolean; refreshSixes?: boolean }; // Added refreshSixes
  Profile: { userId: string; username?: string };
  Post: { postId: string; commentId?: string };
  PostCreator: undefined;
  ScheduledPosts: undefined;
  SavedPosts: undefined;
  PhotoEditor: {
    uri: string;
    onComplete?: (editedUri: string) => void;
    theme?: 'light' | 'dark';
    utils?: string[];
    quickMode?: boolean;
    presetStyle?: string;
    AIenhanced?: boolean;
    location?: string;
    taggedUsers?: string;
    editorFailedCallback?: () => void;
  };
  ImageEditorOptions: {
    uri: string;
    editorFailed?: boolean;
  };
  PinturaFallback: {
    uri: string;
    theme?: 'light' | 'dark';
    onComplete?: (editedUri: string) => void;
  };
  PinturaProxy: {
    uri: string;
    onComplete?: (editedUri: string) => void;
    theme?: 'light' | 'dark';
    utils?: string[];
    quickMode?: boolean;
    presetStyle?: string;
    AIenhanced?: boolean;
    location?: string;
    taggedUsers?: string;
    editorFailedCallback?: () => void;
    _isProxy?: boolean; // Add dummy optional param to differentiate type
  };
  AIEnhancementLoader: {
    uri: string;
  };
  Caption: {
    images: DraftImage[];
    includeLocation?: boolean;
    draftId?: string;
    caption?: string;
    location?: string;
  };
  Drafts: {
    newDraft?: {
      image: DraftImage;
      caption?: string;
      location?: string;
      timestamp: string;
    };
    refresh?: boolean; // Added refresh parameter
  };
  UserSearch: undefined;
  HashtagSearch: undefined;
  HashtagResults: { tag: string };
  Dispatches: undefined;
  TabNavigator: undefined;
  TextPostCreator: undefined;
  LongFormPostCreator: {
    initialTitle?: string;
    initialContent?: string;
  };
  TextPostDetail: { postId: string };
  MicroblogDetail: { postId: string };
  AdminDashboard: undefined;
  PostReview: {
    images: DraftImage[];
    caption?: string;
    location?: string;
    draftId?: string;
    taggedUsers?: string;
  };
  Settings: NavigatorScreenParams<SettingsStackParamList>; // Updated type
  EditProfile: { editedImageUri?: string; sourceRoute?: string } | undefined; // Added params
  MicroblogCreator: undefined;
  ShortFormVideo: undefined;
  ShortFormVideoCreator: {
    videoUri?: string;
    isStory?: boolean;
    isImage?: boolean;
    userId?: string;
  };
  ShortFormVideoReview: {
    videoUri: string;
  };
  StoryCreator: {
    videoUri: string;
    isImage?: boolean;
    isStory?: boolean;
    userId?: string;
  };
  SixesCreator: {
    videoUri: string;
    isImage?: boolean;
    isSix?: boolean;
    userId?: string;
  };
  SixesScreen: undefined;
  SixesViewer: { userId: string; initialSixId?: string }; // Added SixesViewer screen
  StoryViewer: {
    userId: string;
  };
  WatchVideoCreator: {
    videoUri?: string;
  };
  VideoPost: { postId: string };
  VideoGrid: undefined;
  ImagePickerScreen: {
    editedUri?: string;
    startSelectionImmediately?: boolean; // Add param to trigger auto-selection
  };
  ShareVideoScreen: undefined; // Added screen for sharing video links
  ChatList: undefined; // Screen listing all chat conversations
  Chat: {
    chatId: string;
    userName: string;
    // Optional params for story replies
    replyText?: string;
    storyId?: string;
    storyThumbnailUrl?: string;
  }; // Screen for a specific chat conversation
  PinturaEditor: { imageUri: string; returnRoute: string }; // Added for Pintura
};

// Navigation Props
export type MainStackNavigationProp<T extends keyof MainStackParamList> =
  StackNavigationProp<MainStackParamList, T>;

export type MainStackRouteProp<T extends keyof MainStackParamList> = RouteProp<
  MainStackParamList,
  T
>;

export type MainStackScreenProps<T extends keyof MainStackParamList> = {
  // navigation: MainStackNavigationProp<T>;
  route: MainStackRouteProp<T>;
};

export type RootStackNavProp<T extends keyof RootStackParamList> =
  CompositeNavigationProp<
    StackNavigationProp<RootStackParamList, T>,
    DrawerNavigationProp<DrawerParamList>
  >;

export type DrawerScreenProps<T extends keyof DrawerParamList> = {
  navigation: DrawerNavigationProp<DrawerParamList, T>;
  route: RouteProp<DrawerParamList, T>;
};

export type TabScreenProps<T extends keyof TabParamList> = {
  navigation: BottomTabNavigationProp<TabParamList, T>;
  route: RouteProp<TabParamList, T>;
};

export type ExploreScreenProps = TabScreenProps<'Explore'>;

// Auth Stack Navigation
export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
  Verification: undefined;
  ForgotPassword: undefined;
  ResetPassword: { token: string }; // Placeholder for reset token, adjust if needed
  // Onboarding screens might move elsewhere, but keep for now if part of initial auth flow
  Age: undefined;
  ProfilePhoto: undefined;
  FindFriends: undefined;
  // Removed duplicate ForgotPassword and old VerificationCode
};

export type AuthStackNavigationProp<T extends keyof AuthStackParamList> =
  StackNavigationProp<AuthStackParamList, T>;

export type AuthStackRouteProp<T extends keyof AuthStackParamList> = RouteProp<
  AuthStackParamList,
  T
>;

export type AuthStackScreenProps<T extends keyof AuthStackParamList> = {
  navigation: AuthStackNavigationProp<T>;
  route: AuthStackRouteProp<T>;
};

// Settings Navigation
export type SettingsStackParamList = {
  Settings: undefined;
  Profile: undefined;
  Privacy: undefined;
  Blocked: undefined;
  Followers: undefined;
  Verification: undefined;
  Subscription: undefined;
  SubscriptionUpgrade: undefined;
  PaymentMethods: undefined;
  Affiliate: undefined;
  Analytics: undefined;
  Sessions: undefined;
  ChangePassword: undefined;
  Roadmap: undefined;
  Account: undefined;
  UpdateEmail: undefined;
  DeleteAccount: undefined;
  NotificationsAndEmail: undefined;
  StripeReceipts: { viewType?: 'payment_history' | 'activity' };
  NotificationSettings: undefined; // Added
  PrivacySettings: undefined; // Added
  SecuritySettings: undefined; // Added
};

export type SettingsStackNavigationProp<
  T extends keyof SettingsStackParamList,
> = StackNavigationProp<SettingsStackParamList, T>;

export type SettingsStackRouteProp<T extends keyof SettingsStackParamList> =
  RouteProp<SettingsStackParamList, T>;

export type SettingsStackScreenProps<T extends keyof SettingsStackParamList> = {
  navigation: SettingsStackNavigationProp<T>;
  route: SettingsStackRouteProp<T>;
};

// Profile Navigation
export type ProfileStackParamList = {
  Profile: { userId: string };
  EditProfile: { editedImageUri?: string; sourceRoute?: string } | undefined; // Added params
  Settings: undefined;
};

export type ProfileScreenNavigationProp =
  StackNavigationProp<ProfileStackParamList>;

export type ProfileStackNavigationProp<T extends keyof ProfileStackParamList> =
  StackNavigationProp<ProfileStackParamList, T>;

export type ProfileStackRouteProp<T extends keyof ProfileStackParamList> =
  RouteProp<ProfileStackParamList, T>;

export type ProfileStackScreenProps<T extends keyof ProfileStackParamList> = {
  navigation: ProfileStackNavigationProp<T>;
  route: ProfileStackRouteProp<T>;
};

// Onboarding Navigation
export type OnboardingStackParamList = {
  Username: undefined;
  TermsAndConditions: undefined;
  Permissions: undefined;
  SubscriptionPlans: undefined;
  ProfilePhoto: undefined;
  LoadingScreen: undefined;
  FindFriends: undefined;
};

export type OnboardingScreenNavigationProp =
  StackNavigationProp<OnboardingStackParamList>;

export type OnboardingStackNavigationProp<
  T extends keyof OnboardingStackParamList,
> = StackNavigationProp<OnboardingStackParamList, T>;

export type OnboardingStackRouteProp<T extends keyof OnboardingStackParamList> =
  RouteProp<OnboardingStackParamList, T>;

export type OnboardingStackScreenProps<
  T extends keyof OnboardingStackParamList,
> = {
  navigation: OnboardingStackNavigationProp<T>;
  route: OnboardingStackRouteProp<T>;
};

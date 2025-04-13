import React from 'react';
import { Platform } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { useAuth } from '../context/AuthContext';
import AuthNavigator from './AuthNavigator'; 
import OnboardingNavigator from './OnboardingNavigator'; 
import MobileNav from '../components/Navigation/MobileNav';
import DrawerContent from './DrawerContent';
import LoginScreen from '../screens/auth/LoginScreen';
import SignupScreen from '../screens/auth/SignupScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import UsernameScreen from '../screens/auth/UsernameScreen';
import AgeScreen from '../screens/auth/AgeScreen';
import ProfilePhotoScreen from '../screens/auth/ProfilePhotoScreen';
import FindFriendsScreen from '../screens/auth/FindFriendsScreen';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import HomeScreen from '../screens/HomeScreen';
import ExploreScreen from '../screens/ExploreScreen';
import ActivityScreen from '../screens/ActivityScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import SplashScreen from '../screens/SplashScreen';
import SettingsNavigator from './SettingsNavigator';
import PostScreen from '../screens/PostScreen';
import PostCreatorScreen from '../screens/PostCreatorScreen';
import CaptionScreen from '../screens/CaptionScreen';
import PostReviewScreen from '../screens/PostReviewScreen';
import TextPostCreatorScreen from '../screens/TextPostCreatorScreen';
import TextPostDetailScreen from '../screens/TextPostDetailScreen';
import MicroblogDetailScreen from '../screens/MicroblogDetailScreen';
import LongFormPostCreatorScreen from '../screens/LongFormPostCreatorScreen';
import EditProfileScreen from '../screens/profile/EditProfileScreen';
import DraftsScreen from '../screens/DraftsScreen';
import ScheduledPostsScreen from '../screens/ScheduledPostsScreen';
import SavedPostsScreen from '../screens/SavedPostsScreen';
import {
  ImagePickerScreen,
  PinturaEditor,
  ImageEditorOptions,
  AIEnhancementLoader,
  PinturaProxy
} from '../components/PhotoUploader';
import ShortFormVideoScreen from '../screens/ShortFormVideoScreen';
import ShortFormVideoCreator from '../screens/ShortFormVideoCreator';
import ShortFormVideoReviewScreen from '../screens/ShortFormVideoReviewScreen';
import StoryCreator from '../screens/StoryCreator';
import StoryViewerScreen from '../screens/StoryViewerScreen';
import SixesScreen from '../screens/SixesScreen';
import SixesCreator from '../screens/SixesCreator';
import SixesViewerScreen from '../screens/SixesViewerScreen'; 
import VideoFeed from '../components/Feed/VideoFeed';
import WatchVideoCreatorScreen from '../screens/WatchVideoCreatorScreen';
import VideoGridScreen from '../screens/VideoGridScreen';
import UserSearchScreen from '../screens/search/UserSearchScreen';
import HashtagSearchScreen from '../screens/search/HashtagSearchScreen';
import HashtagResultsScreen from '../screens/search/HashtagResultsScreen';
import DispatchesScreen from '../screens/DispatchesScreen';
import ShareVideoScreen from '../screens/ShareVideoScreen'; // Import the new screen
import UserDetailScreen from '../screens/admin/components/UserDetailModal'; // Corrected path
import ChatListScreen from '../features/chat/screens/ChatListScreen'; // Import ChatListScreen
import ChatScreen from '../features/chat/screens/ChatScreen'; // Import ChatScreen
import { RootStackParamList, TabParamList, DrawerParamList, MainStackParamList } from '../types/navigation';

const RootStack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator(); // Define Auth stack if needed separately
const OnboardingStack = createNativeStackNavigator(); // Define Onboarding stack if needed separately
const MainStack = createNativeStackNavigator<MainStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();
const Drawer = createDrawerNavigator<DrawerParamList>();

const TabNavigator: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        // Remove static tabBarStyle to allow dynamic control per screen
      }}
      tabBar={props => <MobileNav {...props} />}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen name="PostCreator" component={PostCreatorScreen} />
      <Tab.Screen name="Activity" component={ActivityScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
      <Tab.Screen name="VideoFeed" component={VideoFeed} />
    </Tab.Navigator>
  );
};

const MainNavigator: React.FC = () => {
  return (
    <MainStack.Navigator
      screenOptions={{
        headerShown: false, // Hide header for all screens in MainStack by default
        animation: Platform.select({ ios: 'default', android: 'none' }),
        contentStyle: {
          backgroundColor: '#000000'
        }
      }}
    >
      {/* Explicitly hide header for the screen containing the TabNavigator */}
      <MainStack.Screen 
        name="TabNavigator" 
        component={TabNavigator} 
        options={{ headerShown: false }} 
      />
      <MainStack.Screen name="Post" component={PostScreen} />
      <MainStack.Screen name="TextPostCreator" component={TextPostCreatorScreen} />
      <MainStack.Screen name="LongFormPostCreator" component={LongFormPostCreatorScreen} />
      <MainStack.Screen name="TextPostDetail" component={TextPostDetailScreen} />
      <MainStack.Screen name="MicroblogDetail" component={MicroblogDetailScreen} />
      <MainStack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
      <MainStack.Screen name="Drafts" component={DraftsScreen} />
      <MainStack.Screen name="ScheduledPosts" component={ScheduledPostsScreen} />
      <MainStack.Screen name="SavedPosts" component={SavedPostsScreen} />
      <MainStack.Screen
        name="PhotoEditor"
        component={PinturaEditor}
        options={{
          headerShown: false,
          gestureEnabled: false,
          animation: 'none',
          presentation: 'modal',
          contentStyle: {
            backgroundColor: '#000000',
            margin: 0
          },
          orientation: 'portrait',
          statusBarTranslucent: true,
          statusBarStyle: 'light',
          statusBarColor: '#000000',
          fullScreenGestureEnabled: false
        }}
      />

      <MainStack.Group
        screenOptions={{
          headerShown: false,
          gestureEnabled: false,
          animation: Platform.select({
            ios: 'none',
            android: 'fade'
          }),
          presentation: Platform.select({
            ios: 'fullScreenModal',
            android: 'modal'
          }),
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      >
        <MainStack.Screen name="PostCreator" component={PostCreatorScreen} />
        <MainStack.Screen name="Caption" component={CaptionScreen} />
        <MainStack.Screen name="PostReview" component={PostReviewScreen} />
      </MainStack.Group>
      <MainStack.Screen name="Settings" component={SettingsNavigator} />
      {/* Remove explicit headerShown: true, rely on screen's useLayoutEffect and stack default */}
      <MainStack.Screen 
        name="EditProfile" 
        component={EditProfileScreen} 
      />
      <MainStack.Screen name="ShortFormVideo" component={ShortFormVideoScreen} />
      <MainStack.Screen name="ShortFormVideoCreator" component={ShortFormVideoCreator} />
      <MainStack.Screen
        name="StoryCreator"
        component={StoryCreator}
        options={{
          headerShown: false,
          gestureEnabled: true,
          animation: Platform.select({
            ios: 'slide_from_bottom',
            android: 'fade'
          }),
          presentation: Platform.select({
            ios: 'fullScreenModal',
            android: 'modal'
          }),
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />
      <MainStack.Screen
        name="StoryViewer"
        component={StoryViewerScreen}
        options={{
          headerShown: false,
          gestureEnabled: true,
          animation: Platform.select({
            ios: 'slide_from_bottom',
            android: 'fade'
          }),
          presentation: Platform.select({
            ios: 'fullScreenModal',
            android: 'modal'
          }),
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />

      <MainStack.Screen
        name="SixesCreator"
        component={SixesCreator}
        options={{
          headerShown: false,
          gestureEnabled: true,
          animation: Platform.select({
            ios: 'slide_from_bottom',
            android: 'fade'
          }),
          presentation: 'fullScreenModal', // Changed to ensure fullscreen presentation
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />
      <MainStack.Screen
        name="SixesViewer"
        component={SixesViewerScreen}
        options={{
          headerShown: false,
          gestureEnabled: true,
          animation: Platform.select({
            ios: 'slide_from_bottom',
            android: 'fade'
          }),
          presentation: 'fullScreenModal', // Changed to ensure full screen
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />

      <MainStack.Screen
        name="SixesScreen"
        component={SixesScreen}
        options={{
          headerShown: false,
          gestureEnabled: false,
          animation: Platform.select({
            ios: 'none',
            android: 'fade'
          }),
          presentation: Platform.select({
            ios: 'fullScreenModal',
            android: 'modal'
          }),
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />
      <MainStack.Screen
        name="ImageEditorOptions"
        component={ImageEditorOptions}
        options={{
          headerShown: false,
          gestureEnabled: true,
          animation: Platform.select({
            ios: 'none',
            android: 'fade'
          }),
          presentation: Platform.select({
            ios: 'fullScreenModal',
            android: 'modal'
          }),
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />
      <MainStack.Screen
        name="WatchVideoCreator"
        component={WatchVideoCreatorScreen}
        options={{
          headerShown: false,
          gestureEnabled: false,
          animation: Platform.select({
            ios: 'none',
            android: 'fade'
          }),
          presentation: Platform.select({
            ios: 'fullScreenModal',
            android: 'modal'
          }),
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />
      <MainStack.Screen
        name="ShortFormVideoReview"
        component={ShortFormVideoReviewScreen}
        options={{
          headerShown: false,
          gestureEnabled: false,
          animation: Platform.select({
            ios: 'none',
            android: 'fade'
          }),
          presentation: Platform.select({
            ios: 'fullScreenModal',
            android: 'modal'
          }),
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />
      <MainStack.Screen
        name="ImagePickerScreen"
        component={ImagePickerScreen}
        options={{
          headerShown: false,
          gestureEnabled: false,
          animation: Platform.select({
            ios: 'none',
            android: 'fade'
          }),
          presentation: Platform.select({
            ios: 'fullScreenModal',
            android: 'modal'
          }),
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />
      <MainStack.Screen
        name="AIEnhancementLoader"
        component={AIEnhancementLoader}
        options={{
          headerShown: false,
          gestureEnabled: false,
          animation: 'fade',
          presentation: 'transparentModal',
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />
      <MainStack.Screen
        name="VideoGrid"
        component={VideoGridScreen}
        options={{
          headerShown: false,
          gestureEnabled: true,
          animation: Platform.select({
            ios: 'slide_from_right',
            android: 'slide_from_right'
          }),
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />
      <MainStack.Screen
        name="UserSearch"
        component={UserSearchScreen}
        options={{
          headerShown: false,
          gestureEnabled: true,
          animation: Platform.select({
            ios: 'slide_from_right',
            android: 'slide_from_right'
          }),
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />
      <MainStack.Screen
        name="HashtagSearch"
        component={HashtagSearchScreen}
        options={{
          headerShown: false,
          gestureEnabled: true,
          animation: Platform.select({
            ios: 'slide_from_right',
            android: 'slide_from_right'
          }),
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />
      <MainStack.Screen
        name="HashtagResults"
        component={HashtagResultsScreen}
        options={{
          headerShown: false,
          gestureEnabled: true,
          animation: Platform.select({
            ios: 'slide_from_right',
            android: 'slide_from_right'
          }),
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />
      <MainStack.Screen
        name="Dispatches"
        component={DispatchesScreen}
        options={{
          headerShown: false,
          gestureEnabled: true,
          animation: Platform.select({
            ios: 'slide_from_right',
            android: 'slide_from_right'
          }),
          contentStyle: {
            backgroundColor: '#000000'
          }
        }}
      />
      <MainStack.Screen
        name="ShareVideoScreen"
        component={ShareVideoScreen}
        options={{
          headerShown: false,
          gestureEnabled: false, // Disable pull-down-to-dismiss
          animation: Platform.select({
            ios: 'slide_from_bottom',
            android: 'fade'
          }),
          presentation: 'modal',
          contentStyle: {
            backgroundColor: '#000000' // Or use theme-based color
          }
        }}
      />
      {/* Chat Screens */}
      <MainStack.Screen
        name="ChatList"
        component={ChatListScreen}
        options={{
          headerShown: false, // Keep consistent with other screens
          animation: Platform.select({ ios: 'slide_from_right', android: 'slide_from_right' }),
        }}
      />
      <MainStack.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          headerShown: false, // Keep consistent with other screens
          animation: Platform.select({ ios: 'slide_from_right', android: 'slide_from_right' }),
        }}
      />
    </MainStack.Navigator>
  );
};

const DrawerNavigator: React.FC = () => {
  return (
    <Drawer.Navigator
      drawerContent={props => <DrawerContent {...props} />}
      screenOptions={{
        drawerType: 'front',
        swipeEdgeWidth: 50,
        swipeEnabled: true,
        headerShown: false, // Hide the DrawerNavigator's own header
        drawerPosition: 'right'
      }}
    >
      <Drawer.Screen name="MainStack" component={MainNavigator} />
    </Drawer.Navigator>
  );
};


const AppNavigator: React.FC = () => {
  const { isAuthenticated, isLoading, user } = useAuth(); // Get user object

  // --- Add Logging ---
  console.log('[AppNavigator Render]', {
    isLoading,
    isAuthenticated,
    isAdmin: user?.isAdmin,
    onboardingComplete: user?.onboardingComplete,
    userId: user?.id, // Supabase ID
    profileId: user?.profileId // MongoDB ID
  });
  // --- End Logging ---

  // Debugging info - log detailed user data, email, and admin status
  console.log('[AppNavigator] DETAILED USER STATUS:', JSON.stringify({
    isLoading, 
    isAuthenticated,
    email: user?.email,
    id: user?.id,
    profileId: user?.profileId,
    isAdmin: user?.isAdmin, 
    onboardingComplete: user?.onboardingComplete,
    userExists: !!user
  }, null, 2));

  // ** HARD OVERRIDE FOR ADMIN USERS **
  // Check for specific admin emails and force bypass onboarding regardless of database flags
  const adminEmails = ['official@vestige.com', 'admin@vestige.com']; 
  const isAdminByEmail = user && adminEmails.includes(user.email);
  
  if (isAdminByEmail) {
    console.log('[AppNavigator] 🔐 ADMIN EMAIL DETECTED - Forcing bypass of onboarding!');
    return (
      // Removed headerShown: false from RootStack screenOptions
      <RootStack.Navigator> 
        {/* Explicitly hide header for DrawerNavigator screen */}
        <RootStack.Screen 
          name="DrawerNavigator" 
          component={DrawerNavigator} 
          options={{ headerShown: false }} 
        />
      </RootStack.Navigator>
    );
  }

  // Show splash if loading OR if authenticated but user profile hasn't loaded yet
  if (isLoading || (isAuthenticated && !user)) {
    console.log('[AppNavigator Decision] Showing SplashScreen (isLoading or user not loaded)');
    // Wrap SplashScreen in its own Navigator instance for consistency
    return (
      <RootStack.Navigator>
        <RootStack.Screen
          name="SplashScreen" // Give it a name within this temporary stack
          component={SplashScreen}
          options={{ headerShown: false }}
        />
      </RootStack.Navigator>
    );
  }

  // --- Refined Navigation Logic ---
  if (!isAuthenticated) { // User is definitely not logged in
    console.log('[AppNavigator Decision] Showing AuthNavigator');
    // User is not logged in, show Auth screens
    return (
      // Removed headerShown: false from RootStack screenOptions
      <RootStack.Navigator>
        {/* Explicitly hide header for Auth screen */}
        <RootStack.Screen 
          name="Auth" 
          component={AuthNavigator} 
          options={{ headerShown: false }} 
        />
      </RootStack.Navigator>
    );
  }

  // The user is authenticated and might be an admin - double check
  if (user && (user.isAdmin || isAdminByEmail)) {
    console.log('[AppNavigator Decision] Showing DrawerNavigator (ADMIN BYPASS)');
    // Admin users bypass all onboarding screens
    return (
      // Removed headerShown: false from RootStack screenOptions
      <RootStack.Navigator>
        {/* Explicitly hide header for DrawerNavigator screen */}
        <RootStack.Screen 
          name="DrawerNavigator" 
          component={DrawerNavigator} 
          options={{ headerShown: false }} 
        />
      </RootStack.Navigator>
    );
  } 
  // Then check regular users who have completed onboarding
  else if (user && user.onboardingComplete) {
    console.log('[AppNavigator Decision] Showing DrawerNavigator (Regular user with completed onboarding)');
    // Non-admin user who has completed onboarding
    return (
      // Removed headerShown: false from RootStack screenOptions
      <RootStack.Navigator>
        {/* Explicitly hide header for DrawerNavigator screen */}
        <RootStack.Screen 
          name="DrawerNavigator" 
          component={DrawerNavigator} 
          options={{ headerShown: false }} 
        />
      </RootStack.Navigator>
    );
  } 
  // Default case: user needs to complete onboarding
  else {
    console.log('[AppNavigator Decision] Showing OnboardingNavigator (user needs onboarding)');
    // User is logged in but needs onboarding
    return (
      // Removed headerShown: false from RootStack screenOptions
      <RootStack.Navigator>
        {/* Explicitly hide header for Onboarding screen */}
        <RootStack.Screen 
          name="Onboarding" 
          component={OnboardingNavigator} 
          options={{ headerShown: false }} 
        />
      </RootStack.Navigator>
    );
  }
  // --- End Refined Navigation Logic ---
};

export default AppNavigator;

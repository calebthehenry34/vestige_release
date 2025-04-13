import React, { useState } from 'react'; // Import useState
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Platform,
  // ActionSheetIOS, // No longer needed
  Alert,
  StatusBar,
  AlertButton, // Import AlertButton type
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { format, formatDistanceToNow } from 'date-fns';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../../types/navigation';
import { Story } from '../../../../types/story';
import ProfileAvatar from '../../../../components/Common/ProfileAvatar';
import storyService from '../../../../services/storyService';
import { useAuth } from '../../../../context/AuthContext'; // Import useAuth
import BottomActionSheet, { ActionSheetItem } from '../../../../components/Common/BottomActionSheet'; // Import custom component

interface StoryHeaderProps {
  story: Story;
  // isCurrentUser prop removed
}

const StoryHeader: React.FC<StoryHeaderProps> = ({ story }) => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { user } = useAuth(); // Get current logged-in user from context
  const [isActionSheetVisible, setIsActionSheetVisible] = useState(false); // State for modal visibility

  // Determine if the logged-in user owns the specific story being displayed
  // Compare using username as a proxy for user identity
  const isStoryOwner = !!user && !!story?.user?.username && user.username === story.user.username;

  // Log props and ownership check on render
  console.log('[StoryHeader] Rendering:', { storyId: story?._id, storyOwnerUsername: story?.user?.username, loggedInUsername: user?.username, isStoryOwner });

  const handleDeletePress = () => {
    // Double-check ownership just before showing the confirmation
    if (!isStoryOwner) {
       Alert.alert('Error', 'Cannot delete - You are not the owner.');
       return;
    }

    Alert.alert(
      'Delete Story',
      'Are you sure you want to delete this story?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            // Add logging right before the API call
            console.log(`[StoryHeader] Attempting to delete story with ID: ${story._id} by user: ${user?.id}`);
            try {
              await storyService.deleteStory(story._id);
              console.log(`[StoryHeader] Successfully called deleteStory service for ID: ${story._id}`);
              // Close modal if open (though Alert might close it)
              setIsActionSheetVisible(false);
              navigation.goBack();
            } catch (error: unknown) { // Catch error as unknown
              console.error('[StoryHeader] Error calling deleteStory service:', error);
              // Extract message safely
              const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
              Alert.alert('Error', `Failed to delete story: ${errorMessage}`);
            }
          },
        },
      ]
    );
  };

  const handleReportPress = () => {
     // Placeholder for report functionality
     Alert.alert('Report', 'Story reported successfully');
     setIsActionSheetVisible(false);
  };

  // Define actions for the bottom sheet
  const actions: ActionSheetItem[] = isStoryOwner
    ? [
        { id: 'delete', label: 'Delete', icon: 'trash-2', onPress: handleDeletePress, isDestructive: true },
        // Add other owner actions here if needed
      ]
    : [
        { id: 'report', label: 'Report', icon: 'alert-circle', onPress: handleReportPress, isDestructive: true },
        // Add other viewer actions here if needed
      ];

  const handleOptionsPress = () => {
    console.log('[StoryHeader] handleOptionsPress called:', { isStoryOwner });
    setIsActionSheetVisible(true); // Show the custom modal
  };

  if (!story || !story.user) {
    console.error('[StoryHeader] Missing story or story.user data');
    return null;
  }

  return (
    <>
      <View style={styles.header}>
        <StatusBar barStyle="light-content" />
        <View style={styles.headerContent}>
          <View style={styles.userInfo}>
            <ProfileAvatar
              username={story.user.username || 'Unknown'}
              profilePicture={story.user.profilePicture || null}
              updatedAt={null}
              size={28}
              containerStyle={styles.avatar}
            />
            <View style={styles.userTextContainer}>
              <Text style={styles.username}>{story.user.username || 'Unknown'}</Text>
              <Text style={styles.timestamp}>
                {story.createdAt ? formatDistanceToNow(new Date(story.createdAt), { addSuffix: true }) : ''}
              </Text>
            </View>
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity
              onPress={handleOptionsPress} // This now opens the custom modal
              style={styles.menuButton}
            >
              <Feather name="more-horizontal" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.exitButton}
            >
              <Feather name="x" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Render the custom BottomActionSheet */}
      <BottomActionSheet
        isVisible={isActionSheetVisible}
        onClose={() => setIsActionSheetVisible(false)}
        actions={actions}
      />
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 30, // Adjust as needed for status bar/notch
    paddingHorizontal: 16,
    paddingBottom: 16,
    zIndex: 10, // Ensure the header is above other elements
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? (StatusBar.currentHeight || 0) + 8 : 8, // Adjust for iOS status bar
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1, // Allow userInfo to take available space
    marginRight: 8, // Add margin to prevent overlap with buttons
  },
  avatar: {
    marginRight: 8,
  },
  userTextContainer: {
    flexDirection: 'column', // Stack username and timestamp vertically
  },
  username: {
    fontFamily: 'Roobert-Medium',
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  timestamp: {
    fontFamily: 'Roobert-Medium',
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.7,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuButton: {
    padding: 12,
  },
  exitButton: {
    padding: 12,
  },
});

export default StoryHeader;

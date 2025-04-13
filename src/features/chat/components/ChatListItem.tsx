import React, { useRef } from 'react'; // Import useRef
import { View, Text, StyleSheet, TouchableOpacity, Image, Animated } from 'react-native'; // Import Animated
import { Swipeable } from 'react-native-gesture-handler'; // Import Swipeable
import { useTheme } from '../../../context/ThemeContext';
import ProfileAvatar from '../../../components/Common/ProfileAvatar'; // Reuse existing avatar component
import { Feather } from '@expo/vector-icons'; // For delete icon

// TODO: Replace with actual Conversation type from types/chat.ts
interface Conversation {
  id: string;
  userName: string;
  lastMessage: string;
  timestamp: string;
  avatarUrl?: string; // Optional avatar
  unreadCount?: number; // Optional unread count
}

interface ChatListItemProps {
  item: Conversation;
  onPress: (chatId: string, userName: string) => void;
  onDelete: (chatId: string) => void; // Add onDelete prop
}

const ChatListItem: React.FC<ChatListItemProps> = ({ item, onPress, onDelete }) => {
  const { isDarkMode } = useTheme();
  const styles = createStyles(isDarkMode);
  const swipeableRef = useRef<Swipeable>(null); // Ref for Swipeable

  // Function to render the delete action
  const renderRightActions = (progress: Animated.AnimatedInterpolation<number>, dragX: Animated.AnimatedInterpolation<number>) => {
    const trans = dragX.interpolate({
      inputRange: [-80, 0], // Swipe distance to reveal button
      outputRange: [0, 80], // How far the button translates
      extrapolate: 'clamp',
    });

    const handleDelete = () => {
      swipeableRef.current?.close(); // Close the swipeable row
      onDelete(item.id); // Call the delete handler passed from parent
    };

    return (
      <TouchableOpacity onPress={handleDelete} style={styles.deleteButton}>
        <Animated.View style={[styles.deleteButtonContent, { transform: [{ translateX: trans }] }]}>
          <Feather name="trash-2" size={24} color="#FFFFFF" />
          {/* <Text style={styles.deleteButtonText}>Delete</Text> */}
        </Animated.View>
      </TouchableOpacity>
    );
  };

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={renderRightActions}
      friction={2} // Adjust friction for swipe feel
      rightThreshold={40} // How far user needs to swipe to trigger open
      overshootRight={false} // Prevent over-swiping past the button
    >
      {/* Original TouchableOpacity content */}
      <TouchableOpacity style={styles.container} onPress={() => onPress(item.id, item.userName)} activeOpacity={1}>
        <ProfileAvatar
          username={item.userName} // Pass username
          profilePicture={item.avatarUrl} // Use profilePicture prop
          size={50}
          rounded={true} // Make avatar rounded
        // Add fallback logic if needed
      />
      <View style={styles.textContainer}>
        <Text style={styles.userName}>{item.userName}</Text>
        <Text style={styles.lastMessage} numberOfLines={1}>{item.lastMessage}</Text>
      </View>
      <View style={styles.metaContainer}>
        <Text style={styles.timestamp}>{item.timestamp}</Text>
          {/* Optional: Add unread count badge */}
          {item.unreadCount && item.unreadCount > 0 ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{item.unreadCount > 9 ? '9+' : item.unreadCount}</Text>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>
    </Swipeable>
  );
};

const createStyles = (isDarkMode: boolean) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: isDarkMode ? '#000000' : '#FFFFFF',
    borderBottomWidth: 1,
    // Removed borderBottomWidth and borderBottomColor here, apply to Swipeable container if needed
    // Or handle separators in FlatList
  },
  textContainer: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: isDarkMode ? '#FFFFFF' : '#000000',
    marginBottom: 4,
  },
  lastMessage: {
    fontSize: 14,
    color: isDarkMode ? '#AAAAAA' : '#555555',
  },
  metaContainer: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  timestamp: {
    fontSize: 12,
    color: isDarkMode ? '#888888' : '#777777',
    marginBottom: 4,
  },
  unreadBadge: {
    backgroundColor: '#ae52e3', // Theme color
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  deleteButton: {
    backgroundColor: '#EF4444', // Red color for delete
    justifyContent: 'center',
    alignItems: 'flex-end', // Align content to the right
    width: 80, // Width of the delete button area
    // Add border bottom if needed to match item separator style
    borderBottomWidth: 1,
    borderBottomColor: isDarkMode ? '#222222' : '#EEEEEE',
  },
  deleteButtonContent: {
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1, // Ensure content fills the button height
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 4, // Space between icon and text if text is used
  },
});

export default ChatListItem;

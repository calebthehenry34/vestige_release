import React, { useState, useCallback, useEffect, useRef } from 'react'; // Import useEffect, useRef
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native'; // Removed TextInput
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../../context/ThemeContext';
import { Feather } from '@expo/vector-icons'; // For back/send icons
import MessageBubble from '../components/MessageBubble'; // Import MessageBubble
import MessageInput from '../components/MessageInput'; // Import MessageInput
import TypingIndicator from '../components/TypingIndicator'; // Import TypingIndicator
import { useAuth } from '@/src/context/AuthContext';
import { router, useLocalSearchParams } from 'expo-router';

// TODO: Define ChatScreenProps using route params (chatId, userName)
// type ChatScreenProps = NativeStackScreenProps<MainStackParamList, 'Chat'>;

// TODO: Replace with actual message data type from types/chat.ts
interface DummyMessage {
  id: string;
  text: string;
  senderId: string; // Use senderId to compare with current user
  timestamp: string;
  imageUrl?: string; // For regular image messages
  storyId?: string; // Optional: ID of the story being replied to
  storyThumbnailUrl?: string; // Optional: Thumbnail of the story being replied to
}

// Dummy data removed
const dummyMessages: DummyMessage[] = [];

// TODO: Replace with actual navigation props type and extract route params
const ChatScreen: React.FC<any> = () => {
  const { isDarkMode } = useTheme();
  const params = useLocalSearchParams();
  const { user } = useAuth(); // Get current user
  const styles = createStyles(isDarkMode);
  const [messages, setMessages] = useState<DummyMessage[]>(dummyMessages);
  const [isOtherUserTyping, setIsOtherUserTyping] = useState(false); // State for typing indicator
  const flatListRef = useRef<FlatList>(null); // Ref for FlatList

  // TODO: Extract chatId and userName from params
  const userName = params?.userName || 'Chat'; // Placeholder title
  const { replyText, storyId, storyThumbnailUrl } = params || {}; // Extract story reply params
  const currentUserId = user?.id || 'user_me'; // Use actual user ID or placeholder

  // Add initial story reply message if navigated from story
  useEffect(() => {
    if (replyText && storyId && currentUserId) {
      const initialReplyMessage: DummyMessage = {
        id: `story-reply-${storyId}-${Date.now()}`, // Unique ID for the reply message
        text: replyText as string,
        senderId: currentUserId, // The user sending the reply is the current user
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        imageUrl: undefined, // Not an image message itself
        storyId: storyId as string, // Link to the story
        storyThumbnailUrl: storyThumbnailUrl as string, // Thumbnail of the story replied to
      };
      // Add this message to the *end* of the existing messages
      setMessages((prevMessages) => [...prevMessages, initialReplyMessage]);

      // Scroll to bottom after adding message
      setTimeout(
        () => flatListRef.current?.scrollToEnd({ animated: true }),
        100
      );

      // Clear the params from the route to prevent re-adding on re-renders (optional but good practice)
      router.setParams({
        replyText: undefined,
        storyId: undefined,
        storyThumbnailUrl: undefined,
      });
    }
  }, [replyText, storyId, storyThumbnailUrl, currentUserId]); // Add dependencies

  const handleSendText = useCallback(
    (text: string) => {
      // text is received from MessageInput component
      const newMessage: DummyMessage = {
        id: Math.random().toString(), // Temporary ID
        text: text,
        senderId: currentUserId, // Use current user's ID
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setMessages((prevMessages) => [...prevMessages, newMessage]); // Append new message
      // Scroll to bottom after adding message
      setTimeout(
        () => flatListRef.current?.scrollToEnd({ animated: true }),
        100
      );
      // TODO: Implement actual message sending logic (API call)
    },
    [currentUserId]
  );

  // Placeholder for sending image messages
  const handleSendImage = useCallback(
    (uri: string) => {
      console.log('Sending image:', uri);
      // TODO: Implement image upload and message sending logic
      const newMessage: DummyMessage = {
        id: Math.random().toString(), // Temporary ID
        text: '', // Image messages might not have text initially
        imageUrl: uri, // Add image URL field (update DummyMessage interface later)
        senderId: currentUserId,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      // Add the new image message to the state
      setMessages((prevMessages) => [...prevMessages, newMessage]); // Append new message
      // Scroll to bottom after adding message
      setTimeout(
        () => flatListRef.current?.scrollToEnd({ animated: true }),
        100
      );
    },
    [currentUserId]
  );

  // Simulate typing indicator (replace with WebSocket logic)
  useEffect(() => {
    // Simulate other user starting to type after 2 seconds
    const startTypingTimer = setTimeout(() => {
      setIsOtherUserTyping(true);
    }, 2000);

    // Simulate other user stopping typing after 5 seconds
    const stopTypingTimer = setTimeout(() => {
      setIsOtherUserTyping(false);
    }, 5000); // Show indicator for 3 seconds (5000 - 2000)

    // Clear timers on unmount or if component re-renders
    return () => {
      clearTimeout(startTypingTimer);
      clearTimeout(stopTypingTimer);
    };
  }, []); // Empty dependency array means this runs once on mount for demo

  const renderMessageItem = ({ item }: { item: DummyMessage }) => (
    <MessageBubble
      message={item}
      isCurrentUser={item.senderId === currentUserId} // Check if message sender is current user
    />
  );

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.header}>
        {/* Add Back button */}
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Feather
            name="chevron-left"
            size={24}
            color={isDarkMode ? '#FFFFFF' : '#000000'}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{userName}</Text>
        {/* Placeholder for potential actions (e.g., profile view) */}
        <View style={styles.headerActionsPlaceholder} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0} // Adjust offset as needed - might need tweaking
      >
        <FlatList
          ref={flatListRef} // Assign ref
          data={messages}
          renderItem={renderMessageItem}
          keyExtractor={(item) => item.id}
          style={styles.messageList}
          // removed inverted prop
          contentContainerStyle={styles.messageListContent}
        />

        {/* Conditionally render TypingIndicator (might need repositioning if not inverted) */}
        {isOtherUserTyping && <TypingIndicator />}

        <MessageInput
          onSendText={handleSendText}
          onSendImage={handleSendImage}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const createStyles = (isDarkMode: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDarkMode ? '#000000' : '#FFFFFF',
    },
    keyboardAvoidingView: {
      flex: 1,
    },
    header: {
      marginTop: 45,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 10,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? '#333333' : '#E0E0E0',
    },
    backButton: {
      padding: 6,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: isDarkMode ? '#FFFFFF' : '#000000',
    },
    headerActionsPlaceholder: {
      // To balance the back button
      width: 36, // Approx width of back button touchable area
    },
    messageList: {
      flex: 1,
      paddingHorizontal: 10,
    },
    messageListContent: {
      paddingBottom: 10, // Add padding at the bottom (was paddingTop for inverted)
    },
    // Removed messageBubble, myMessage, otherMessage, messageText, messageTimestamp styles
    // Removed inputContainer, textInput, sendButton styles
  });

export default ChatScreen;

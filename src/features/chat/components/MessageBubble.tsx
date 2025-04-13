import React from 'react';
import { View, Text, StyleSheet, Image, Dimensions, TouchableOpacity } from 'react-native'; // Import Image, Dimensions, and TouchableOpacity
import { useTheme } from '../../../context/ThemeContext';

// TODO: Replace with actual Message type from types/chat.ts
// Ensure this matches the interface in ChatScreen.tsx
interface Message {
  id: string;
  text: string; // Text might be empty for image messages
  senderId: string; // Use senderId to identify the author
  timestamp: string;
  imageUrl?: string; // Optional image URL
  storyId?: string; // Optional: ID of the story being replied to
  storyThumbnailUrl?: string; // Optional: Thumbnail of the story being replied to
  // Add other relevant fields like sender details, read status, etc.
}

interface MessageBubbleProps {
  message: Message;
  isCurrentUser: boolean; // Determine if the message is from the logged-in user
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isCurrentUser }) => {
  const { isDarkMode } = useTheme();
  const hasImage = !!message.imageUrl;
  const hasStoryReply = !!message.storyThumbnailUrl; // Check if it's a story reply
  // Explicitly cast hasText to boolean
  const hasText = Boolean(message.text && message.text.trim().length > 0);
  // Pass hasImage, hasText, and hasStoryReply to createStyles
  const styles = createStyles(isDarkMode, isCurrentUser, hasImage, hasText, hasStoryReply);

  // TODO: Add navigation to the actual story when the thumbnail is pressed
  const navigateToStory = () => {
    if (message.storyId) {
      console.log("Navigate to story:", message.storyId);
      // navigation.push('StoryViewer', { storyId: message.storyId }); // Example navigation
    }
  };

  return (
    <View style={[styles.container, isCurrentUser ? styles.myMessageContainer : styles.otherMessageContainer]}>
      <View style={[
        styles.bubble,
        isCurrentUser ? styles.myBubble : styles.otherBubble,
        hasImage ? styles.imageBubble : null, // Apply specific style if it's an image bubble
        hasStoryReply ? styles.storyReplyBubble : null // Apply style for story reply
      ]}>
        {/* Render Story Reply Thumbnail if it exists */}
        {hasStoryReply && (
          <TouchableOpacity onPress={navigateToStory} style={styles.storyReplyContainer}>
            <Image
              source={{ uri: message.storyThumbnailUrl }}
              style={styles.storyReplyThumbnail}
              resizeMode="cover"
            />
            <View style={styles.storyReplyOverlay}>
              <Text style={styles.storyReplyText}>Replied to story</Text>
            </View>
          </TouchableOpacity>
        )}
        {/* Render Image if imageUrl exists (standard image message) */}
        {hasImage && !hasStoryReply && (
          <Image
            source={{ uri: message.imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        )}
        {/* Render Text if text exists */}
        {/* Add margin if it follows a story reply thumbnail */}
        {hasText && (
          <Text style={[styles.messageText, hasImage ? styles.textWithImage : null, hasStoryReply ? styles.textWithStoryReply : null]}>
            {message.text}
          </Text>
        )}
        {/* Render Timestamp */}
        <Text style={[
          styles.timestamp,
          hasImage && !hasText ? styles.timestampImageOnly : null // Adjust timestamp position for image-only messages
        ]}>
          {message.timestamp}
        </Text>
      </View>
    </View>
  );
};

// Update createStyles to accept hasImage, hasText, and hasStoryReply
const createStyles = (isDarkMode: boolean, isCurrentUser: boolean, hasImage: boolean, hasText: boolean, hasStoryReply: boolean) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginVertical: 5,
    paddingHorizontal: 10,
    justifyContent: isCurrentUser ? 'flex-end' : 'flex-start',
  },
  myMessageContainer: {
    // No specific styles needed here, alignment handled by justifyContent
  },
  otherMessageContainer: {
    // No specific styles needed here, alignment handled by justifyContent
  },
  bubble: {
    maxWidth: '80%',
    paddingVertical: (hasImage || hasStoryReply) ? 4 : 8, // Adjust padding based on content
    paddingHorizontal: (hasImage || hasStoryReply) ? 4 : 12, // Adjust padding based on content
    borderRadius: 18,
    overflow: 'hidden',
  },
  imageBubble: { // Style for regular image messages
    paddingVertical: 0,
    paddingHorizontal: 0,
    backgroundColor: 'transparent',
  },
  storyReplyBubble: { // Specific style adjustments for story replies
     paddingVertical: 8, // Add back some padding for text
     paddingHorizontal: 12,
     backgroundColor: isCurrentUser ? '#ae52e3' : (isDarkMode ? '#333333' : '#E5E5EA'), // Keep bubble color
  },
  myBubble: {
    backgroundColor: (hasImage && !hasStoryReply) ? 'transparent' : '#ae52e3', // Theme color unless it's just an image
    borderBottomRightRadius: 5,
  },
  otherBubble: {
    backgroundColor: (hasImage && !hasStoryReply) ? 'transparent' : (isDarkMode ? '#333333' : '#E5E5EA'), // Incoming color unless it's just an image
    borderBottomLeftRadius: 5,
  },
  storyReplyContainer: {
    marginBottom: 8, // Space between thumbnail and text
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: isDarkMode ? '#555' : '#DDD',
  },
  storyReplyThumbnail: {
    width: 60,
    height: 80, // Adjust size as needed
  },
  storyReplyOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingVertical: 3,
    paddingHorizontal: 5,
  },
  storyReplyText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  image: {
    width: Dimensions.get('window').width * 0.6, // Example size: 60% of screen width
    aspectRatio: 1, // Make it square, adjust as needed
    borderRadius: 14,
    marginBottom: hasText && !hasStoryReply ? 4 : 0, // Add margin only if text follows a regular image
  },
  messageText: {
    fontSize: 15,
    color: isCurrentUser && !(hasImage || hasStoryReply) ? '#FFFFFF' : (isDarkMode ? '#FFFFFF' : '#000000'), // Adjust color logic
    paddingHorizontal: (hasImage && !hasStoryReply) ? 8 : 0, // Add padding if text is below image
    paddingTop: (hasImage && !hasStoryReply) ? 4 : 0,
  },
  textWithStoryReply: {
    // Specific styles for text following a story reply thumbnail
    // e.g., ensure it doesn't overlap if thumbnail is wide
  },
  textWithImage: {
    // Specific styles for text accompanying a regular image, if needed
  },
  timestamp: {
    fontSize: 10,
    color: isCurrentUser && !(hasImage || hasStoryReply) ? '#E0E0E0' : (isDarkMode ? '#AAAAAA' : '#777777'), // Adjust color logic
    alignSelf: 'flex-end',
    marginTop: hasText ? 4 : 0,
    marginRight: (hasImage && !hasStoryReply) ? 8 : 0, // Add margin only for regular image bubbles
    marginBottom: (hasImage && !hasStoryReply) ? 4 : 0,
    marginLeft: 8,
  },
  timestampImageOnly: {
    // Position timestamp differently if only image is present
    position: 'absolute',
    bottom: 5,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.5)', // Semi-transparent background
    color: '#FFFFFF',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: 'hidden', // Ensure background respects border radius
  }
});

export default MessageBubble;

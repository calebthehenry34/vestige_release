import React, { useState, useCallback } from 'react'; // Import useState, useCallback
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native'; // Added TouchableOpacity
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../../context/ThemeContext';
import BottomActionSheet, {
  ActionSheetItem,
} from '../../../components/Common/BottomActionSheet'; // Import BottomActionSheet
import ChatListItem from '../components/ChatListItem'; // Import the new component
import { Ionicons } from '@expo/vector-icons'; // Import Ionicons
import { router } from 'expo-router';

// TODO: Define ChatListScreenProps if needed, extending NativeStackScreenProps
// type ChatListScreenProps = NativeStackScreenProps<MainStackParamList, 'ChatList'>;

// TODO: Replace with actual chat data type from types/chat.ts
interface DummyChat {
  id: string;
  userName: string;
  lastMessage: string;
  timestamp: string;
  avatarUrl?: string; // Optional avatar
  unreadCount?: number; // Optional unread count
}

// Initial dummy data removed
const initialDummyChats: DummyChat[] = [];

// TODO: Replace with actual navigation props type
const ChatListScreen: React.FC<any> = ({ navigation }) => {
  const { isDarkMode } = useTheme();
  const styles = createStyles(isDarkMode);
  // Manage chats in state
  const [chats, setChats] = useState<DummyChat[]>(initialDummyChats);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [chatToDeleteId, setChatToDeleteId] = useState<string | null>(null);

  const navigateToChat = (chatId: string, userName: string) => {
    router.push({
      pathname: '/chat',
      params: { chatId, userName },
    });
  };

  const handleGoBack = () => {
    router.back();
  };

  // Open delete confirmation modal
  const handleDeleteChat = useCallback((chatId: string) => {
    setChatToDeleteId(chatId);
    setIsDeleteModalVisible(true);
  }, []);

  // Confirm deletion from modal
  const confirmDelete = useCallback(() => {
    if (chatToDeleteId) {
      setChats((prevChats) =>
        prevChats.filter((chat) => chat.id !== chatToDeleteId)
      );
      console.log(`Deleted chat with ID: ${chatToDeleteId}`);
      // TODO: Add API call for actual deletion
      setChatToDeleteId(null); // Reset ID
    }
    setIsDeleteModalVisible(false); // Close modal
  }, [chatToDeleteId]);

  // Cancel deletion from modal
  const cancelDelete = useCallback(() => {
    setIsDeleteModalVisible(false);
    setChatToDeleteId(null);
  }, []);

  // Define actions for the bottom sheet
  const deleteActions: ActionSheetItem[] = [
    {
      id: 'delete',
      label: 'Delete Chat',
      icon: 'trash-2', // Optional icon
      onPress: confirmDelete,
      isDestructive: true,
    },
    // You could add more actions here like 'Mute', 'Archive', etc.
  ];

  console.log('chats', chats);

  const renderChatItem = ({ item }: { item: DummyChat }) => (
    <ChatListItem
      item={item}
      onPress={navigateToChat}
      onDelete={handleDeleteChat} // Pass the delete handler
    />
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Ionicons
            name="arrow-back"
            size={24}
            color={isDarkMode ? '#FFFFFF' : '#000000'}
          />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Chats</Text>
        </View>
      </View>
      {/* Removed the internal header View */}
      <FlatList
        data={chats} // Use state variable
        renderItem={renderChatItem}
        keyExtractor={(item) => item.id}
        style={styles.list}
        // Add ListEmptyComponent if needed
      />

      {/* Delete Confirmation Modal */}
      <BottomActionSheet
        isVisible={isDeleteModalVisible}
        onClose={cancelDelete}
        actions={deleteActions}
      />
    </SafeAreaView>
  );
};

const createStyles = (isDarkMode: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDarkMode ? '#000000' : '#FFFFFF',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDarkMode ? '#333333' : '#EEEEEE',
    },
    backButton: {
      marginRight: 16,
    },
    headerTitleContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      marginLeft: 8,
      color: isDarkMode ? '#FFFFFF' : '#000000',
    },
    list: {
      flex: 1,
    },
    // Removed chatItem, avatarPlaceholder, chatTextContainer, userName, lastMessage, timestamp styles
    // as they are now handled within ChatListItem
  });

export default ChatListScreen;

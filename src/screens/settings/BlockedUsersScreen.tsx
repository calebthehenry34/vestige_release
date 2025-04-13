import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Platform, // Added Platform
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { useTheme } from '../../context/ThemeContext';
import settingsService from '../../services/settingsService';
// Explicit platform-specific import as a workaround
const LoadingSpinner = Platform.select({
  native: () => require('../../components/Common/LoadingSpinner.native').default,
  default: () => require('../../components/Common/LoadingSpinner.web').default,
})();
import { showMessage } from 'react-native-flash-message';
import ProfileAvatar from '../../components/Common/ProfileAvatar';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { SettingsStackParamList } from '../../types/navigation';

interface BlockedUser {
  id: string;
  username: string;
  profilePicture?: string;
}

const BlockedUsersScreen = () => {
  // Correctly use isDarkMode from the context
  const { isDarkMode } = useTheme(); 
  const isDark = isDarkMode; // Assign the boolean directly
  const navigation = useNavigation<StackNavigationProp<SettingsStackParamList>>();
  const [loading, setLoading] = useState(true);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  useEffect(() => {
    loadBlockedUsers();
  }, []);

  const loadBlockedUsers = async () => {
    try {
      const response = await settingsService.getBlockedUsers();
      setBlockedUsers(response);
    } catch (error) {
      showMessage({
        message: 'Error loading blocked users',
        type: 'danger',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUnblock = async (userId: string) => {
    try {
      setUnblockingId(userId);
      await settingsService.unblockUser(userId);
      setBlockedUsers(blockedUsers.filter(user => user.id !== userId));
      showMessage({
        message: 'User unblocked successfully',
        type: 'success',
      });
    } catch (error) {
      showMessage({
        message: 'Failed to unblock user',
        type: 'danger',
      });
    } finally {
      setUnblockingId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: isDark ? '#121212' : '#FFFFFF',
    alignItems: 'center', // Center the contentWrapper on web
  },
  contentWrapper: {
    flex: 1,
    width: '100%',
    ...(Platform.OS === 'web' && { // Apply maxWidth only on web
      maxWidth: 900,
    }),
  },
  header: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
    },
    backButton: {
      padding: 8,
      marginRight: 12,
    },
    headerTitle: {
      fontFamily: 'Roobert-Medium',
      fontSize: 20,
      color: isDark ? '#F4F4F5' : '#262626',
    },
    rightPlaceholder: {
      width: 40,
    },
    infoSection: {
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
    },
    headerText: {
      fontSize: 16,
      fontFamily: 'Roobert-Medium',
      color: isDark ? '#F4F4F5' : '#262626',
    },
    description: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
      marginTop: 8,
    },
    userItem: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
    },
    userInfo: {
      flex: 1,
      marginLeft: 12,
    },
    username: {
      fontSize: 14,
      fontFamily: 'Roobert-Medium',
      color: isDark ? '#F4F4F5' : '#262626',
    },
    unblockButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
    },
    unblockText: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: '#EF4444',
      marginLeft: 4,
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    },
    emptyText: {
      fontSize: 16,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
      textAlign: 'center',
    },
  });

  const renderItem = ({ item }: { item: BlockedUser }) => (
    <View style={styles.userItem}>
      <ProfileAvatar
        username={item.username}
        profilePicture={item.profilePicture}
        updatedAt={null}
        size={40}
        rounded
      />
      <View style={styles.userInfo}>
        <Text style={styles.username}>@{item.username}</Text>
      </View>
      <TouchableOpacity
        style={styles.unblockButton}
        onPress={() => handleUnblock(item.id)}
        disabled={unblockingId === item.id}
      >
        {unblockingId === item.id ? (
          <ActivityIndicator size="small" color="#EF4444" />
        ) : (
          <>
            <Icon
              name="account-remove"
              type="material-community"
              size={16}
              color="#EF4444"
            />
            <Text style={styles.unblockText}>Unblock</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-left" type="material-community" size={24} color={isDark ? '#ffffff' : '#000000'} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Blocked Users</Text>
        <View style={styles.rightPlaceholder} />
      </View>

      <View style={styles.infoSection}>
        <Text style={styles.headerText}>Blocked Accounts</Text>
        <Text style={styles.description}>
          Blocked users cannot see your posts or send you messages
        </Text>
      </View>

      {/* Wrapper View for Max Width on Web */}
      <View style={styles.contentWrapper}>
        {blockedUsers.length > 0 ? (
          <FlatList
            data={blockedUsers}
            renderItem={renderItem}
          keyExtractor={(item) => item.id}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            You haven't blocked any users yet
            </Text>
          </View>
        )}
      </View> 
      {/* End Wrapper View */}
    </SafeAreaView>
  );
};

export default BlockedUsersScreen;

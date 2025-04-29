import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  TextInput,
  Alert,
} from 'react-native';
import { useTheme } from '../../../context/ThemeContext';
import adminService from '../../../services/adminService';
import { Menu, IconButton } from 'react-native-paper';

interface User {
  _id: string;
  username: string;
  email: string;
  createdAt: string;
  isAdmin: boolean;
}

const AdminUsers: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'username' | 'date'>('username');
  const [menuVisible, setMenuVisible] = useState<string | null>(null);
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';

  const fetchUsers = async (showRefreshing = false) => {
    if (showRefreshing) {
      setRefreshing(true);
    }
    try {
      setError(null);
      const response = await adminService.getUsers();
      setUsers(response.users);
      filterAndSortUsers(response.users, searchQuery, sortBy);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Failed to load users. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filterAndSortUsers = (
    userList: User[],
    query: string,
    sort: string
  ) => {
    let filtered = userList.filter((user) => {
      const username = user.username?.toLowerCase() || '';
      const email = user.email?.toLowerCase() || '';
      const searchTerm = query.toLowerCase();
      return username.includes(searchTerm) || email.includes(searchTerm);
    });

    if (sort === 'username') {
      filtered.sort((a, b) => a.username.localeCompare(b.username));
    } else if (sort === 'date') {
      filtered.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    setFilteredUsers(filtered);
  };

  useEffect(() => {
    filterAndSortUsers(users, searchQuery, sortBy);
  }, [searchQuery, sortBy, users]);

  const handleRefresh = () => {
    fetchUsers(true);
  };

  const handleUserAction = async (
    userId: string,
    action: 'ban' | 'makeAdmin' | 'removeAdmin' | 'delete'
  ) => {
    try {
      let message = '';
      switch (action) {
        case 'ban':
          await adminService.banUser(userId);
          message = 'User has been banned';
          break;
        case 'makeAdmin':
          await adminService.updateUserRole(userId, true);
          message = 'User is now an admin';
          break;
        case 'removeAdmin':
          await adminService.updateUserRole(userId, false);
          message = 'Admin privileges removed';
          break;
        case 'delete':
          Alert.alert(
            'Delete User',
            'Are you sure you want to delete this user? This action cannot be undone.',
            [
              {
                text: 'Cancel',
                style: 'cancel',
              },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                  await adminService.deleteUser(userId);
                  Alert.alert('Success', 'User has been deleted');
                  fetchUsers();
                },
              },
            ]
          );
          return;
      }
      Alert.alert('Success', message);
      fetchUsers();
    } catch (err) {
      console.error('Error performing user action:', err);
      Alert.alert('Error', 'Failed to perform action. Please try again.');
    }
    setMenuVisible(null);
  };

  const renderUser = ({ item: user }: { item: User }) => (
    <View
      style={[
        styles.userCard,
        { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' },
      ]}
    >
      <View style={styles.userInfo}>
        <Text
          style={[styles.username, { color: isDark ? '#FFFFFF' : '#000000' }]}
        >
          {user.username}
        </Text>
        <Text style={[styles.email, { color: isDark ? '#A1A1AA' : '#71717A' }]}>
          {user.email}
        </Text>
        <Text style={[styles.date, { color: isDark ? '#A1A1AA' : '#71717A' }]}>
          Joined: {new Date(user.createdAt).toLocaleDateString()}
        </Text>
      </View>

      <View style={styles.rightContent}>
        {user.isAdmin && (
          <View style={styles.adminBadge}>
            <Text style={styles.adminText}>Admin</Text>
          </View>
        )}

        <Menu
          visible={menuVisible === user._id}
          onDismiss={() => setMenuVisible(null)}
          anchor={
            <IconButton
              icon="dots-vertical"
              size={24}
              onPress={() => setMenuVisible(user._id)}
              iconColor={isDark ? '#FFFFFF' : '#000000'}
            />
          }
        >
          <Menu.Item
            onPress={() => handleUserAction(user._id, 'ban')}
            title="Ban User"
          />
          <Menu.Item
            onPress={() =>
              handleUserAction(
                user._id,
                user.isAdmin ? 'removeAdmin' : 'makeAdmin'
              )
            }
            title={user.isAdmin ? 'Remove Admin' : 'Make Admin'}
          />
          <Menu.Item
            onPress={() => handleUserAction(user._id, 'delete')}
            title="Delete User"
            titleStyle={{ color: '#FF4444' }}
          />
        </Menu>
      </View>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <TextInput
        style={[
          styles.searchInput,
          {
            backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
            color: isDark ? '#FFFFFF' : '#000000',
          },
        ]}
        placeholder="Search users..."
        placeholderTextColor={isDark ? '#A1A1AA' : '#71717A'}
        value={searchQuery}
        onChangeText={setSearchQuery}
      />
      <Menu
        visible={menuVisible === 'sort'}
        onDismiss={() => setMenuVisible(null)}
        anchor={
          <IconButton
            icon="sort"
            size={24}
            onPress={() => setMenuVisible('sort')}
            iconColor={isDark ? '#FFFFFF' : '#000000'}
          />
        }
      >
        <Menu.Item
          onPress={() => {
            setSortBy('username');
            setMenuVisible(null);
          }}
          title="Sort by Username"
        />
        <Menu.Item
          onPress={() => {
            setSortBy('date');
            setMenuVisible(null);
          }}
          title="Sort by Date"
        />
      </Menu>
    </View>
  );

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
        ]}
      >
        <ActivityIndicator
          size="large"
          color={isDark ? '#FFFFFF' : '#000000'}
        />
      </View>
    );
  }

  if (error) {
    return (
      <View
        style={[
          styles.container,
          styles.centerContent,
          { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
        ]}
      >
        <Text style={[styles.errorText, { color: '#FF4444' }]}>{error}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            setLoading(true);
            fetchUsers();
          }}
        >
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDark ? '#121212' : '#FFFFFF' },
      ]}
    >
      {renderHeader()}
      <FlatList
        data={filteredUsers}
        renderItem={renderUser}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={isDark ? '#FFFFFF' : '#000000'}
          />
        }
        ListEmptyComponent={
          <View style={styles.centerContent}>
            <Text
              style={[
                styles.emptyText,
                { color: isDark ? '#A1A1AA' : '#71717A' },
              ]}
            >
              No users found
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  searchInput: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    paddingHorizontal: 16,
    marginRight: 8,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
  },
  userCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  userInfo: {
    flex: 1,
  },
  rightContent: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    marginBottom: 4,
  },
  date: {
    fontSize: 12,
  },
  adminBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginBottom: 8,
  },
  adminText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#0F62FE',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 16,
  },
});

export default AdminUsers;

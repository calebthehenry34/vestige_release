 import React, { useEffect, useState } from 'react';
import { 
  View, 
  StyleSheet, 
  Text, 
  FlatList, 
  ActivityIndicator, 
  TouchableOpacity, 
  Alert, 
  RefreshControl, 
  Image,
  Modal,
  TextInput,
  Switch,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Keyboard, // Import Keyboard
  TouchableWithoutFeedback // Import TouchableWithoutFeedback
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import adminService from '../../../services/adminService';
import UserDetailModal from '../components/UserDetailModal';

interface User {
  _id: string;
  username: string;
  name: string;
  email: string;
  profilePicture?: string;
  isBlocked: boolean;
  isAdmin: boolean;
  createdAt: string;
  postsCount: number;
}

interface UsersResponse {
  users: User[];
  currentPage: number;
  totalPages: number;
  totalUsers: number;
}

interface UsersTabProps {
  colors: any;
}

const UsersTab: React.FC<UsersTabProps> = ({ colors }) => {
  const [usersData, setUsersData] = useState<UsersResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [isUserDetailModalVisible, setIsUserDetailModalVisible] = useState(false);
  const [isCreateUserModalVisible, setIsCreateUserModalVisible] = useState(false);
  
  // Create user form state
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserUsername, setNewUserUsername] = useState('');
  const [newUserFirstName, setNewUserFirstName] = useState('');
  const [newUserLastName, setNewUserLastName] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserIsAdmin, setNewUserIsAdmin] = useState(false);
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [formErrors, setFormErrors] = useState<{[key: string]: string}>({});

  useEffect(() => {
    fetchUsers(1);
  }, []);

  const fetchUsers = async (pageNum: number) => {
    try {
      setIsLoading(pageNum === 1);
      setError(null);
      
      // Fetch real user data from the backend API
      const data = await adminService.getUsers(pageNum);
      
      if (pageNum === 1) {
        setUsersData(data);
      } else {
        setUsersData(prev => prev ? {
          ...data,
          users: [...prev.users, ...data.users]
        } : data);
      }
      
      setPage(pageNum);
      setIsLoading(false);
    } catch (err: any) {
      setIsLoading(false);
      setError(err.message || 'Failed to fetch users');
      console.error('Users fetch error:', err);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setIsSearching(false);
      return;
    }
    
    setIsSearching(true);
    try {
      // Call the actual API endpoint to search users
      const response = await adminService.searchUsers(searchQuery);
      setSearchResults(response.users || []);
    } catch (err: any) {
      Alert.alert('Search Error', err.message || 'Failed to search users');
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setIsSearching(false);
  };

  const loadMoreUsers = () => {
    if (isLoadingMore || !usersData || page >= usersData.totalPages) return;
    
    setIsLoadingMore(true);
    fetchUsers(page + 1).finally(() => setIsLoadingMore(false));
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchUsers(1);
    } catch (err) {
      // Error is already handled in fetchUsers
    }
    setIsRefreshing(false);
  };

  const handleBlockUser = (user: User) => {
    Alert.alert(
      user.isBlocked ? 'Unblock User' : 'Block User',
      `Are you sure you want to ${user.isBlocked ? 'unblock' : 'block'} ${user.username}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: user.isBlocked ? 'default' : 'destructive',
          onPress: async () => {
            try {
              // Call the API to toggle the user's block status
              await adminService.toggleUserBlock(user._id);
              
              // Update local state after API confirmation
              const updateUser = (list: User[]): User[] => {
                return list.map(u => {
                  if (u._id === user._id) {
                    return { ...u, isBlocked: !u.isBlocked };
                  }
                  return u;
                });
              };
              
              if (isSearching) {
                setSearchResults(updateUser(searchResults));
              } else if (usersData) {
                setUsersData(prev => prev ? {
                  ...prev,
                  users: updateUser(prev.users)
                } : null);
              }
              
              Alert.alert(
                'Success',
                `User ${user.username} has been ${user.isBlocked ? 'unblocked' : 'blocked'}.`
              );
            } catch (err: any) {
              Alert.alert('Error', `Failed to ${user.isBlocked ? 'unblock' : 'block'} user: ${err.message}`);
            }
          }
        }
      ]
    );
  };

  const handleViewUserDetails = (user: User) => {
    setSelectedUserId(user._id);
    setIsUserDetailModalVisible(true);
  };
  
  const handleCreateUser = () => {
    // Reset form fields and open modal
    setNewUserEmail('');
    setNewUserUsername('');
    setNewUserFirstName('');
    setNewUserLastName('');
    setNewUserPassword('');
    setNewUserIsAdmin(false);
    setFormErrors({});
    setIsCreateUserModalVisible(true);
  };
  
  const validateUserForm = () => {
    const errors: {[key: string]: string} = {};
    
    if (!newUserEmail.trim()) {
      errors.email = 'Email is required';
    } else if (!/^\S+@\S+\.\S+$/.test(newUserEmail)) {
      errors.email = 'Email is invalid';
    }
    
    if (!newUserUsername.trim()) {
      errors.username = 'Username is required';
    }
    
    if (!newUserFirstName.trim()) {
      errors.firstName = 'First name is required';
    }
    
    if (!newUserLastName.trim()) {
      errors.lastName = 'Last name is required';
    }
    
    if (!newUserPassword.trim()) {
      errors.password = 'Password is required';
    } else if (newUserPassword.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  const submitCreateUser = async () => {
    if (!validateUserForm()) {
      return;
    }
    
    setIsCreatingUser(true);
    
    try {
      await adminService.createUser({
        email: newUserEmail,
        username: newUserUsername,
        firstName: newUserFirstName,
        lastName: newUserLastName,
        password: newUserPassword,
        isAdmin: newUserIsAdmin
      });
      
      Alert.alert(
        'Success',
        'User created successfully',
        [{ text: 'OK' }]
      );
      
      setIsCreateUserModalVisible(false);
      // Refresh the user list
      fetchUsers(1);
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.response?.data?.message || error.message || 'Failed to create user'
      );
    } finally {
      setIsCreatingUser(false);
    }
  };

  const renderUserItem = ({ item }: { item: User }) => (
    <View style={[styles.userItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <TouchableOpacity
        style={styles.userInfo}
        onPress={() => handleViewUserDetails(item)}
      >
        <View style={styles.avatarContainer}>
          {item.profilePicture ? (
            <Image
              source={{ uri: item.profilePicture }}
              style={styles.avatar}
            />
          ) : (
            <View style={[styles.placeholderAvatar, { backgroundColor: colors.primary + '60' }]}>
              <Text style={[styles.placeholderText, { color: colors.text }]}>
                {item.username.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          {item.isAdmin && (
            <View style={[styles.adminBadge, { backgroundColor: colors.primary }]}>
              <Ionicons name="star" size={12} color="#fff" />
            </View>
          )}
        </View>
        
        <View style={styles.userDetails}>
          <Text style={[styles.username, { color: colors.text }]}>
            {item.username}
            {item.isBlocked && (
              <Text style={{ color: colors.danger }}> (Blocked)</Text>
            )}
          </Text>
          <Text style={[styles.userEmail, { color: colors.secondary }]} numberOfLines={1}>
            {item.email}
          </Text>
          <Text style={[styles.userStats, { color: colors.secondary }]}>
            Posts: {item.postsCount} • Joined: {new Date(item.createdAt).toLocaleDateString()}
          </Text>
        </View>
      </TouchableOpacity>
    </View>
  );

  if (isLoading && !isRefreshing) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.danger }]}>Error: {error}</Text>
        <Text style={[styles.refreshText, { color: colors.primary }]} onPress={() => fetchUsers(1)}>
          Tap to retry
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.headerContainer}>
        <View style={styles.searchContainer}>
          <View style={[styles.searchInputContainer, { backgroundColor: colors.input, borderColor: colors.border }]}>
            <Ionicons name="search" size={20} color={colors.secondary} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search users..."
              placeholderTextColor={colors.secondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={clearSearch}>
                <Ionicons name="close-circle" size={20} color={colors.secondary} />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={[styles.searchButton, { backgroundColor: colors.primary }]}
            onPress={handleSearch}
          >
            <Text style={styles.searchButtonText}>Search</Text>
          </TouchableOpacity>
        </View>
        
        <TouchableOpacity
          style={[styles.createUserButton, { backgroundColor: colors.success }]}
          onPress={handleCreateUser}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.createUserButtonText}>Create User</Text>
        </TouchableOpacity>
      </View>
      
      {isSearching ? (
        <FlatList
          data={searchResults}
          renderItem={renderUserItem}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={48} color={colors.secondary} />
              <Text style={[styles.emptyText, { color: colors.text }]}>
                No results found for "{searchQuery}"
              </Text>
            </View>
          }
        />
      ) : (
        <>
          {usersData && (
            <FlatList
              data={usersData.users}
              renderItem={renderUserItem}
              keyExtractor={item => item._id}
              contentContainerStyle={styles.list}
              ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={onRefresh}
                  tintColor={colors.primary}
                />
              }
              onEndReached={loadMoreUsers}
              onEndReachedThreshold={0.2}
              ListHeaderComponent={
                <View style={styles.listHeader}>
                  <Text style={[styles.listHeaderText, { color: colors.text }]}>
                    Total Users: {usersData.totalUsers}
                  </Text>
                </View>
              }
              ListFooterComponent={
                isLoadingMore ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.primary}
                    style={styles.loadingMore}
                  />
                ) : null
              }
            />
          )}
          
          <UserDetailModal
            userId={selectedUserId}
            isVisible={isUserDetailModalVisible}
            onClose={() => {
              setIsUserDetailModalVisible(false);
              setSelectedUserId(null);
            }}
            onUserUpdated={() => {
              // Refresh the user list when a user is updated
              fetchUsers(1);
            }}
            colors={colors}
          />
        </>
      )}

      {/* Simple Create User Modal with all fields directly visible */}
      <Modal
        visible={isCreateUserModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsCreateUserModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalBackground}>
            <View style={[styles.modalContainer, { backgroundColor: colors.card }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>Create New User</Text>
                <TouchableOpacity onPress={() => setIsCreateUserModalVisible(false)}>
                  <Ionicons name="close" size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              >
                <ScrollView keyboardShouldPersistTaps="handled">
                  <View style={styles.formGroup}>
                    <Text style={[styles.label, { color: colors.text }]}>Email *</Text>
                    <TextInput
                      style={[styles.input, { 
                        backgroundColor: colors.input, 
                        color: colors.text, 
                        borderColor: formErrors.email ? colors.danger : colors.border 
                      }]}
                      placeholder="Email"
                      placeholderTextColor={colors.secondary}
                      value={newUserEmail}
                      onChangeText={setNewUserEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                    {formErrors.email && <Text style={[styles.errorText, { color: colors.danger }]}>{formErrors.email}</Text>}
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={[styles.label, { color: colors.text }]}>Username *</Text>
                    <TextInput
                      style={[styles.input, { 
                        backgroundColor: colors.input, 
                        color: colors.text, 
                        borderColor: formErrors.username ? colors.danger : colors.border 
                      }]}
                      placeholder="Username"
                      placeholderTextColor={colors.secondary}
                      value={newUserUsername}
                      onChangeText={setNewUserUsername}
                      autoCapitalize="none"
                    />
                    {formErrors.username && <Text style={[styles.errorText, { color: colors.danger }]}>{formErrors.username}</Text>}
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={[styles.label, { color: colors.text }]}>First Name *</Text>
                    <TextInput
                      style={[styles.input, { 
                        backgroundColor: colors.input, 
                        color: colors.text, 
                        borderColor: formErrors.firstName ? colors.danger : colors.border 
                      }]}
                      placeholder="First Name"
                      placeholderTextColor={colors.secondary}
                      value={newUserFirstName}
                      onChangeText={setNewUserFirstName}
                    />
                    {formErrors.firstName && <Text style={[styles.errorText, { color: colors.danger }]}>{formErrors.firstName}</Text>}
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={[styles.label, { color: colors.text }]}>Last Name *</Text>
                    <TextInput
                      style={[styles.input, { 
                        backgroundColor: colors.input, 
                        color: colors.text, 
                        borderColor: formErrors.lastName ? colors.danger : colors.border 
                      }]}
                      placeholder="Last Name"
                      placeholderTextColor={colors.secondary}
                      value={newUserLastName}
                      onChangeText={setNewUserLastName}
                    />
                    {formErrors.lastName && <Text style={[styles.errorText, { color: colors.danger }]}>{formErrors.lastName}</Text>}
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={[styles.label, { color: colors.text }]}>Password *</Text>
                    <TextInput
                      style={[styles.input, { 
                        backgroundColor: colors.input, 
                        color: colors.text, 
                        borderColor: formErrors.password ? colors.danger : colors.border 
                      }]}
                      placeholder="Password (min 8 characters)"
                      placeholderTextColor={colors.secondary}
                      value={newUserPassword}
                      onChangeText={setNewUserPassword}
                      secureTextEntry
                    />
                    {formErrors.password && <Text style={[styles.errorText, { color: colors.danger }]}>{formErrors.password}</Text>}
                  </View>

                  <View style={styles.switchContainer}>
                    <Text style={[styles.label, { color: colors.text }]}>Admin Privileges</Text>
                    <Switch
                      value={newUserIsAdmin}
                      onValueChange={setNewUserIsAdmin}
                      trackColor={{ false: colors.border, true: colors.primary }}
                      thumbColor={colors.background}
                    />
                  </View>

                  <View style={styles.buttonContainer}>
                    <TouchableOpacity
                      style={[styles.submitButton, { backgroundColor: colors.primary }]}
                      onPress={submitCreateUser}
                      disabled={isCreatingUser}
                    >
                      {isCreatingUser ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.submitButtonText}>Create User</Text>
                      )}
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.cancelButton, { borderColor: colors.border }]}
                      onPress={() => setIsCreateUserModalVisible(false)}
                      disabled={isCreatingUser}
                    >
                      <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              </KeyboardAvoidingView>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    height: 40,
  },
  searchButton: {
    marginLeft: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchButtonText: {
    color: '#fff',
    fontWeight: '500',
  },
  list: {
    padding: 16,
  },
  listHeader: {
    marginBottom: 12,
  },
  listHeaderText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  userItem: {
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  userInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  placeholderAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  adminBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  userDetails: {
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  userEmail: {
    fontSize: 14,
    marginBottom: 2,
  },
  userStats: {
    fontSize: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 12,
    marginTop: 4,
  },
  refreshText: {
    fontSize: 16,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
  loadingMore: {
    paddingVertical: 20,
  },
  createUserButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  createUserButtonText: {
    color: '#FFFFFF',
    fontWeight: '500',
    marginLeft: 8,
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    maxHeight: '90%',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
    height: 40,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 16,
  },
  buttonContainer: {
    marginTop: 20,
  },
  submitButton: {
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default UsersTab;

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Image,
  TextInput,
  Switch,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import adminService from '../../../services/adminService';
import subscriptionService, { SubscriptionPlan as StripeSubscriptionPlan } from '../../../services/subscriptionService';

interface UserDetailProps {
  userId: string | null;
  isVisible: boolean;
  onClose: () => void;
  onUserUpdated: () => void;
  colors: any;
}

interface User {
  _id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  profilePicture?: string;
  isBlocked: boolean;
  isAdmin: boolean;
  isSuspended?: boolean;
  suspendedUntil?: string;
  isVerified: boolean;
  createdAt: string;
  lastActive?: string;
  postsCount: number;
  followersCount: number;
  followingCount: number;
  subscriptionTier: string;
  bio?: string;
}

// Using similar structure to the SubscriptionPlan from subscriptionService
interface SubscriptionPlan {
  _id: string;
  name: string;
  price?: number;
  description?: string;
  features?: string[];
  stripePriceId?: string;
}

const UserDetailModal: React.FC<UserDetailProps> = ({ userId, isVisible, onClose, onUserUpdated, colors }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedUser, setEditedUser] = useState<Partial<User>>({});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showSuspendOptions, setShowSuspendOptions] = useState(false);
  const [suspendDuration, setSuspendDuration] = useState(7); // Default 7 days
  const [newPassword, setNewPassword] = useState('');
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [isSavingChanges, setIsSavingChanges] = useState(false);
  // Initialize with empty array, will be populated with data from Stripe
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(false);

  // Fetch subscription plans when the modal opens
  useEffect(() => {
    if (isVisible) {
      fetchSubscriptionPlans();
    }
  }, [isVisible]);

  // Fetch user details when the modal opens
  useEffect(() => {
    if (isVisible && userId) {
      fetchUserDetails();
    } else {
      // Reset state when modal closes
      setUser(null);
      setError(null);
      setIsEditMode(false);
      setEditedUser({});
      setShowDeleteConfirm(false);
      setShowSuspendOptions(false);
      setNewPassword('');
      setIsCreatingUser(false);
    }
  }, [isVisible, userId]);

  const fetchSubscriptionPlans = async () => {
    try {
      setIsLoadingPlans(true);
      
      // Fetch plans from the subscription service
      console.log('Fetching subscription plans from Stripe...');
      const plans = await subscriptionService.getCreatorPlans('system');
      
      if (plans && plans.length > 0) {
        console.log('Successfully fetched subscription plans:', plans);
        setSubscriptionPlans(plans);
      } else {
        // Fallback to default plans if the API returns empty
        console.log('No subscription plans returned from API, using defaults');
        setSubscriptionPlans([
          { 
            _id: 'free', 
            name: 'Free', 
            price: 0, 
            description: 'Free tier', 
            features: ['Basic features'], 
            stripePriceId: 'free' 
          },
          { 
            _id: 'premium', 
            name: 'Premium', 
            price: 999, 
            description: 'Premium tier', 
            features: ['Advanced features'], 
            stripePriceId: 'premium' 
          },
          { 
            _id: 'pro', 
            name: 'Pro', 
            price: 1999, 
            description: 'Pro tier', 
            features: ['All features'], 
            stripePriceId: 'pro' 
          }
        ]);
      }
      
      setIsLoadingPlans(false);
    } catch (err) {
      console.error('Failed to fetch subscription plans:', err);
      setIsLoadingPlans(false);
      
      // Set default plans on error
      setSubscriptionPlans([
        { 
          _id: 'free', 
          name: 'Free', 
          price: 0, 
          description: 'Free tier', 
          features: ['Basic features'], 
          stripePriceId: 'free' 
        },
        { 
          _id: 'premium', 
          name: 'Premium', 
          price: 999, 
          description: 'Premium tier', 
          features: ['Advanced features'], 
          stripePriceId: 'premium' 
        },
        { 
          _id: 'pro', 
          name: 'Pro', 
          price: 1999, 
          description: 'Pro tier', 
          features: ['All features'], 
          stripePriceId: 'pro' 
        }
      ]);
    }
  };

  const fetchUserDetails = async () => {
    if (!userId) return;
    
    try {
      setIsLoading(true);
      setError(null);
      
      const userData = await adminService.getUserDetails(userId);
      setUser(userData);
      setEditedUser({
        username: userData.username,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        isAdmin: userData.isAdmin,
        subscriptionTier: userData.subscriptionTier || 'free',
        bio: userData.bio,
      });
      
      setIsLoading(false);
    } catch (err: any) {
      setIsLoading(false);
      setError('Failed to fetch user details: ' + (err.message || 'Unknown error'));
      console.error('User details fetch error:', err);
    }
  };

  const handleEditToggle = () => {
    if (isEditMode && hasChanges()) {
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes. Are you sure you want to discard them?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: () => {
            resetEditMode();
          }}
        ]
      );
    } else {
      setIsEditMode(!isEditMode);
    }
  };

  const resetEditMode = () => {
    if (user) {
      setEditedUser({
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        isAdmin: user.isAdmin,
        subscriptionTier: user.subscriptionTier || 'free',
        bio: user.bio,
      });
    }
    setIsEditMode(false);
    setNewPassword('');
  };

  const hasChanges = () => {
    if (!user) return false;
    
    return (
      editedUser.username !== user.username ||
      editedUser.email !== user.email ||
      editedUser.firstName !== user.firstName ||
      editedUser.lastName !== user.lastName ||
      editedUser.isAdmin !== user.isAdmin ||
      editedUser.subscriptionTier !== user.subscriptionTier ||
      editedUser.bio !== user.bio ||
      newPassword !== ''
    );
  };

  const handleSaveChanges = async () => {
    if (!user || !hasChanges()) return;
    
    try {
      setIsSavingChanges(true);
      setError(null);
      
      const updates: any = { ...editedUser };
      if (newPassword) {
        updates.password = newPassword;
      }
      
      await adminService.updateUser(user._id, updates);
      
      setIsSavingChanges(false);
      setIsEditMode(false);
      setNewPassword('');
      Alert.alert('Success', 'User information updated successfully.');
      
      // Refresh user data
      fetchUserDetails();
      onUserUpdated();
    } catch (err: any) {
      setIsSavingChanges(false);
      Alert.alert('Error', 'Failed to update user: ' + (err.message || 'Unknown error'));
    }
  };

  const handleBlockUser = async () => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      await adminService.toggleUserBlock(user._id);
      
      // Refresh user data
      fetchUserDetails();
      onUserUpdated();
      
      Alert.alert(
        'Success', 
        `User ${user.isBlocked ? 'unblocked' : 'blocked'} successfully.`
      );
      
      setIsLoading(false);
    } catch (err: any) {
      setIsLoading(false);
      Alert.alert('Error', `Failed to ${user.isBlocked ? 'unblock' : 'block'} user: ${err.message || 'Unknown error'}`);
    }
  };

  const handleDeleteUser = async () => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      await adminService.deleteUser(user._id);
      
      setIsLoading(false);
      setShowDeleteConfirm(false);
      onUserUpdated();
      onClose();
      
      Alert.alert('Success', 'User deleted successfully.');
    } catch (err: any) {
      setIsLoading(false);
      Alert.alert('Error', 'Failed to delete user: ' + (err.message || 'Unknown error'));
    }
  };

  const handleSuspendUser = async () => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      await adminService.suspendUser(user._id, suspendDuration);
      
      // Refresh user data
      fetchUserDetails();
      onUserUpdated();
      
      setIsLoading(false);
      setShowSuspendOptions(false);
      
      Alert.alert(
        'Success', 
        `User suspended for ${suspendDuration} day${suspendDuration !== 1 ? 's' : ''}.`
      );
    } catch (err: any) {
      setIsLoading(false);
      Alert.alert('Error', 'Failed to suspend user: ' + (err.message || 'Unknown error'));
    }
  };

  const handleUnsuspendUser = async () => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      await adminService.unsuspendUser(user._id);
      
      // Refresh user data
      fetchUserDetails();
      onUserUpdated();
      
      setIsLoading(false);
      
      Alert.alert('Success', 'User unsuspended successfully.');
    } catch (err: any) {
      setIsLoading(false);
      Alert.alert('Error', 'Failed to unsuspend user: ' + (err.message || 'Unknown error'));
    }
  };

  const handleCreateUser = () => {
    setIsCreatingUser(true);
    setUser(null);
    setEditedUser({
      username: '',
      email: '',
      firstName: '',
      lastName: '',
      isAdmin: false,
      subscriptionTier: 'free',
      bio: '',
    });
    setNewPassword('');
    setIsEditMode(true);
  };

  const handleSaveNewUser = async () => {
    if (!editedUser.username || !editedUser.email || !newPassword) {
      Alert.alert('Error', 'Username, email, and password are required.');
      return;
    }
    
    try {
      setIsSavingChanges(true);
      
      await adminService.createUser({
        username: editedUser.username || '',
        email: editedUser.email || '',
        firstName: editedUser.firstName || '',
        lastName: editedUser.lastName || '',
        password: newPassword,
        isAdmin: editedUser.isAdmin || false,
      });
      
      setIsSavingChanges(false);
      setIsCreatingUser(false);
      setIsEditMode(false);
      setNewPassword('');
      onUserUpdated();
      onClose();
      
      Alert.alert('Success', 'User created successfully.');
    } catch (err: any) {
      setIsSavingChanges(false);
      Alert.alert('Error', 'Failed to create user: ' + (err.message || 'Unknown error'));
    }
  };

  const renderCreateUserForm = () => (
    <ScrollView style={styles.container}>
      <Text style={[styles.headerText, { color: colors.text }]}>Create New User</Text>
      
      <View style={styles.formGroup}>
        <Text style={[styles.label, { color: colors.text }]}>Username*</Text>
        <TextInput
          style={[styles.input, { color: colors.text, backgroundColor: colors.input }]}
          value={editedUser.username}
          onChangeText={(text) => setEditedUser({ ...editedUser, username: text })}
          placeholder="Enter username"
          placeholderTextColor={colors.secondary}
        />
      </View>
      
      <View style={styles.formGroup}>
  <Text style={[styles.label, { color: colors.text }]}>Email*</Text>
  <TextInput
    style={[styles.input, { color: colors.text, backgroundColor: colors.input }]}
    value={editedUser.email}
    onChangeText={(text) => setEditedUser({ ...editedUser, email: text })}
    placeholder="Enter email"
    placeholderTextColor={colors.secondary}
    keyboardType="email-address"
  />
</View>
      
      <View style={styles.formRow}>
        <View style={[styles.formGroup, styles.halfWidth]}>
          <Text style={[styles.label, { color: colors.text }]}>First Name</Text>
          <TextInput
            style={[styles.input, { color: colors.text, backgroundColor: colors.input }]}
            value={editedUser.firstName}
            onChangeText={(text) => setEditedUser({ ...editedUser, firstName: text })}
            placeholder="First name"
            placeholderTextColor={colors.secondary}
          />
        </View>
        
        <View style={[styles.formGroup, styles.halfWidth]}>
          <Text style={[styles.label, { color: colors.text }]}>Last Name</Text>
          <TextInput
            style={[styles.input, { color: colors.text, backgroundColor: colors.input }]}
            value={editedUser.lastName}
            onChangeText={(text) => setEditedUser({ ...editedUser, lastName: text })}
            placeholder="Last name"
            placeholderTextColor={colors.secondary}
          />
        </View>
      </View>
      
      <View style={styles.formGroup}>
        <Text style={[styles.label, { color: colors.text }]}>Password*</Text>
        <TextInput
          style={[styles.input, { color: colors.text, backgroundColor: colors.input }]}
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="Enter password"
          placeholderTextColor={colors.secondary}
          secureTextEntry
        />
      </View>
      
      <View style={styles.switchContainer}>
        <Text style={[styles.label, { color: colors.text }]}>Admin Privileges</Text>
        <Switch
          value={editedUser.isAdmin || false}
          onValueChange={(value) => setEditedUser({ ...editedUser, isAdmin: value })}
          trackColor={{ false: colors.border, true: colors.primary }}
          thumbColor={colors.background}
        />
      </View>
      
      <View style={styles.formGroup}>
        <Text style={[styles.label, { color: colors.text }]}>Subscription Tier</Text>
        <View style={styles.radioContainer}>
          {subscriptionPlans.map((plan) => (
            <TouchableOpacity
              key={plan._id}
              style={styles.radioOption}
              onPress={() => setEditedUser({ ...editedUser, subscriptionTier: plan._id })}
            >
              <View style={[
                styles.radioButton,
                { borderColor: colors.primary },
                editedUser.subscriptionTier === plan._id && { backgroundColor: colors.primary }
              ]} />
              <Text style={[styles.radioLabel, { color: colors.text }]}>{plan.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      
      <View style={styles.formGroup}>
        <Text style={[styles.label, { color: colors.text }]}>Bio</Text>
        <TextInput
          style={[styles.textArea, { color: colors.text, backgroundColor: colors.input }]}
          value={editedUser.bio}
          onChangeText={(text) => setEditedUser({ ...editedUser, bio: text })}
          placeholder="Enter user bio"
          placeholderTextColor={colors.secondary}
          multiline
          numberOfLines={4}
        />
      </View>
      
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.secondary + '30' }]}
          onPress={() => {
            setIsCreatingUser(false);
            onClose();
          }}
        >
          <Text style={[styles.actionButtonText, { color: colors.text }]}>Cancel</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.primary }]}
          onPress={handleSaveNewUser}
          disabled={isSavingChanges}
        >
          {isSavingChanges ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.actionButtonText}>Create User</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderUserDetails = () => {
    if (!user) return null;

    const renderStatus = () => {
      if (user.isBlocked) {
        return <Text style={[styles.statusText, { color: colors.danger }]}>Blocked</Text>;
      }
      if (user.isSuspended) {
        return (
          <Text style={[styles.statusText, { color: colors.warning }]}>
            Suspended
            {user.suspendedUntil && ` until ${new Date(user.suspendedUntil).toLocaleDateString()}`}
          </Text>
        );
      }
      return <Text style={[styles.statusText, { color: colors.success }]}>Active</Text>;
    };

    const renderSubscriptionBadge = () => {
      let badgeColor;
      let textColor = '#fff';
      const tier = user.subscriptionTier?.toLowerCase() || 'free';
      
      switch (tier) {
        case 'premium':
          badgeColor = '#5E60CE';
          break;
        case 'pro':
          badgeColor = '#48BFE3';
          break;
        default: // free
          badgeColor = colors.secondary;
          break;
      }
      
      // Find the subscription plan name from the tier
      const plan = subscriptionPlans.find(p => p._id.toLowerCase() === tier) || { name: 'Free' };
      
      return (
        <View style={[styles.subscriptionBadge, { backgroundColor: badgeColor }]}>
          <Text style={[styles.subscriptionText, { color: textColor }]}>
            {plan.name}
          </Text>
        </View>
      );
    };

    return (
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.profileSection}>
            {user.profilePicture ? (
              <Image
                source={{ 
                  uri: user.profilePicture,
                  cache: 'reload'  // Force reload the image to ensure it's up to date
                }}
                style={styles.profileImage}
              />
            ) : (
              <View style={[styles.placeholderAvatar, { backgroundColor: colors.primary + '60' }]}>
                <Text style={[styles.placeholderText, { color: '#fff' }]}>
                  {user.username ? user.username.charAt(0).toUpperCase() : '?'}
                </Text>
              </View>
            )}
            
            <View style={styles.nameContainer}>
              <Text style={[styles.nameText, { color: colors.text }]}>
                {user.firstName} {user.lastName}
              </Text>
              <Text style={[styles.usernameText, { color: colors.secondary }]}>
                @{user.username}
              </Text>
              <View style={styles.badgeRow}>
                {renderSubscriptionBadge()}
                {user.isAdmin && (
                  <View style={[styles.adminBadge, { backgroundColor: colors.primary }]}>
                    <Text style={styles.adminBadgeText}>Admin</Text>
                  </View>
                )}
                {user.isVerified && (
                  <View style={[styles.verifiedBadge, { backgroundColor: colors.info }]}>
                    <Text style={styles.verifiedBadgeText}>Verified</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
          
          <View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.statusLabel, { color: colors.secondary }]}>Status:</Text>
            {renderStatus()}
          </View>
        </View>
        
        {isEditMode ? renderEditForm() : renderDetailsView()}
        
        {!isEditMode && renderActionButtons()}
        
        {showDeleteConfirm && renderDeleteConfirmation()}
        {showSuspendOptions && renderSuspendOptions()}
      </ScrollView>
    );
  };
  
  const renderEditForm = () => {
    if (!user) return null;
    
    return (
      <View style={styles.formContainer}>
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Username</Text>
          <TextInput
            style={[styles.input, { color: colors.text, backgroundColor: colors.input }]}
            value={editedUser.username}
            onChangeText={(text) => setEditedUser({ ...editedUser, username: text })}
            placeholder="Enter username"
            placeholderTextColor={colors.secondary}
          />
        </View>
        
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Email</Text>
          <TextInput
            style={[styles.input, { color: colors.text, backgroundColor: colors.input }]}
            value={editedUser.email}
            onChangeText={(text) => setEditedUser({ ...editedUser, email: text })}
            placeholder="Enter email"
            placeholderTextColor={colors.secondary}
            keyboardType="email-address"
          />
        </View>
        
        <View style={styles.formRow}>
          <View style={[styles.formGroup, styles.halfWidth]}>
            <Text style={[styles.label, { color: colors.text }]}>First Name</Text>
            <TextInput
              style={[styles.input, { color: colors.text, backgroundColor: colors.input }]}
              value={editedUser.firstName}
              onChangeText={(text) => setEditedUser({ ...editedUser, firstName: text })}
              placeholder="First name"
              placeholderTextColor={colors.secondary}
            />
          </View>
          
          <View style={[styles.formGroup, styles.halfWidth]}>
            <Text style={[styles.label, { color: colors.text }]}>Last Name</Text>
            <TextInput
              style={[styles.input, { color: colors.text, backgroundColor: colors.input }]}
              value={editedUser.lastName}
              onChangeText={(text) => setEditedUser({ ...editedUser, lastName: text })}
              placeholder="Last name"
              placeholderTextColor={colors.secondary}
            />
          </View>
        </View>
        
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>New Password (leave blank to keep unchanged)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, backgroundColor: colors.input }]}
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="Enter new password"
            placeholderTextColor={colors.secondary}
            secureTextEntry
          />
        </View>
        
        <View style={styles.switchContainer}>
          <Text style={[styles.label, { color: colors.text }]}>Admin Privileges</Text>
          <Switch
            value={editedUser.isAdmin}
            onValueChange={(value) => setEditedUser({ ...editedUser, isAdmin: value })}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.background}
          />
        </View>
        
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Subscription Tier</Text>
          <View style={styles.radioContainer}>
            {subscriptionPlans.map((plan) => (
              <TouchableOpacity
                key={plan._id}
                style={styles.radioOption}
                onPress={() => setEditedUser({ ...editedUser, subscriptionTier: plan._id })}
              >
                <View style={[
                  styles.radioButton,
                  { borderColor: colors.primary },
                  (editedUser.subscriptionTier?.toLowerCase() === plan._id.toLowerCase()) && 
                  { backgroundColor: colors.primary }
                ]} />
                <Text style={[styles.radioLabel, { color: colors.text }]}>{plan.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Bio</Text>
          <TextInput
            style={[styles.textArea, { color: colors.text, backgroundColor: colors.input }]}
            value={editedUser.bio}
            onChangeText={(text) => setEditedUser({ ...editedUser, bio: text })}
            placeholder="Enter user bio"
            placeholderTextColor={colors.secondary}
            multiline
            numberOfLines={4}
          />
        </View>
        
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.secondary + '30' }]}
            onPress={resetEditMode}
          >
            <Text style={[styles.actionButtonText, { color: colors.text }]}>Cancel</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.primary }]}
            onPress={handleSaveChanges}
            disabled={isSavingChanges || !hasChanges()}
          >
            {isSavingChanges ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.actionButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };
  
  const renderDetailsView = () => {
    if (!user) return null;
    
    return (
      <View style={styles.detailsContainer}>
        <View style={[styles.detailCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: colors.secondary }]}>Email:</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{user.email}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: colors.secondary }]}>Account Created:</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>
              {new Date(user.createdAt).toLocaleDateString()}
            </Text>
          </View>
          
          {user.lastActive && (
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: colors.secondary }]}>Last Active:</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>
                {new Date(user.lastActive).toLocaleDateString()}
              </Text>
            </View>
          )}
           <View style={styles.statRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.text }]}>{user.postsCount}</Text>
              <Text style={[styles.statLabel, { color: colors.secondary }]}>Posts</Text>
            </View>
            
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.text }]}>{user.followersCount}</Text>
              <Text style={[styles.statLabel, { color: colors.secondary }]}>Followers</Text>
            </View>
            
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.text }]}>{user.followingCount}</Text>
              <Text style={[styles.statLabel, { color: colors.secondary }]}>Following</Text>
            </View>
          </View>
        </View>
        
        {user.bio && (
          <View style={[styles.bioCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.bioLabel, { color: colors.secondary }]}>Bio:</Text>
            <Text style={[styles.bioText, { color: colors.text }]}>{user.bio}</Text>
          </View>
        )}
      </View>
    );
  };
  
  const renderActionButtons = () => {
    if (!user) return null;
    
    return (
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={[styles.iconButton, { backgroundColor: colors.primary + '20' }]}
          onPress={handleEditToggle}
        >
          <Ionicons name="create-outline" size={20} color={colors.primary} />
          <Text style={[styles.iconButtonText, { color: colors.primary }]}>Edit</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.iconButton,
            { backgroundColor: user.isBlocked ? colors.success + '20' : colors.danger + '20' }
          ]}
          onPress={handleBlockUser}
        >
          <Ionicons
            name={user.isBlocked ? 'lock-open-outline' : 'lock-closed-outline'}
            size={20}
            color={user.isBlocked ? colors.success : colors.danger}
          />
          <Text
            style={[
              styles.iconButtonText,
              { color: user.isBlocked ? colors.success : colors.danger }
            ]}
          >
            {user.isBlocked ? 'Unblock' : 'Block'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.iconButton,
            { backgroundColor: user.isSuspended ? colors.success + '20' : colors.warning + '20' }
          ]}
          onPress={() => {
            if (user.isSuspended) {
              handleUnsuspendUser();
            } else {
              setShowSuspendOptions(true);
            }
          }}
        >
          <Ionicons
            name={user.isSuspended ? 'time-outline' : 'timer-outline'}
            size={20}
            color={user.isSuspended ? colors.success : colors.warning}
          />
          <Text
            style={[
              styles.iconButtonText,
              { color: user.isSuspended ?  colors.success : colors.warning }
            ]}
          >
            {user.isSuspended ? 'Unsuspend' : 'Suspend'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.iconButton, { backgroundColor: colors.danger + '20' }]}
          onPress={() => setShowDeleteConfirm(true)}
        >
          <Ionicons name="trash-outline" size={20} color={colors.danger} />
          <Text style={[styles.iconButtonText, { color: colors.danger }]}>Delete</Text>
        </TouchableOpacity>
      </View>
    );
  };
  
  const renderDeleteConfirmation = () => (
    <View style={[styles.confirmOverlay, { backgroundColor: colors.background + 'e0' }]}>
      <View style={[styles.confirmBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Ionicons name="warning-outline" size={48} color={colors.danger} />
        <Text style={[styles.confirmTitle, { color: colors.danger }]}>Delete User?</Text>
        <Text style={[styles.confirmText, { color: colors.text }]}>
          This action cannot be undone. All user data, posts, and comments will be permanently deleted.
        </Text>
        
        <View style={styles.confirmButtons}>
          <TouchableOpacity
            style={[styles.confirmButton, { backgroundColor: colors.secondary + '30' }]}
            onPress={() => setShowDeleteConfirm(false)}
          >
            <Text style={[styles.confirmButtonText, { color: colors.text }]}>Cancel</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.confirmButton, { backgroundColor: colors.danger }]}
            onPress={handleDeleteUser}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.confirmButtonText}>Delete</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
  
  const renderSuspendOptions = () => (
    <View style={[styles.confirmOverlay, { backgroundColor: colors.background + 'e0' }]}>
      <View style={[styles.confirmBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.confirmTitle, { color: colors.warning }]}>Suspend User</Text>
        <Text style={[styles.confirmText, { color: colors.text }]}>
          The user will be temporarily prevented from accessing their account.
        </Text>
        
        <Text style={[styles.suspendDurationLabel, { color: colors.text }]}>
          Suspension duration: {suspendDuration} days
        </Text>
        
        <View style={styles.durationOptions}>
          <TouchableOpacity
            style={[
              styles.durationButton,
              suspendDuration === 1 && { backgroundColor: colors.warning + '30' }
            ]}
            onPress={() => setSuspendDuration(1)}
          >
            <Text style={[styles.durationButtonText, { color: colors.text }]}>1 day</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.durationButton,
              suspendDuration === 3 && { backgroundColor: colors.warning + '30' }
            ]}
            onPress={() => setSuspendDuration(3)}
          >
            <Text style={[styles.durationButtonText, { color: colors.text }]}>3 days</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.durationButton,
              suspendDuration === 7 && { backgroundColor: colors.warning + '30' }
            ]}
            onPress={() => setSuspendDuration(7)}
          >
            <Text style={[styles.durationButtonText, { color: colors.text }]}>7 days</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.durationButton,
              suspendDuration === 30 && { backgroundColor: colors.warning + '30' }
            ]}
            onPress={() => setSuspendDuration(30)}
          >
            <Text style={[styles.durationButtonText, { color: colors.text }]}>30 days</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.confirmButtons}>
          <TouchableOpacity
            style={[styles.confirmButton, { backgroundColor: colors.secondary + '30' }]}
            onPress={() => setShowSuspendOptions(false)}
          >
            <Text style={[styles.confirmButtonText, { color: colors.text }]}>Cancel</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.confirmButton, { backgroundColor: colors.warning }]}
            onPress={handleSuspendUser}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.confirmButtonText}>Suspend</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={[styles.modalBackdrop, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
        <KeyboardAvoidingView
          style={styles.modalContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={28} color={colors.text} />
            </TouchableOpacity>
            
            {!isCreatingUser && !user && (
              <TouchableOpacity
                style={[styles.createButton, { backgroundColor: colors.primary }]}
                onPress={handleCreateUser}
              >
                <Ionicons name="add" size={20} color="#fff" />
                <Text style={styles.createButtonText}>Create User</Text>
              </TouchableOpacity>
            )}
          </View>
          
          {isLoading && !user ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.text }]}>Loading user data...</Text>
            </View>
          ) : error ? (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle" size={48} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
              <TouchableOpacity
                style={[styles.retryButton, { backgroundColor: colors.primary }]}
                onPress={fetchUserDetails}
              >
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : isCreatingUser ? (
            renderCreateUserForm()
          ) : (
            renderUserDetails()
          )}
        </View>
      </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',

  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    height: '100%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  closeButton: {
    padding: 5,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  createButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 6,
  },
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    marginTop: 16,
    marginBottom: 20,
    fontSize: 16,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  header: {
    marginBottom: 20,
  },
  headerText: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 16,
  },
  placeholderAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  placeholderText: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  nameContainer: {
    flex: 1,
  },
  nameText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  usernameText: {
    fontSize: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    flexWrap: 'wrap',
  },
  subscriptionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 4,
  },
  subscriptionText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  adminBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 4,
  },
  adminBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  verifiedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginBottom: 4,
  },
  verifiedBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  statusText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  detailsContainer: {
    marginBottom: 20,
  },
  detailCard: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  detailLabel: {
    width: 120,
    fontSize: 14,
    fontWeight: '500',
  },
  detailValue: {
    flex: 1,
    fontSize: 14,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  bioCard: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  bioLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  bioText: {
    fontSize: 14,
    lineHeight: 20,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 20,
  },
  iconButton: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    width: 80,
  },
  iconButtonText: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  formContainer: {
    marginVertical: 12,
  },
  formGroup: {
    marginBottom: 16,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfWidth: {
    width: '48%',
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
  },
  input: {
    height: 40,
    borderRadius: 6,
    paddingHorizontal: 12,
  },
  textArea: {
    height: 100,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingTop: 8,
    textAlignVertical: 'top',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  radioContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
    marginBottom: 10,
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  radioLabel: {
    fontSize: 14,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 6,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  confirmOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  confirmBox: {
    width: '80%',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  confirmTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginVertical: 10,
  },
  confirmText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  suspendDurationLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 12,
  },
  durationOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 20,
  },
  durationButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginHorizontal: 6,
    marginBottom: 8,
  },
  durationButtonText: {
    fontSize: 14,
  },
  confirmButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  confirmButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 6,
    marginHorizontal: 10,
    width: '40%',
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});

export default UserDetailModal;
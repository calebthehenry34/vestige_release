import React, { useEffect, useRef, useState } from 'react';
import userService from '../../services/userService';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
  Platform,
  Animated,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { SimplifiedUser } from '../../types/post';
import ProfileAvatar from '../Common/ProfileAvatar';
import { useNavigation } from '@react-navigation/native';
import { MainStackNavigationProp } from '../../types/navigation';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { router } from 'expo-router';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface Props {
  visible: boolean;
  onClose: () => void;
  likes: SimplifiedUser[];
  postOwnerId?: string;
}

const LikesListModal: React.FC<Props> = ({
  visible,
  onClose,
  likes,
  postOwnerId,
}) => {
  const { isDarkMode } = useTheme();
  const navigation = useNavigation<MainStackNavigationProp<'Post'>>();
  const { settings } = useSettings();
  const { user } = useAuth();

  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const isPostOwner = user?.id === postOwnerId;
  const [canViewLikes, setCanViewLikes] = useState(isPostOwner);

  // Check permissions and animate modal
  useEffect(() => {
    if (visible) {
      if (isPostOwner) {
        // Post owners can always see likes
        setCanViewLikes(true);
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          friction: 8,
          tension: 40,
        }).start();
      } else if (postOwnerId) {
        // For non-owners, check permissions
        const checkPermission = async () => {
          try {
            const postOwnerUsername = likes?.[0]?.username || '';
            if (postOwnerUsername) {
              const postOwnerProfile =
                await userService.getProfile(postOwnerUsername);
              const canView =
                postOwnerProfile?.settings?.privacy?.showLikesModal !== false;
              setCanViewLikes(canView);

              if (!canView) {
                onClose();
              } else {
                Animated.spring(slideAnim, {
                  toValue: 0,
                  useNativeDriver: true,
                  friction: 8,
                  tension: 40,
                }).start();
              }
            }
          } catch (err) {
            console.error('Error checking like viewing permissions:', err);
            onClose();
          }
        };
        checkPermission();
      }
    } else {
      // Close animation when modal is hidden
      Animated.timing(slideAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, isPostOwner, postOwnerId, likes]);

  // Don't render anything if not visible or can't view likes
  if (!visible || (!isPostOwner && !canViewLikes)) {
    return null;
  }

  return (
    <View style={styles.modalContainer}>
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      />
      <Animated.View
        style={[
          styles.modalContent,
          { backgroundColor: isDarkMode ? '#000000' : '#ffffff' },
          { transform: [{ translateY: slideAnim }] },
        ]}
      >
        <View style={styles.handleContainer}>
          <View
            style={[
              styles.handle,
              { backgroundColor: isDarkMode ? '#ffffff33' : '#00000033' },
            ]}
          />
        </View>

        <View style={styles.header}>
          <Text
            style={[
              styles.title,
              { color: isDarkMode ? '#ffffff' : '#000000', textAlign: 'left' },
            ]}
          >
            Likes
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <MaterialCommunityIcons
              name="close"
              size={24}
              color={isDarkMode ? '#ffffff' : '#000000'}
            />
          </TouchableOpacity>
        </View>

        <FlatList
          data={likes}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.userItem}
              onPress={() => {
                onClose();
                router.push(`/profile?userId=${item._id}`);
                // navigation.navigate('Profile', { userId: item._id });
              }}
            >
              <ProfileAvatar
                username={item.username || ''}
                profilePicture={item.profilePicture || null}
                updatedAt={new Date().toISOString()}
                avatarStyle={styles.avatar}
              />
              <View style={styles.userInfo}>
                <Text
                  style={[
                    styles.username,
                    { color: isDarkMode ? '#ffffff' : '#000000' },
                  ]}
                >
                  {item.username}
                </Text>
              </View>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    zIndex: 1000,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: SCREEN_HEIGHT * 0.7,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  handleContainer: {
    width: '100%',
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 20,
    marginBottom: 20,
    position: 'relative',
  },
  title: {
    fontSize: 18,
    fontFamily: 'Roobert-Medium',
    textAlign: 'left',
    flex: 1,
  },
  closeButton: {
    position: 'absolute',
    right: 20,
    padding: 5,
  },
  listContent: {
    paddingHorizontal: 20,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
  },
  userInfo: {
    marginLeft: 12,
    flex: 1,
  },
  username: {
    fontSize: 15,
    fontFamily: 'Roobert-Medium',
  },
  restrictedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  restrictedText: {
    fontSize: 16,
    fontFamily: 'Roobert-Regular',
    textAlign: 'center',
    marginTop: 20,
    opacity: 0.8,
  },
});

export default LikesListModal;

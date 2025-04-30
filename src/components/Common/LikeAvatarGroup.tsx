import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SimplifiedUser } from '../../types/post';
import ProfileAvatar from './ProfileAvatar';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { MainStackParamList } from '../../types/navigation';
import { router } from 'expo-router';

interface LikeAvatarGroupProps {
  likes: SimplifiedUser[];
  maxDisplay?: number;
  isDarkMode?: boolean;
  size?: number;
  showText?: boolean;
  onPress?: () => void;
}

const LikeAvatarGroup: React.FC<LikeAvatarGroupProps> = ({
  likes,
  maxDisplay = 3,
  isDarkMode = true,
  size = 26,
  showText = false,
  onPress,
}) => {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const totalLikes = likes?.length || 0;
  const displayLikes = likes?.slice(0, maxDisplay) || [];
  const remainingCount = totalLikes - maxDisplay;
  const showSingleLike = totalLikes === 1;

  const containerStyles = [
    styles.likesContainer,
    onPress ? styles.pressable : null,
  ];

  const avatarContainerSize = size + 4; // Add a little extra for the border

  const handleUserPress = (userId: string | undefined) => {
    if (userId) {
      // navigation.navigate('Profile', { userId });
      router.push(`/profile?userId=${userId}`);
    }
  };

  const content = (
    <>
      <View style={styles.avatarsRow}>
        {showSingleLike
          ? likes?.[0] && (
              <TouchableOpacity
                onPress={() => handleUserPress(likes?.[0]?._id)}
                style={[
                  styles.likeAvatarWrapper,
                  {
                    zIndex: 1,
                    borderColor: isDarkMode ? '#ffffff1A' : '#0000001A',
                    width: avatarContainerSize,
                    height: avatarContainerSize,
                    borderRadius: avatarContainerSize / 2,
                  },
                ]}
              >
                <ProfileAvatar
                  username={likes[0]?.username || 'Unknown'}
                  profilePicture={likes[0]?.profilePicture}
                  size={size}
                  containerStyle={styles.likeAvatar}
                  updatedAt={new Date().toISOString()}
                  rounded={true}
                />
              </TouchableOpacity>
            )
          : // Only show unique users - remove duplicates
            [
              ...new Map(displayLikes.map((like) => [like._id, like])).values(),
            ].map(
              (like, index) =>
                like && (
                  <TouchableOpacity
                    key={like._id || index}
                    onPress={() => handleUserPress(like._id)}
                    style={[
                      styles.likeAvatarWrapper,
                      {
                        zIndex: maxDisplay - index,
                        marginLeft: index > 0 ? -(avatarContainerSize / 3) : 0,
                        borderColor: isDarkMode ? '#ffffff1A' : '#0000001A',
                        width: avatarContainerSize,
                        height: avatarContainerSize,
                        borderRadius: avatarContainerSize / 2,
                      },
                    ]}
                  >
                    <ProfileAvatar
                      username={like.username || 'Unknown'}
                      profilePicture={like.profilePicture}
                      size={size}
                      containerStyle={styles.likeAvatar}
                      updatedAt={new Date().toISOString()}
                      rounded={true}
                      showPlaceholder={true}
                    />
                  </TouchableOpacity>
                )
            )}
        {remainingCount > 0 && (
          <View
            style={[
              styles.likeAvatarWrapper,
              {
                zIndex: 0,
                marginLeft: -(avatarContainerSize / 3),
                borderColor: isDarkMode ? '#ffffff1A' : '#0000001A',
                backgroundColor: isDarkMode ? '#333333' : '#E5E5E5',
                width: avatarContainerSize,
                height: avatarContainerSize,
                borderRadius: avatarContainerSize / 2,
              },
            ]}
          >
            <Text
              style={[
                styles.moreLikes,
                {
                  color: isDarkMode ? '#ffffff' : '#000000',
                  fontSize: size / 2,
                },
              ]}
            >
              +{remainingCount}
            </Text>
          </View>
        )}
      </View>

      {showText && totalLikes > 0 && (
        <Text
          style={[
            styles.likedText,
            { color: isDarkMode ? '#ffffff' : '#000000' },
          ]}
        >
          {totalLikes > 0 && ' liked'}
        </Text>
      )}
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity style={containerStyles} onPress={onPress}>
        {content}
      </TouchableOpacity>
    );
  }

  return <View style={containerStyles}>{content}</View>;
};

const styles = StyleSheet.create({
  likesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pressable: {
    opacity: 1,
  },
  avatarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  likedText: {
    fontFamily: 'Roobert-Regular',
    fontSize: 14,
    marginLeft: 6,
  },
  likeAvatarWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  likeAvatar: {
    marginRight: 0,
  },
  moreLikes: {
    fontFamily: 'Roobert-Medium',
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default LikeAvatarGroup;

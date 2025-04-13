import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface FollowButtonProps {
  isFollowing: boolean;
  isFollowLoading: boolean;
  onPress: () => void;
}

const FollowButton: React.FC<FollowButtonProps> = ({
  isFollowing,
  isFollowLoading,
  onPress,
}) => {
  return (
    <TouchableOpacity
      style={[
        styles.followButton,
        isFollowing && styles.followingButton,
      ]}
      onPress={onPress}
      disabled={isFollowLoading}
    >
      <LinearGradient
        colors={isFollowing ? ['#A3A3A3', '#828282'] : ['#ae52e3', '#7928a9']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {isFollowLoading ? (
        <ActivityIndicator size="small" color="#F4F4F5" />
      ) : (
        <Text style={styles.followButtonText}>
          {isFollowing ? 'Following' : 'Follow'}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  followButton: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 25,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  followingButton: {
    backgroundColor: '#A3A3A3',
  },
  followButtonText: {
    color: '#F4F4F5',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default FollowButton;

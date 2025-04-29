import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Text,
  Image,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Six } from '../../../types/six';
import { useTheme } from '../../../context/ThemeContext';
// Removed MaterialCommunityIcons import as it's no longer needed
import ProfileAvatar from '../../../components/Common/ProfileAvatar';
import { getMediaUrl } from '../../../utils/imageUtils';

// Increase tile dimensions
const TILE_WIDTH = 150; // Increased width
const TILE_HEIGHT = 250; // Increased height (maintaining ~9:16 ratio)

interface SixTileProps {
  six: Six;
  onPress: (six: Six) => void;
  style?: any;
}

const SixTile: React.FC<SixTileProps> = ({ six, onPress, style }) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';

  // Handle press event
  const handlePress = () => {
    onPress(six);
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={[styles.tileContainer, style]}
    >
      <View
        style={[
          styles.tileWrapper,
          {
            borderColor: six.isViewed ? '#f1f1f2' : '#0d0d0d',
          },
        ]}
      >
        <View style={styles.imageContainer}>
          {/* Thumbnail image */}
          <Image
            source={{ uri: six.thumbnailUrl }}
            style={styles.thumbnailImage}
            resizeMode="cover"
          />

          {/* Removed Stopwatch Icon Overlay */}
        </View>

        {/* Gradient overlay at the bottom for text legibility */}
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.7)']}
          style={styles.gradient}
        />

        {/* Profile Avatar */}
        <View style={styles.avatarContainer}>
          <ProfileAvatar
            username={six.user.username}
            profilePicture={six.user.profilePicture}
            size={20} // Slightly larger avatar for the bigger tile
          />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  tileContainer: {
    marginRight: 8,
    marginBottom: 8,
  },
  tileWrapper: {
    width: TILE_WIDTH,
    height: TILE_HEIGHT,
    borderRadius: 12,
    borderWidth: 2,
    overflow: 'hidden',
  },
  imageContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 25,
  },
  avatarContainer: {
    position: 'absolute',
    bottom: 8,
    left: 8,
  },
});

export default SixTile;

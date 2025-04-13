import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Share, // Keep Share import if needed elsewhere, otherwise remove
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons, Feather, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Story } from '../../../../types/story';

interface StoryActionsProps {
  story: Story;
  isDark?: boolean;
  onLike?: (storyId: string) => void;
  onCommentPress?: () => void;
  isMuted?: boolean;
  toggleMute?: () => void;
}

const StoryActions: React.FC<StoryActionsProps> = ({
  story,
  isDark = true,
  onLike,
  onCommentPress,
  isMuted,
  toggleMute,
}) => {

  console.log(`[StoryActions] Rendering for story ${story._id}, liked status: ${story.liked}, isMuted: ${isMuted}`);

  // handleShare function removed

  const isVideo = story.media?.type === 'video';

  return (
    <LinearGradient
      colors={['transparent', 'rgba(0,0,0,0.5)']}
      style={styles.container}
    >
      <View style={styles.content}>
        {/* Left Action (Mute/Unmute for videos) */}
        <View style={styles.leftActions}>
          {isVideo && (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={toggleMute}
            >
              <Ionicons
                name={isMuted ? "volume-mute" : "volume-high"}
                size={24}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          )}
          {!isVideo && <View style={styles.actionButtonPlaceholder} />}
        </View>

        {/* Right-aligned Actions */}
        <View style={styles.rightActions}>
          {/* Like Button */}
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              if (onLike) {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onLike(story._id);
              }
            }}
          >
            <MaterialCommunityIcons
              name={story.liked ? 'heart' : 'heart-outline'}
              size={26}
              color={story.liked ? '#EF4444' : '#FFFFFF'}
            />
          </TouchableOpacity>

          {/* Comment Button */}
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onCommentPress}
          >
            <Ionicons name="chatbubble-outline" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Share Button Removed */}
        </View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 32,
    paddingTop: 100, // Gradient height
    zIndex: 5,
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'space-between', // Space between left and right actions
    alignItems: 'flex-end',
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 40, // Ensure space even if button isn't rendered
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16, // Gap between right-side buttons
  },
  actionButton: {
    padding: 8,
  },
  actionButtonPlaceholder: { // Placeholder to maintain layout when mute isn't shown
    width: 40, // Match approx width of the button + padding
    height: 40,
  },
});

export default StoryActions;

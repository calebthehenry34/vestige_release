import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import BottomSheet, { BottomSheetBackdrop } from '@gorhom/bottom-sheet';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import PostComments from './PostComments';
import { Post } from '../../types/post';

interface PostCommentsDrawerProps {
  post: Post;
  isVisible: boolean;
  onClose: () => void;
  onComment: (updatedPost: Post) => void;
}

const PostCommentsDrawer: React.FC<PostCommentsDrawerProps> = ({
  post,
  isVisible,
  onClose,
  onComment,
}) => {
  const { themeMode } = useTheme();
  const { user } = useAuth();
  const isDarkMode = themeMode === 'dark';
  const bottomSheetRef = useRef<BottomSheet>(null);
  const { height } = useWindowDimensions();

  // Calculate snap points based on screen height
  const snapPoints = useMemo(() => {
    const maxHeight = height * 0.8; // 80% of screen height
    return ['1%', maxHeight];
  }, [height]);

  // Callbacks
  const handleSheetChanges = useCallback(
    (index: number) => {
      if (index === 0) {
        onClose();
      }
    },
    [onClose]
  );

  // Control the drawer state
  useEffect(() => {
    if (isVisible) {
      bottomSheetRef.current?.expand();
    } else {
      bottomSheetRef.current?.collapse();
    }
  }, [isVisible]);

  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={0}
        appearsOnIndex={1}
        opacity={0.5}
      />
    ),
    []
  );

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={isVisible ? 1 : 0}
      snapPoints={snapPoints}
      onChange={handleSheetChanges}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      handleIndicatorStyle={{
        backgroundColor: isDarkMode ? '#ffffff33' : '#00000033',
      }}
      backgroundStyle={{
        backgroundColor: isDarkMode ? '#000000' : '#ffffff',
      }}
    >
      <View
        style={[
          styles.container,
          { backgroundColor: isDarkMode ? '#000000' : '#ffffff' },
        ]}
      >
        <PostComments
          post={post}
          onComment={onComment}
          currentUser={user}
          isInitialRender={true}
          insideScrollView={true} // Fix for nested VirtualizedLists error
          onReply={(comment) => {
            // This will handle the reply action when tapped from within the drawer
            // Make sure we create a new comment object to force state updates
            console.log('PostCommentsDrawer: Reply to', comment.user?.username);

            // Provide haptic feedback
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

            // Pass the comment through to the PostComments component
            // Creating a new object ensures React detects the change
            return { ...comment };
          }}
        />
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default PostCommentsDrawer;

import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { Animated, StyleSheet, TouchableOpacity, View, Text } from 'react-native';
import { Swipeable, RectButton } from 'react-native-gesture-handler';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// Use the correct type for Material Community Icons
type MaterialIconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export interface SwipeableItemProps {
  children: React.ReactNode;
  onDelete?: () => void;
  onAction?: () => void;
  onSwipeOpen?: () => void;
  onSwipeClose?: () => void;
  actionIconName?: MaterialIconName;
  actionLabel?: string;
  actionColor?: string;
  deleteIconName?: MaterialIconName;
  deleteLabel?: string;
  deleteColor?: string;
  showDeleteAction?: boolean;
  showCustomAction?: boolean;
  containerStyle?: object;
  rightThreshold?: number;
  friction?: number;
  overshootRight?: boolean;
}

export interface SwipeableItemRef {
  close: () => void;
}

const SwipeableItem = forwardRef<SwipeableItemRef, SwipeableItemProps>((props, ref) => {
  const {
    children,
    onDelete,
    onAction,
    onSwipeOpen,
    onSwipeClose,
    actionIconName = 'flag-outline',
    actionLabel = 'Report',
    actionColor = '#FF9500',
    deleteIconName = 'trash-can-outline',
    deleteLabel = 'Delete',
    deleteColor = '#FF3B30',
    showDeleteAction = true,
    showCustomAction = false,
    containerStyle,
    rightThreshold = 30,
    friction = 2,
    overshootRight = false,
  } = props;

  const swipeableRef = useRef<Swipeable>(null);

  // Expose close method to parent
  useImperativeHandle(ref, () => ({
    close: () => {
      swipeableRef.current?.close();
    }
  }));

  const renderRightActions = (
    progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>
  ) => {
    // Create smoother animations with multiple interpolations
    const trans = dragX.interpolate({
      inputRange: [-100, 0],
      outputRange: [0, 40], // Reduced gap between content and buttons
      extrapolate: 'clamp',
    });
    
    // Add scale animation for better feedback
    const scale = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [0.9, 1],
      extrapolate: 'clamp',
    });

    // Add opacity animation for smoother appearance
    const opacity = progress.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [0, 0.6, 1],
      extrapolate: 'clamp',
    });

    return (
      <View style={styles.rightActionsContainer}>
        {showCustomAction && onAction && (
          <Animated.View
            style={[
              styles.actionContainer,
              {
                backgroundColor: actionColor,
                transform: [
                  { translateX: trans },
                  { scale: scale }
                ],
                opacity: opacity,
              },
            ]}
          >
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => {
                swipeableRef.current?.close();
                onAction();
              }}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name={actionIconName} size={24} color="#FFFFFF" />
              <Text style={styles.actionText}>{actionLabel}</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
        
        {showDeleteAction && onDelete && (
          <Animated.View
            style={[
              styles.deleteContainer,
              {
                backgroundColor: deleteColor,
                transform: [
                  { translateX: showCustomAction ? trans : 0 },
                  { scale: scale }
                ],
                opacity: opacity,
              },
            ]}
          >
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => {
                swipeableRef.current?.close();
                onDelete();
              }}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name={deleteIconName} size={24} color="#FFFFFF" />
              <Text style={styles.actionText}>{deleteLabel}</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>
    );
  };

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={renderRightActions}
      onSwipeableOpen={() => onSwipeOpen?.()}
      onSwipeableClose={() => onSwipeClose?.()}
      friction={friction}
      overshootRight={overshootRight}
      rightThreshold={rightThreshold}
      containerStyle={[styles.container, containerStyle]}
    >
      {children}
    </Swipeable>
  );
});

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderRadius: 12,
    marginBottom: 0,
  },
  rightActionsContainer: {
    flexDirection: 'row',
    width: 180, // Adjusted width
    justifyContent: 'flex-end', // Align buttons to the right
    marginLeft: -90, // Negative margin to bring buttons closer to content
  },
  actionContainer: {
    width: 80,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12, // Match the deleteContainer border radius
  },
  deleteContainer: {
    width: 80,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12, // Apply full border radius to match the report button
  },
  actionButton: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: '100%',
  },
  deleteButton: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: '100%',
  },
  actionText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 12,
    marginTop: 4,
  },
});

export default SwipeableItem;

import React, { useRef } from 'react';
import {
  View,
  StyleSheet,
  PanResponder,
  Text,
  TouchableOpacity,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

interface DraggableOverlayProps {
  id: string;
  position: { x: number; y: number };
  onMove: (id: string, position: { x: number; y: number }) => void;
  onDelete: (id: string) => void;
  children: React.ReactNode;
}

const DraggableOverlay: React.FC<DraggableOverlayProps> = ({
  id,
  position,
  onMove,
  onDelete,
  children,
}) => {
  const initialPosition = useRef(position);

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      initialPosition.current = position;
    },
    onPanResponderMove: (_, gestureState) => {
      onMove(id, {
        x: initialPosition.current.x + gestureState.dx,
        y: initialPosition.current.y + gestureState.dy,
      });
    },
  });

  return (
    <View
      {...panResponder.panHandlers}
      style={[
        styles.container,
        {
          top: position.y,
          left: position.x,
        },
      ]}
    >
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => onDelete(id)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Icon name="close-circle" size={20} color="#FFFFFF" />
      </TouchableOpacity>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ translateX: -25 }, { translateY: -25 }],
  },
  deleteButton: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
});

export default DraggableOverlay;

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import Modal from 'react-native-modal';
import { Feather } from '@expo/vector-icons'; // Assuming Feather icons are used
import { useTheme } from '../../context/ThemeContext';

export interface ActionSheetItem {
  id: string;
  label: string;
  icon?: keyof typeof Feather.glyphMap; // Optional icon name from Feather
  onPress: () => void;
  isDestructive?: boolean; // Optional flag for destructive actions
}

interface BottomActionSheetProps {
  isVisible: boolean;
  onClose: () => void;
  actions: ActionSheetItem[];
}

const BottomActionSheet: React.FC<BottomActionSheetProps> = ({
  isVisible,
  onClose,
  actions,
}) => {
  const { isDarkMode } = useTheme();
  const backgroundColor = isDarkMode ? '#1C1C1E' : '#FFFFFF';
  const textColor = isDarkMode ? '#FFFFFF' : '#000000';
  const destructiveColor = '#FF3B30'; // Standard iOS destructive red

  return (
    <Modal
      isVisible={isVisible}
      onBackdropPress={onClose}
      onSwipeComplete={onClose}
      swipeDirection={['down']}
      style={styles.modal}
      backdropOpacity={0.3}
      animationIn="slideInUp"
      animationOut="slideOutDown"
      useNativeDriverForBackdrop // Improve performance
    >
      <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
        <View style={styles.handleContainer}>
          <View style={[styles.handle, { backgroundColor: isDarkMode ? '#555' : '#CCC' }]} />
        </View>
        {/* Container for the action buttons (Vertical List) */}
        <View style={styles.actionsListContainer}>
          {actions.map((action, index) => (
            <TouchableOpacity
              key={action.id}
              // Apply border bottom to all but the last item
              style={[
                styles.actionButton,
                index < actions.length - 1 && styles.actionButtonBorder
              ]}
              onPress={() => {
                onClose(); // Close modal first
                action.onPress(); // Then execute action
              }}
            >
              {/* Inner view to manage layout of text and icon */}
              <View style={styles.actionButtonContent}>
                {/* Text first (aligned left) */}
                <Text
                  style={[
                    styles.actionText,
                    { color: action.isDestructive ? destructiveColor : textColor },
                  ]}
                >
                  {action.label}
                </Text>
                {/* Icon second (aligned right) */}
                {action.icon && (
                  <Feather
                    name={action.icon}
                    size={22}
                    color={action.isDestructive ? destructiveColor : textColor}
                    style={styles.icon}
                  />
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modal: {
    justifyContent: 'flex-end',
    margin: 0,
  },
  safeArea: {
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    paddingBottom: 10,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 2.5,
  },
  actionsListContainer: { // Container for the vertical list of actions
    paddingHorizontal: 0, // Remove horizontal padding here, apply to button
    // Removed borderTopWidth, apply border to buttons instead
  },
  actionButton: { // Style for each row/button
    paddingVertical: 15, // Vertical padding for each button row
    paddingHorizontal: 20, // Horizontal padding within each button row
  },
  actionButtonBorder: { // Style for adding border between items
     borderBottomWidth: StyleSheet.hairlineWidth,
     borderBottomColor: 'rgba(128,128,128,0.2)', // Lighter separator
  },
  actionButtonContent: { // Inner view to layout text and icon
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between', // Push text left, icon right
  },
  icon: {
    // No specific margin needed with space-between
  },
  actionText: {
    fontSize: 17, // Match iOS ActionSheet font size
    fontFamily: 'Roobert-Regular',
  },
});

export default BottomActionSheet;

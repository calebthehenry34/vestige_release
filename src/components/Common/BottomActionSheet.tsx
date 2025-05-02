import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Modal,
  Animated,
  Dimensions,
  TouchableWithoutFeedback,
} from 'react-native';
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

  const slideAnim = React.useRef(new Animated.Value(0)).current;
  const backdropOpacity = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isVisible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0.3,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isVisible, slideAnim, backdropOpacity]);

  const { height } = Dimensions.get('window');
  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [height, 0],
  });

  return (
    <Modal
      visible={isVisible}
      transparent={true}
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <TouchableWithoutFeedback onPress={onClose}>
          <Animated.View
            style={[styles.backdrop, { opacity: backdropOpacity }]}
          />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.contentContainer,
            { backgroundColor, transform: [{ translateY }] },
          ]}
        >
          <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
            <View style={styles.handleContainer}>
              <View
                style={[
                  styles.handle,
                  { backgroundColor: isDarkMode ? '#555' : '#CCC' },
                ]}
              />
            </View>
            {/* Container for the action buttons (Vertical List) */}
            <View style={styles.actionsListContainer}>
              {actions.map((action, index) => (
                <TouchableOpacity
                  key={action.id}
                  // Apply border bottom to all but the last item
                  style={[
                    styles.actionButton,
                    index < actions.length - 1 && styles.actionButtonBorder,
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
                        {
                          color: action.isDestructive
                            ? destructiveColor
                            : textColor,
                        },
                      ]}
                    >
                      {action.label}
                    </Text>
                    {/* Icon second (aligned right) */}
                    {action.icon && (
                      <Feather
                        name={action.icon}
                        size={22}
                        color={
                          action.isDestructive ? destructiveColor : textColor
                        }
                        style={styles.icon}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    margin: 0,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000',
  },
  contentContainer: {
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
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
  actionsListContainer: {
    // Container for the vertical list of actions
    paddingHorizontal: 0, // Remove horizontal padding here, apply to button
    // Removed borderTopWidth, apply border to buttons instead
  },
  actionButton: {
    // Style for each row/button
    paddingVertical: 15, // Vertical padding for each button row
    paddingHorizontal: 20, // Horizontal padding within each button row
  },
  actionButtonBorder: {
    // Style for adding border between items
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(128,128,128,0.2)', // Lighter separator
  },
  actionButtonContent: {
    // Inner view to layout text and icon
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

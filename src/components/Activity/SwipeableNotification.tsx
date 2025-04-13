import React, { useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Alert
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { FormattedNotification } from '../../types/notification';
import SwipeableItem, { SwipeableItemRef } from '../Common/SwipeableItem';

interface SwipeableNotificationProps {
  item: FormattedNotification;
  onPress: (notification: FormattedNotification) => void;
  onDelete: (notificationId: string) => void;
  renderContent: (item: FormattedNotification) => React.ReactElement;
}

const SwipeableNotification: React.FC<SwipeableNotificationProps> = ({
  item,
  onPress,
  onDelete,
  renderContent
}) => {
  const { isDarkMode } = useTheme();
  const swipeableRef = useRef<SwipeableItemRef>(null);

  const handleDelete = () => {
    Alert.alert(
      "Delete Notification",
      "Are you sure you want to delete this notification?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            onDelete(item._id);
            // Swipeable will be closed automatically by the component
          }
        }
      ]
    );
  };

  const handlePress = () => {
    // Provide haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress(item);
  };

  return (
    <View style={styles.container}>
      <SwipeableItem
        ref={swipeableRef}
        onDelete={handleDelete}
        showDeleteAction={true}
        showCustomAction={false}
        deleteIconName="delete"
        deleteLabel="Delete"
        deleteColor="#FF3B30"
        containerStyle={{ marginBottom: 1 }}
        friction={2}
        rightThreshold={30}
        overshootRight={false}
      >
        <TouchableOpacity
          onPress={handlePress}
          activeOpacity={0.7}
          style={[
            styles.notificationContainer,
            { backgroundColor: isDarkMode ? '#000000' : '#ffffff' }
          ]}
        >
          {renderContent(item)}
        </TouchableOpacity>
      </SwipeableItem>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  notificationContainer: {
    position: 'relative',
    width: '100%'
  }
});

export default SwipeableNotification;

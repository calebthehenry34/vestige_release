import React, { useState, useRef } from 'react';
import { 
  TouchableOpacity, 
  Text, 
  ActivityIndicator, 
  StyleSheet, 
  View, 
  Modal, 
  Animated, 
  TouchableWithoutFeedback,
  Alert,
  Dimensions,
  Platform
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialIcon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../types/navigation';

type NavigationProp = StackNavigationProp<RootStackParamList>;
import settingsService from '../../services/settingsService';
import { showMessage } from 'react-native-flash-message';

interface FollowButtonWithOptionsProps {
  isFollowing: boolean;
  isFollowLoading: boolean;
  onPress: () => void;
  userId?: string;
  username?: string;
}

const FollowButtonWithOptions: React.FC<FollowButtonWithOptionsProps> = ({
  isFollowing,
  isFollowLoading,
  onPress,
  userId,
  username,
}) => {
  const [menuVisible, setMenuVisible] = useState(false);
  const [blockLoading, setBlockLoading] = useState(false);
  const [buttonWidth, setButtonWidth] = useState(120); // Default width for consistent sizing
  const navigation = useNavigation<NavigationProp>();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  
  // For menu positioning - will be set in the button's View component
  const [buttonPosition, setButtonPosition] = useState({
    width: 0,
    height: 0,
    x: 0,
    y: 0
  });
  
  const buttonRef = useRef<View>(null);
  
  const showMenu = () => {
    if (buttonRef.current) {
      buttonRef.current.measure((fx, fy, width, height, px, py) => {
        setButtonPosition({
          width,
          height,
          x: px,
          y: py
        });
        
        // Store width for consistency
        setButtonWidth(width);
        
        // After getting position, show menu
        setMenuVisible(true);
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }).start();
      });
    }
  };

  const hideMenu = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => {
      setMenuVisible(false);
    });
  };

  const handleBlockUser = async () => {
    if (!userId) {
      console.error("Cannot block user: missing userId");
      return;
    }

    hideMenu();
    
    Alert.alert(
      "Block User",
      `Are you sure you want to block @${username}? You won't see their posts and they won't be able to see your profile or posts.`,
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Block",
          style: "destructive",
          onPress: async () => {
            try {
              setBlockLoading(true);
              await settingsService.blockUser(userId);
              // Display success message about blocking
              showMessage({
                message: `@${username} has been blocked`,
                description: "You can manage blocked accounts in your settings",
                type: "success",
                duration: 3000
              });
              
            } catch (error) {
              console.error("Error blocking user:", error);
              showMessage({
                message: "Failed to block user. Please try again.",
                type: "danger",
              });
            } finally {
              setBlockLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleReportUser = () => {
    hideMenu();
    Alert.alert(
      "Report User",
      `Do you want to report @${username} for inappropriate behavior?`,
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Report",
          onPress: () => {
            // Report functionality would go here
            showMessage({
              message: `@${username} has been reported`,
              type: "success",
            });
          }
        }
      ]
    );
  };

  const renderMenu = () => {
    return (
      <Modal
        transparent={true}
        visible={menuVisible}
        onRequestClose={hideMenu}
        animationType="none"
      >
        <TouchableWithoutFeedback onPress={hideMenu}>
          <View style={styles.modalOverlay}>
            <Animated.View 
              style={[
                styles.menuContainer,
                { 
                  opacity: fadeAnim,
                  // Position dropdown directly under the button
                  position: 'absolute',
                  top: buttonPosition.y + buttonPosition.height,
                  left: buttonPosition.x,
                  width: buttonPosition.width,
                  borderTopLeftRadius: 0,
                  borderTopRightRadius: 0
                }
              ]}
            >
              <TouchableOpacity
                style={styles.menuItem}
                onPress={handleBlockUser}
                disabled={blockLoading}
              >
                {blockLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <MaterialIcon name="block" size={15} color="#FFFFFF" />
                    <Text style={styles.blockText}>Block</Text>
                  </>
                )}
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.menuItem}
                onPress={handleReportUser}
              >
                <MaterialIcon name="report" size={15} color="#ffffff" />
                <Text style={styles.reportText}>Report</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    );
  };

  return (
    <View ref={buttonRef} collapsable={false} style={{width: buttonWidth}}>
      <TouchableOpacity
        style={[
          styles.followButton,
          {
            // Adjust button border radius when menu is open
            borderBottomLeftRadius: menuVisible ? 0 : 5,
            borderBottomRightRadius: menuVisible ? 0 : 5,
            width: '100%' // Make button width consistent
          },
          isFollowing ? styles.followingButton : styles.unfollowButton,
        ]}
        onPress={onPress}
        onLongPress={showMenu}
        delayLongPress={500}
        disabled={isFollowLoading}
      >
        {isFollowLoading ? (
          <ActivityIndicator size="small" color="#F4F4F5" />
        ) : (
          <View style={styles.buttonContent}>
            <Text style={styles.followButtonText}>
              {isFollowing ? 'Following' : 'Follow'}
            </Text>
            <Icon name="chevron-down" size={15} color="#F4F4F5" style={styles.chevron} />
          </View>
        )}
      </TouchableOpacity>
      {renderMenu()}
    </View>
  );
};

const styles = StyleSheet.create({
  followButton: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 5,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  followingButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.27)', // Nearly transparent
  },
  unfollowButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.27)', // Nearly transparent
  },
  followButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    marginLeft: 5,
  },
  modalOverlay: {
    flex: 1,
  },
  menuContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.27)', // Nearly transparent
    borderRadius: 5,
    paddingVertical: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  blockText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 12,
  },
  reportText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 12,
  },
});

export default FollowButtonWithOptions;

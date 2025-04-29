import React, { useState, useRef, useEffect } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
  Modal,
  Dimensions,
  Animated,
  TouchableWithoutFeedback,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import {
  clearCategoryCache,
  imageCacheService,
} from '../../utils/ImageCacheService';

interface ClearCacheButtonProps {
  onComplete?: () => void;
}

/**
 * Format bytes to a human-readable string
 */
const formatBytes = (bytes: number, decimals = 2): string => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

/**
 * A button component that clears the image cache and forces a refresh
 * to load images with highest quality settings
 */
const ClearCacheButton: React.FC<ClearCacheButtonProps> = ({ onComplete }) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const [isClearing, setIsClearing] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [clearedData, setClearedData] = useState({ size: 0, count: 0 });
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (modalVisible) {
      // Animate the modal sliding up
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      // Reset animation when modal is hidden
      slideAnim.setValue(0);
    }
  }, [modalVisible, slideAnim]);

  const handlePress = async () => {
    if (isClearing) return;

    setIsClearing(true);
    try {
      // Get cache info before clearing to know how much will be cleared
      const cacheInfoBefore = await imageCacheService.getCacheInfo();

      // Clear all image categories to ensure fresh loading
      await clearCategoryCache('explore');
      await clearCategoryCache('posts');
      await clearCategoryCache('profile');
      await clearCategoryCache('stories');

      // Try to clear any other cached images
      try {
        await imageCacheService.clearCache();
      } catch (e) {
        console.error('Error during full cache clear:', e);
      }

      // Set cleared data info
      setClearedData({
        size: cacheInfoBefore.totalSize,
        count: cacheInfoBefore.diskEntries,
      });

      // Show the modal with animation
      setModalVisible(true);

      // Update UI state
      setIsClearing(false);
      setIsComplete(true);

      // Reset complete state after modal is closed
      setTimeout(() => {
        setIsComplete(false);
      }, 3000);

      if (onComplete) {
        onComplete();
      }
    } catch (error) {
      console.error('Error clearing cache:', error);
      setIsClearing(false);
    }
  };

  const closeModal = () => {
    // Animate the modal sliding down
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setModalVisible(false);
    });
  };

  // Calculate translation based on animation value
  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [300, 0], // Start from below the screen and animate to position
  });

  return (
    <>
      <TouchableOpacity
        style={[
          styles.button,
          { backgroundColor: isDark ? '#333333' : '#000000' },
          isClearing ? styles.buttonDisabled : null,
          isComplete ? styles.buttonSuccess : null,
        ]}
        onPress={handlePress}
        disabled={isClearing}
      >
        {isClearing ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="small" color="#ffffff" />
            <Text style={styles.buttonText}>Clearing...</Text>
          </View>
        ) : (
          <Text style={styles.buttonText}>
            {isComplete ? 'Cache Cleared!' : 'Clear'}
          </Text>
        )}
      </TouchableOpacity>

      <Modal
        animationType="none"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <TouchableWithoutFeedback onPress={closeModal}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <Animated.View
                style={[
                  styles.modalContent,
                  {
                    backgroundColor: isDark ? '#333333' : '#FFFFFF',
                    transform: [{ translateY }],
                  },
                ]}
              >
                <View style={styles.modalHandle} />
                <Text
                  style={[
                    styles.modalTitle,
                    { color: isDark ? '#FFFFFF' : '#000000' },
                  ]}
                >
                  Cache Cleared!
                </Text>
                <View style={styles.modalContentBody}>
                  <Text
                    style={[
                      styles.modalText,
                      { color: isDark ? '#CCCCCC' : '#333333' },
                    ]}
                  >
                    {clearedData.count} images removed
                  </Text>
                  <Text
                    style={[
                      styles.modalText,
                      { color: isDark ? '#CCCCCC' : '#333333' },
                    ]}
                  >
                    {formatBytes(clearedData.size)} of storage freed
                  </Text>
                  <Text
                    style={[
                      styles.modalText,
                      {
                        marginTop: 10,
                        color: isDark ? '#CCCCCC' : '#333333',
                        fontStyle: 'italic',
                      },
                    ]}
                  >
                    This will force all images to reload at highest quality
                  </Text>
                </View>
                <TouchableOpacity
                  style={[
                    styles.closeButton,
                    { backgroundColor: isDark ? '#444444' : '#EEEEEE' },
                  ]}
                  onPress={closeModal}
                >
                  <Text
                    style={{
                      color: isDark ? '#FFFFFF' : '#000000',
                      fontFamily: 'Roobert-Medium',
                    }}
                  >
                    Close
                  </Text>
                </TouchableOpacity>
              </Animated.View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  button: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonSuccess: {
    backgroundColor: '#20bf6b',
  },
  buttonText: {
    color: '#ffffff',
    fontFamily: 'Roobert-Medium',
    fontSize: 14,
  },
  loaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    color: '#ffffff',
    fontFamily: 'Roobert-Medium',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingTop: 16,
    paddingBottom: 30,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    minHeight: 250,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#BBBBBB',
    borderRadius: 2,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Roobert-Medium',
    marginBottom: 20,
  },
  modalText: {
    fontSize: 16,
    fontFamily: 'Roobert-Regular',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalContentBody: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    width: '100%',
  },
  closeButton: {
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 10,
    marginTop: 20,
  },
});

export default ClearCacheButton;

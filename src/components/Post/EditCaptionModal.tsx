import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../../config';
import { Post } from '../../types/post';
import { useTheme } from '../../context/ThemeContext';

interface EditCaptionModalProps {
  post: Post;
  onClose: () => void;
  onUpdate?: (post: Post) => void;
  visible: boolean;
}

const EditCaptionModal: React.FC<EditCaptionModalProps> = ({
  post,
  onClose,
  onUpdate,
  visible
}) => {
  const [caption, setCaption] = useState(post?.caption || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const previousCaptionRef = useRef(post?.caption || '');
  const mounted = useRef(true);
  const { isDarkMode } = useTheme(); // Use the isDarkMode boolean directly

  useEffect(() => {
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleCancel = useCallback(() => {
    if (loading) return;
    
    if (caption.trim() !== previousCaptionRef.current.trim()) {
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes. Are you sure you want to close?',
        [
          {
            text: 'Cancel',
            style: 'cancel'
          },
          {
            text: 'Close',
            onPress: onClose
          }
        ]
      );
    } else {
      onClose();
    }
  }, [loading, caption, onClose]);

  useEffect(() => {
    if (error) setError('');
  }, [caption]);

  const validateCaption = (text: string) => {
    if (!text.trim()) {
      return 'Caption cannot be empty';
    }
    if (text.length > 2200) {
      return 'Caption must be less than 2200 characters';
    }
    return null;
  };

  const handleSubmit = async () => {
    if (loading) return;
    
    const trimmedCaption = caption.trim();
    
    if (trimmedCaption === previousCaptionRef.current.trim()) {
      onClose();
      return;
    }

    const validationError = validateCaption(trimmedCaption);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const optimisticPost = {
        ...post,
        caption: trimmedCaption
      };
      onUpdate?.(optimisticPost);

      const token = await AsyncStorage.getItem('token');
      // API_URL includes /api, backend route is PATCH /posts/:postId (though currently missing)
      const response = await fetch(`${API_URL}/posts/${post._id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ caption: trimmedCaption })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update caption');
      }

      if (mounted.current) {
        onUpdate?.(data);
        onClose();
      }
    } catch (err: any) {
      console.error('Error updating caption:', err);
      if (mounted.current) {
        setError(err.message || 'Failed to update caption. Please try again.');
        onUpdate?.({
          ...post,
          caption: previousCaptionRef.current
        });
      }
    } finally {
      if (mounted.current) {
        setLoading(false);
      }
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <Pressable style={styles.overlay} onPress={handleCancel}>
          <View 
            style={[
              styles.modalContent,
              { backgroundColor: isDarkMode ? '#27272a' : '#ffffff' }
            ]}
          >
            <Text style={[
              styles.title,
              { color: isDarkMode ? '#ffffff' : '#000000' }
            ]}>
              Edit Caption
            </Text>
            
            <View style={styles.inputContainer}>
              <TextInput
                value={caption}
                onChangeText={setCaption}
                style={[
                  styles.input,
                  { 
                    backgroundColor: isDarkMode ? '#3f3f46' : '#ffffff',
                    color: isDarkMode ? '#ffffff' : '#000000',
                    borderColor: error ? '#ef4444' : isDarkMode ? '#52525b' : '#e5e7eb'
                  }
                ]}
                multiline
                maxLength={2200}
                editable={!loading}
                autoFocus
                placeholder="Write a caption..."
                placeholderTextColor={isDarkMode ? '#a1a1aa' : '#9ca3af'}
              />
              
              <Text style={[
                styles.charCount,
                { 
                  color: error ? '#ef4444' : isDarkMode ? '#a1a1aa' : '#6b7280'
                }
              ]}>
                {error || `${caption.length}/2200 characters`}
              </Text>
            </View>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                onPress={handleCancel}
                disabled={loading}
                style={[
                  styles.button,
                  styles.cancelButton,
                  { opacity: loading ? 0.5 : 1 }
                ]}
              >
                <Text style={[
                  styles.buttonText,
                  { color: isDarkMode ? '#d4d4d8' : '#4b5563' }
                ]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSubmit}
                disabled={loading || caption.trim() === previousCaptionRef.current.trim()}
                style={[
                  styles.button,
                  styles.submitButton,
                  { opacity: (loading || caption.trim() === previousCaptionRef.current.trim()) ? 0.5 : 1 }
                ]}
              >
                <Text style={styles.submitButtonText}>
                  {loading ? 'Saving...' : 'Save Changes'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 500,
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
  },
  inputContainer: {
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    marginTop: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  button: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  cancelButton: {
    backgroundColor: 'transparent',
  },
  submitButton: {
    backgroundColor: '#3b82f6',
  },
  buttonText: {
    fontSize: 16,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
  },
});

export default EditCaptionModal;

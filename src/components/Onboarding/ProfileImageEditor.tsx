import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  Image,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PinchGestureHandler, State, PinchGestureHandlerGestureEvent } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedGestureHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

interface ProfileImageEditorProps {
  image: string;
  onSave: ({ croppedImage }: { croppedImage: string }) => void;
  onBack: () => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IMAGE_SIZE = SCREEN_WIDTH * 0.8;

const ProfileImageEditor: React.FC<ProfileImageEditorProps> = ({
  image,
  onSave,
  onBack,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);

  const pinchHandler = useAnimatedGestureHandler<
    PinchGestureHandlerGestureEvent,
    { startScale: number }
  >({
    onStart: (_, context) => {
      context.startScale = scale.value;
    },
    onActive: (event, context) => {
      scale.value = Math.max(0.5, Math.min(context.startScale * event.scale, 3));
    },
    onEnd: () => {
      savedScale.value = scale.value;
    },
  });

  const imageStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  const handleSave = async () => {
    if (loading) return;
    
    setLoading(true);
    setError(null);

    try {
      // Calculate crop based on scale and center
      const cropSize = IMAGE_SIZE / scale.value;
      const cropOffset = (IMAGE_SIZE - cropSize) / 2;

      const manipResult = await manipulateAsync(
        image,
        [
          {
            crop: {
              originX: cropOffset,
              originY: cropOffset,
              width: cropSize,
              height: cropSize,
            },
          },
          { resize: { width: 800 } },
        ],
        { compress: 0.8, format: SaveFormat.JPEG }
      );

      await onSave({ croppedImage: manipResult.uri });
    } catch (err) {
      console.error('Error saving image:', err);
      setError('Failed to process image. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Edit Photo</Text>
      </View>

      <View style={styles.imageContainer}>
        <PinchGestureHandler
          onGestureEvent={pinchHandler as any}
          onHandlerStateChange={(event) => {
            const nativeEvent = event.nativeEvent;
            if (nativeEvent.state === State.END) {
              savedScale.value = scale.value;
            }
          }}
        >
          <Animated.View style={[styles.imageWrapper, imageStyle]}>
            <Image source={{ uri: image }} style={styles.image} />
          </Animated.View>
        </PinchGestureHandler>
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={20} color="#fff" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
      
      <View style={styles.actionBar}>
        <TouchableOpacity
          onPress={onBack}
          disabled={loading}
          style={[styles.button, styles.cancelButton]}
        >
          <Text style={styles.buttonText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleSave}
          disabled={loading}
          style={[styles.button, styles.saveButton]}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Choose</Text>
          )}
        </TouchableOpacity>
      </View>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#262626',
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  imageWrapper: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    overflow: 'hidden',
    borderRadius: IMAGE_SIZE / 2,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.9)',
    ...Platform.select({
      ios: {
        paddingBottom: 34, // Account for bottom safe area
      },
    }),
  },
  button: {
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 8,
    minWidth: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  saveButton: {
    backgroundColor: '#ae52e3',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  errorContainer: {
    position: 'absolute',
    bottom: 90,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(220, 38, 38, 0.9)',
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    color: '#fff',
    fontSize: 14,
    flex: 1,
  },
});

export default ProfileImageEditor;

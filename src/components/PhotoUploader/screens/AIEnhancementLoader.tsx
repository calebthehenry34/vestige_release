import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  ActivityIndicator,
  SafeAreaView,
  Image,
  Dimensions
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import { useTheme } from '../../../context/ThemeContext';
import * as ImageManipulator from 'expo-image-manipulator';

type AIEnhancementLoaderProps = NativeStackScreenProps<MainStackParamList, 'AIEnhancementLoader'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// AI enhancement tips to display during "processing"
const AI_TIPS = [
  "Analyzing image composition...",
  "Optimizing contrast and saturation...",
  "Enhancing details and clarity...",
  "Applying smart color correction...",
  "Adjusting brightness levels...",
  "Reducing noise artifacts...",
  "Detecting optimal crop points...",
  "Refining image highlights and shadows...",
  "Finalizing image enhancement..."
];

const AIEnhancementLoader = ({ route, navigation }: AIEnhancementLoaderProps) => {
  const { uri } = route.params;
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [currentTip, setCurrentTip] = useState(0);
  const [progress, setProgress] = useState(0);
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Simulate AI processing with preset enhancements
  useEffect(() => {
    // Start animations
    startAnimations();

    // Simulate processing time
    const timer = setTimeout(() => {
      applyAIEnhancements();
    }, 5000);

    // Update tips and progress during "processing"
    const tipInterval = setInterval(() => {
      setCurrentTip(prev => (prev + 1) % AI_TIPS.length);
      setProgress(prev => Math.min(prev + 0.12, 0.95));
    }, 600);

    return () => {
      clearTimeout(timer);
      clearInterval(tipInterval);
    };
  }, []);

  // Start animations
  const startAnimations = () => {
    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        })
      ])
    ).start();

    // Rotation animation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true
      })
    ).start();

    // Scale animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.05,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true
        })
      ])
    ).start();
  };

  // Apply "AI" enhancements (actually just preset adjustments)
  const applyAIEnhancements = async () => {
    try {
      // Simulated AI enhancement - just apply basic image manipulations
      // Since ImageManipulator has limited operations, we'll just resize the image
      // In a real app, you would use a more comprehensive image processing library
      const enhancedImage = await ImageManipulator.manipulateAsync(
        uri,
        [
          { resize: { width: 1080 } }, // Ensure consistent size
        ],
        { 
          compress: 0.9, 
          format: ImageManipulator.SaveFormat.JPEG 
        }
      );
      
      // In a production app, you would use a more advanced library
      // or a backend service to provide real AI enhancements
      console.log('Applied simulated AI enhancements to image');

      // Complete the progress bar
      setProgress(1);
      
      // Navigate to the photo editor with the enhanced image
      setTimeout(() => {
        navigation.replace('PhotoEditor', {
          uri: enhancedImage.uri,
          utils: ['crop', 'filter', 'finetune'], // Reduced set of tools for simplified experience
          AIenhanced: true // Flag to indicate this was AI-enhanced
        });
      }, 500);
    } catch (error) {
      console.error('Failed to apply AI enhancements:', error);
      // If enhancement fails, just go to regular editor
      navigation.replace('PhotoEditor', { uri });
    }
  };

  // Interpolate rotation for animation
  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  });

  // Interpolate glow for animation
  const glow = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 5]
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#000' : '#fff' }]}>
      <View style={styles.contentContainer}>
        {/* Icon */}
        <Animated.View
          style={[
            styles.iconContainer,
            { 
              transform: [{ rotate: spin }, { scale: scaleAnim }],
              shadowOpacity: pulseAnim,
              backgroundColor: isDark ? 'rgba(174, 82, 228, 0.2)' : 'rgba(174, 82, 228, 0.1)'
            }
          ]}
        >
          <MaterialCommunityIcons 
            name="robot" 
            size={64} 
            color="#ae52e4" 
          />
        </Animated.View>
        
        {/* Title */}
        <Text style={[styles.title, { color: isDark ? '#fff' : '#000' }]}>
          AI Enhancement
        </Text>
        
        {/* Current action tip */}
        <Animated.Text 
          style={[
            styles.tip, 
            { 
              color: isDark ? '#ccc' : '#555',
              transform: [{ scale: scaleAnim }]
            }
          ]}
        >
          {AI_TIPS[currentTip]}
        </Animated.Text>
        
        {/* Image preview with overlay */}
        <View style={styles.imagePreviewContainer}>
          {uri ? (
            <View style={styles.imageWrapper}>
              <Image
                source={{ uri }}
                style={styles.imagePreview}
                resizeMode="cover"
              />
              <Animated.View 
                style={[
                  styles.imageOverlay,
                  { 
                    opacity: pulseAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.2, 0.4]
                    })
                  }
                ]}
              />
            </View>
          ) : (
            <View style={styles.imagePlaceholder}>
              <MaterialCommunityIcons 
                name="image-off" 
                size={40} 
                color={isDark ? '#555' : '#ddd'} 
              />
            </View>
          )}
        </View>
        
        {/* Progress bar */}
        <View style={styles.progressBarContainer}>
          <View 
            style={[
              styles.progressBar, 
              { 
                width: `${progress * 100}%`,
                backgroundColor: '#ae52e4' 
              }
            ]} 
          />
        </View>
        
        {/* Loading indicator */}
        <ActivityIndicator 
          size="small" 
          color="#ae52e4" 
          style={styles.loader} 
        />
        
        {/* Status text */}
        <Text style={[styles.statusText, { color: isDark ? '#aaa' : '#777' }]}>
          Please wait while we enhance your image...
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(174, 82, 228, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#ae52e4',
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 20,
    elevation: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12,
  },
  tip: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
    opacity: 0.8,
  },
  imagePreviewContainer: {
    width: SCREEN_WIDTH * 0.7,
    height: SCREEN_WIDTH * 0.7,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 32,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  imageWrapper: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#ae52e4',
    opacity: 0.3,
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressBarContainer: {
    width: '80%',
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#ae52e4',
  },
  loader: {
    marginBottom: 12,
  },
  statusText: {
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.7,
  },
});

export default AIEnhancementLoader;

import React, { useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ActivityIndicator,
  SafeAreaView,
  Animated,
  Easing
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { OnboardingStackParamList } from '../../types/navigation';
import { LinearGradient } from 'expo-linear-gradient';

type NavigationProp = StackNavigationProp<OnboardingStackParamList, 'LoadingScreen'>;

const loadingMessages = [
  "Setting up your profile...",
  "Connecting to the community...",
  "Personalizing your experience...",
  "Almost there...",
  "Welcome to Vestige!"
];

export const LoadingScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const [currentMessageIndex, setCurrentMessageIndex] = React.useState(0);
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Start the animation sequence
    animateMessages();

    // Simulate loading time and then navigate to the main app
    const timer = setTimeout(() => {
      // In a real app, this would be where you'd complete any final setup
      // and then navigate to the main app experience
      navigation.reset({
        index: 0,
        routes: [{ name: 'FindFriends' }],
      });
    }, 6000); // Total loading time

    return () => clearTimeout(timer);
  }, []);

  const animateMessages = () => {
    // Fade in the current message
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
      easing: Easing.out(Easing.ease),
    }).start();

    // Schedule the next message change if not at the end
    if (currentMessageIndex < loadingMessages.length - 1) {
      const timer = setTimeout(() => {
        // Fade out
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
          easing: Easing.in(Easing.ease),
        }).start(() => {
          // Change message and restart animation
          setCurrentMessageIndex(prev => prev + 1);
          animateMessages();
        });
      }, 1200); // Show each message for this duration

      return () => clearTimeout(timer);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#000000', '#1A1A1A']}
        style={styles.gradient}
      >
        <View style={styles.content}>
          <View style={styles.logoContainer}>
            {/* Replace with your app's logo or a loading animation */}
            <ActivityIndicator size="large" color="#FF4B81" />
          </View>

          <Animated.Text style={[styles.loadingMessage, { opacity: fadeAnim }]}>
            {loadingMessages[currentMessageIndex]}
          </Animated.Text>

          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <Animated.View 
                style={[
                  styles.progressFill,
                  { 
                    width: `${(currentMessageIndex + 1) * (100 / loadingMessages.length)}%` 
                  }
                ]} 
              />
            </View>
          </View>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  gradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  logoContainer: {
    marginBottom: 40,
  },
  loadingMessage: {
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 40,
    fontFamily: 'Roobert-Regular',
  },
  progressContainer: {
    width: '80%',
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FF4B81',
  },
});

export default LoadingScreen;

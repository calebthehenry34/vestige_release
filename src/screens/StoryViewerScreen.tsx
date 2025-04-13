import React, { useEffect } from 'react';
import { StyleSheet, View, Text, Alert, TouchableOpacity } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../types/navigation';
import { StoryViewer } from '../features/stories/components';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';

type Props = NativeStackScreenProps<MainStackParamList, 'StoryViewer'>;

const StoryViewerScreen: React.FC<Props> = ({ route, navigation }) => {
  // Extract and validate userId with fallback
  const { userId } = route.params;
  
  // Add debugging on mount
  useEffect(() => {
    // Provide haptic feedback when opening story
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    console.log('[StoryViewerScreen] Mounted with params:', {
      userId: userId,
      userIdType: typeof userId,
      routeParams: route.params,
      routeName: route.name
    });
    
    // Validate userId
    if (!userId) {
      console.error('[StoryViewerScreen] Missing userId in route params');
      Alert.alert(
        'Error', 
        'Cannot display story. Missing user information.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    }
  }, [userId, route.params, route.name, navigation]);
  
  // If userId is missing, show error state
  if (!userId) {
    return (
      <View style={[styles.container, styles.errorContainer]}>
        <Text style={styles.errorText}>Error loading story</Text>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <StoryViewer userId={userId} />
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  errorContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Roobert-Medium',
    marginBottom: 20,
  },
  backButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#ae25e3',
    borderRadius: 8,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 14,
  }
});

export default StoryViewerScreen;

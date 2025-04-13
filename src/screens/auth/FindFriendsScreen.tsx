import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  SafeAreaView, 
  Alert,
  ActivityIndicator
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { AuthStackNavigationProp } from '../../types/navigation';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import config from '../../config/config';
// Import the reusable UserSearchScreen
import UserSearchScreen from '../search/UserSearchScreen'; 
import { User } from '../../types/user'; // Import User type

export const FindFriendsScreen = () => {
  const navigation = useNavigation<AuthStackNavigationProp<'FindFriends'>>();
  const { login } = useAuth();
  const [selectedFriends, setSelectedFriends] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);

  // Function to handle user selection from the search component
  const toggleFriendSelection = (user: User) => {
    const id = user.id; // Get user ID
    setSelectedFriends(prevSelection => {
      const newSelection = new Set(prevSelection);
      if (newSelection.has(id)) {
        newSelection.delete(id);
      } else {
        newSelection.add(id);
      }
      return newSelection;
    });
  };

  // Keep the completeOnboarding logic
  const completeOnboarding = async () => {
    try {
      setIsLoading(true);
      
      // Get registration data
      const registrationJson = await AsyncStorage.getItem('registrationData');
      const regData = registrationJson ? JSON.parse(registrationJson) : null;
      
      if (!regData || !regData.validationToken) {
        throw new Error('Missing registration data');
      }
      
      // Complete onboarding without requiring authentication
      await axios.post(`${config.API_URL}/users/onboarding/complete`, {
        email: regData.email,
        validationToken: regData.validationToken,
        selectedFriends: Array.from(selectedFriends)
      });

      console.log('Onboarding complete API call successful.'); // Log success
      
      // Onboarding complete, clear registration data and navigate to Login screen
      await AsyncStorage.removeItem('registrationData'); 
      await AsyncStorage.removeItem('ageData'); // Also clear age data if stored
      await AsyncStorage.removeItem('profilePhotoUri'); // Clear photo URI
      await AsyncStorage.removeItem('profileBio'); // Clear bio

      console.log('Onboarding complete. Navigating to Login screen.');
      
      Alert.alert(
        'Registration Complete!',
        'Your account has been created successfully. Please log in to continue.',
        [{ text: 'OK', onPress: () => navigation.navigate('Login') }] // Navigate on OK press
      );
      
      // Reset navigation stack to prevent going back into onboarding
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }], 
      });
    } catch (error: any) {
      console.error('Error completing onboarding:', error);
      Alert.alert('Error', error.message || 'Failed to complete signup. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = async () => {
    await completeOnboarding();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Keep the header */}
      <View style={styles.header}>
         <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <View>
            <Text style={styles.title}>Let's find your friends!</Text>
            <Text style={styles.subtitle}>
              Connect with friends already on the app
            </Text>
        </View>
        {/* Add a spacer or adjust layout if needed */}
        <View style={{ width: 24 }} /> 
      </View>

      {/* Render the UserSearchScreen component */}
      <View style={styles.searchComponentContainer}>
        <UserSearchScreen 
          navigation={navigation} // Pass navigation
          mode="selection"
          onUserSelect={toggleFriendSelection}
          selectedUsers={selectedFriends}
          hideHeader={true} // Hide the default header of UserSearchScreen
          fetchEndpoint="/users/suggestions" // Use the suggestions endpoint
        />
      </View>

      {/* Keep the Next/Skip button */}
      <View style={styles.footer}>
        <TouchableOpacity
            style={[styles.nextButton, isLoading && styles.nextButtonDisabled]}
            onPress={handleNext}
            disabled={isLoading}
          >
            <LinearGradient
              colors={['#FF4B81', '#FF6B81']}
              style={styles.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.nextButtonText}>
                  {selectedFriends.size > 0 ? `Follow & Continue (${selectedFriends.size})` : 'Skip'}
                </Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  backButton: {
    padding: 16,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.7,
    marginBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 16,
    marginTop: 16,
    opacity: 0.7,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.7,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  suggestionsContainer: {
    flex: 1,
    marginVertical: 24,
  },
  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 16,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  friendInfo: {
    flex: 1,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  friendUsername: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.7,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FF4B81',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: '#FF4B81',
  },
  nextButton: {
    borderRadius: 30,
    overflow: 'hidden',
  },
  nextButtonDisabled: {
    opacity: 0.5,
  },
  gradient: {
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 30,
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Added styles for layout with UserSearchScreen
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between', // Distribute space
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchComponentContainer: {
    flex: 1, // Allow search component to take available space
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 40, // Keep padding for the button
    paddingTop: 16, // Add some space above the button
  },
});

export default FindFriendsScreen;

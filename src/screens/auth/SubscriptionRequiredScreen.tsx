import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Linking
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { RootStackNavProp } from '../../types/navigation';
import { showMessage } from 'react-native-flash-message';
import getEnvironment from '../../config/config';

type NavigationProp = RootStackNavProp<'SubscriptionRequired'>;

export const SubscriptionRequiredScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const [isLoading, setIsLoading] = useState(false);
  const [openingWebsite, setOpeningWebsite] = useState(false);
  const { user, logout } = useAuth();
  
  const websiteUrl = getEnvironment.WEBSITE_URL || 'https://vestige.io';
  const subscriptionUrl = `${websiteUrl}/account/subscription`;
  
  const handleRenewSubscription = async () => {
    setIsLoading(true);
    
    try {
      // Navigate to subscription plans screen in the onboarding navigator
      navigation.navigate('Root', { 
        screen: 'Onboarding',
        params: { screen: 'SubscriptionPlans' }
      });
    } catch (error) {
      console.error('Error navigating to subscription plans:', error);
      Alert.alert(
        'Error',
        'Unable to navigate to subscription plans. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleOpenWebsite = async () => {
    setOpeningWebsite(true);
    
    try {
      // Check if the URL can be opened
      const canOpen = await Linking.canOpenURL(subscriptionUrl);
      
      if (canOpen) {
        await Linking.openURL(subscriptionUrl);
      } else {
        throw new Error('Cannot open URL');
      }
    } catch (error) {
      console.error('Error opening website:', error);
      Alert.alert(
        'Error',
        'Unable to open the website. Please visit ' + websiteUrl + ' in your browser to manage your subscription.',
        [{ text: 'OK' }]
      );
    } finally {
      setOpeningWebsite(false);
    }
  };
  
  const handleLogout = async () => {
    try {
      await logout();
      // Navigation will be handled by the auth context
    } catch (error) {
      console.error('Error logging out:', error);
      Alert.alert(
        'Error',
        'Unable to log out. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };
  
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="alert-circle" size={80} color="#FF4B81" />
        </View>
        
        <Text style={styles.title}>Subscription Required</Text>
        
        <Text style={styles.message}>
          Your subscription has expired or payment is past due. Please renew your subscription to continue using the app.
        </Text>
        
        <Text style={styles.subMessage}>
          You can renew your subscription in the app or visit our website for more options.
        </Text>
        
        <TouchableOpacity
          style={styles.renewButton}
          onPress={handleRenewSubscription}
          disabled={isLoading || openingWebsite}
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
              <Text style={styles.buttonText}>Renew In App</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.websiteButton}
          onPress={handleOpenWebsite}
          disabled={isLoading || openingWebsite}
        >
          <LinearGradient
            colors={['#2196F3', '#4DACF4']}
            style={styles.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            {openingWebsite ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Manage on Website</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          disabled={isLoading || openingWebsite}
        >
          <Text style={styles.logoutText}>Logout</Text>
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
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 40,
  },
  iconContainer: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 16,
    fontFamily: 'Roobert-Regular',
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.8,
    marginBottom: 16,
    fontFamily: 'Roobert-Regular',
    textAlign: 'center',
    lineHeight: 24,
  },
  subMessage: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.7,
    marginBottom: 32,
    fontFamily: 'Roobert-Regular',
    textAlign: 'center',
    lineHeight: 20,
  },
  renewButton: {
    width: '100%',
    borderRadius: 30,
    overflow: 'hidden',
    marginBottom: 16,
  },
  websiteButton: {
    width: '100%',
    borderRadius: 30,
    overflow: 'hidden',
    marginBottom: 16,
  },
  gradient: {
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 30,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Roobert-Regular',
  },
  logoutButton: {
    paddingVertical: 16,
    width: '100%',
    alignItems: 'center',
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 16,
    opacity: 0.7,
    fontFamily: 'Roobert-Regular',
  },
});

export default SubscriptionRequiredScreen;

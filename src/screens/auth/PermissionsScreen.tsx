import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  SafeAreaView, 
  ScrollView,
  Switch,
  Alert
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { OnboardingStackParamList } from '../../types/navigation';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

type NavigationProp = StackNavigationProp<OnboardingStackParamList, 'Permissions'>;

interface PermissionState {
  id: string;
  name: string;
  description: string;
  icon: string;
  granted: boolean;
}

export const PermissionsScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const [permissions, setPermissions] = useState<PermissionState[]>([
    {
      id: '1',
      name: 'Camera',
      description: 'Allow Vestige to take photos and record videos',
      icon: 'camera',
      granted: false
    },
    {
      id: '2',
      name: 'Photos',
      description: 'Access your photo library to upload images',
      icon: 'images',
      granted: false
    },
    {
      id: '3',
      name: 'Notifications',
      description: 'Receive updates about activity on your account',
      icon: 'notifications',
      granted: false
    },
    {
      id: '4',
      name: 'Location',
      description: 'Tag your posts with your current location',
      icon: 'location',
      granted: false
    }
  ]);

  const handleTogglePermission = (id: string) => {
    setPermissions(prev => 
      prev.map(permission => 
        permission.id === id 
          ? { ...permission, granted: !permission.granted } 
          : permission
      )
    );
  };

  const handleNext = () => {
    const allGranted = permissions.every(p => p.granted);
    
    if (allGranted) {
      navigation.navigate('SubscriptionPlans');
    } else {
      Alert.alert(
        'Permissions Required',
        'All permissions are required to use Vestige. Please enable all permissions to continue.',
        [{ text: 'OK' }]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Ionicons name="arrow-back" size={24} color="white" />
      </TouchableOpacity>

      <View style={styles.content}>
        <View>
          <Text style={styles.title}>App Permissions</Text>
          <Text style={styles.subtitle}>
            Vestige needs the following permissions to provide you with the best experience
          </Text>
        </View>

        <ScrollView style={styles.permissionsContainer}>
          {permissions.map((permission) => (
            <TouchableOpacity 
              key={permission.id}
              style={styles.permissionItem}
              onPress={() => handleTogglePermission(permission.id)}
            >
              <View style={styles.permissionInfo}>
                <View style={styles.iconContainer}>
                  <Ionicons name={permission.icon as any} size={24} color="#FF4B81" />
                </View>
                <View style={styles.textContainer}>
                  <Text style={styles.permissionName}>{permission.name}</Text>
                  <Text style={styles.permissionDescription}>{permission.description}</Text>
                </View>
              </View>
              <Switch
                trackColor={{ false: "#767577", true: "#FF4B81" }}
                thumbColor={permission.granted ? "#FFFFFF" : "#f4f3f4"}
                ios_backgroundColor="#3e3e3e"
                onValueChange={() => handleTogglePermission(permission.id)}
                value={permission.granted}
              />
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity
          style={[styles.nextButton, !permissions.every(p => p.granted) && styles.nextButtonDisabled]}
          onPress={handleNext}
        >
          <LinearGradient
            colors={['#FF4B81', '#FF6B81']}
            style={styles.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.nextButtonText}>Next</Text>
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
    fontFamily: 'Roobert-Regular',
  },
  subtitle: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.7,
    marginBottom: 24,
    fontFamily: 'Roobert-Regular',
  },
  permissionsContainer: {
    flex: 1,
    marginBottom: 24,
  },
  permissionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  permissionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 75, 129, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  permissionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
    fontFamily: 'Roobert-Regular',
  },
  permissionDescription: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.7,
    fontFamily: 'Roobert-Regular',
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
    fontFamily: 'Roobert-Regular',
  },
});

export default PermissionsScreen;

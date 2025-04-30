import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Platform,
  ScrollView,
  Dimensions,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { API_URL } from '../../config';
import ProfileImageEditor from './ProfileImageEditor';
import { RootStackParamList } from '../../types/navigation';
import { AuthState } from '../../types/auth';
import { router } from 'expo-router';

const { width } = Dimensions.get('window');

const StepIndicator = ({ label }: { label: string }) => (
  <Text style={styles.stepIndicator}>{label}</Text>
);

interface FormData {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  city: string;
  state: string;
  profilePicture: string | null;
  username: string;
  bio: string;
  acceptedGuidelines: boolean;
}

const OnboardingFlow = () => {
  const { user, setState } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const slideAnim = useState(new Animated.Value(0))[0];

  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    city: '',
    state: '',
    profilePicture: null,
    username: user?.username || '',
    bio: '',
    acceptedGuidelines: false,
  });

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showImageEditor, setShowImageEditor] = useState(false);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError('');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const handleImageSave = async ({
    croppedImage,
  }: {
    croppedImage: string;
  }) => {
    try {
      setFormData((prev) => ({ ...prev, profilePicture: croppedImage }));
      setPreviewUrl(croppedImage);
      setShowImageEditor(false);
    } catch (error) {
      console.error('Error saving cropped image:', error);
      setError('Failed to process image');
    }
  };

  const handleNext = async () => {
    if (step === 1) {
      if (
        !formData.firstName ||
        !formData.lastName ||
        !formData.dateOfBirth ||
        !formData.city ||
        !formData.state
      ) {
        setError('All fields are required');
        return;
      }
    }

    if (step === 2) {
      if (!formData.profilePicture || !formData.bio) {
        setError('Profile picture and bio are required');
        return;
      }
    }

    setError('');
    if (step < 5) {
      Animated.timing(slideAnim, {
        toValue: -width,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        setStep(step + 1);
        slideAnim.setValue(0);
      });
    }
  };

  const handleBack = () => {
    if (step > 1) {
      Animated.timing(slideAnim, {
        toValue: width,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        setStep(step - 1);
        slideAnim.setValue(0);
      });
    }
  };

  const handleComplete = async () => {
    try {
      setLoading(true);
      setError('');

      if (!formData.profilePicture || !formData.bio) {
        throw new Error('Missing required profile information');
      }

      const formDataToSend = new FormData();
      formDataToSend.append('firstName', formData.firstName);
      formDataToSend.append('lastName', formData.lastName);
      formDataToSend.append('dateOfBirth', formData.dateOfBirth);
      formDataToSend.append('city', formData.city);
      formDataToSend.append('state', formData.state);
      formDataToSend.append('bio', formData.bio);
      formDataToSend.append('onboardingComplete', 'true');

      // Handle profile picture upload
      if (formData.profilePicture) {
        const filename =
          formData.profilePicture.split('/').pop() || 'profile.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';

        formDataToSend.append('profilePicture', {
          uri: formData.profilePicture,
          name: filename,
          type,
        } as any);
      }

      const token = await AsyncStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      // API_URL includes /api, backend route is /users/onboarding/complete
      const response = await fetch(`${API_URL}/users/onboarding/complete`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        body: formDataToSend,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to complete onboarding');
      }

      const data = await response.json();

      setState((prev: AuthState) => ({
        ...prev,
        user: {
          ...prev.user!,
          firstName: formData.firstName,
          lastName: formData.lastName,
          dateOfBirth: formData.dateOfBirth,
          city: formData.city,
          state: formData.state,
          bio: formData.bio,
          profilePicture: data.user.profilePicture,
          onboardingComplete: true,
        },
      }));

      router.push('/(app)/(stacks)/(tabs)');
      // navigation.navigate('DrawerNavigator');
    } catch (error: any) {
      console.error('Onboarding error:', error);
      setError(error?.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const getStepLabel = () => {
    switch (step) {
      case 1:
        return 'Basic Info';
      case 2:
        return 'Setup Profile';
      case 3:
        return 'Guidelines';
      case 4:
        return 'Choose Plan';
      case 5:
        return 'Complete Setup';
      default:
        return '';
    }
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <Image source={require('../../../assets/logo.png')} style={styles.logo} />
      <StepIndicator label={getStepLabel()} />
      <TouchableOpacity
        style={[styles.nextButton, loading && styles.disabledButton]}
        onPress={step < 5 ? handleNext : handleComplete}
        disabled={loading || (step === 3 && !formData.acceptedGuidelines)}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Ionicons name="arrow-forward" size={24} color="#fff" />
        )}
      </TouchableOpacity>
    </View>
  );

  const renderStepOne = () => (
    <ScrollView style={styles.stepContainer}>
      <View style={styles.inputGroup}>
        <View style={styles.row}>
          <View style={styles.halfInput}>
            <Text style={styles.label}>First Name</Text>
            <TextInput
              style={styles.input}
              value={formData.firstName}
              onChangeText={(text) =>
                setFormData((prev) => ({ ...prev, firstName: text }))
              }
              placeholder="Enter first name"
              placeholderTextColor="#666"
            />
          </View>
          <View style={styles.halfInput}>
            <Text style={styles.label}>Last Name</Text>
            <TextInput
              style={styles.input}
              value={formData.lastName}
              onChangeText={(text) =>
                setFormData((prev) => ({ ...prev, lastName: text }))
              }
              placeholder="Enter last name"
              placeholderTextColor="#666"
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.dateInput}
          onPress={() => setShowDatePicker(true)}
        >
          <Text style={styles.label}>Date of Birth</Text>
          <Text style={styles.dateText}>
            {formData.dateOfBirth || 'Select date'}
          </Text>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={
              formData.dateOfBirth ? new Date(formData.dateOfBirth) : new Date()
            }
            mode="date"
            display="default"
            onChange={(event: DateTimePickerEvent, selectedDate?: Date) => {
              setShowDatePicker(false);
              if (selectedDate) {
                setFormData((prev) => ({
                  ...prev,
                  dateOfBirth: selectedDate.toISOString().split('T')[0],
                }));
              }
            }}
          />
        )}

        <View style={styles.row}>
          <View style={styles.halfInput}>
            <Text style={styles.label}>City</Text>
            <TextInput
              style={styles.input}
              value={formData.city}
              onChangeText={(text) =>
                setFormData((prev) => ({ ...prev, city: text }))
              }
              placeholder="Enter city"
              placeholderTextColor="#666"
            />
          </View>
          <View style={styles.halfInput}>
            <Text style={styles.label}>State</Text>
            <TextInput
              style={styles.input}
              value={formData.state}
              onChangeText={(text) =>
                setFormData((prev) => ({ ...prev, state: text }))
              }
              placeholder="Enter state"
              placeholderTextColor="#666"
            />
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderStepTwo = () => (
    <View style={styles.stepContainer}>
      {showImageEditor && previewUrl ? (
        <ProfileImageEditor
          image={previewUrl}
          onSave={handleImageSave}
          onBack={() => setShowImageEditor(false)}
        />
      ) : (
        <View style={styles.profileSetup}>
          <TouchableOpacity
            style={styles.imageUpload}
            onPress={() => {
              ImagePicker.launchImageLibraryAsync({
                mediaTypes: 'images',
                allowsEditing: false,
                quality: 1,
              }).then((result) => {
                if (!result.canceled && result.assets[0].uri) {
                  setPreviewUrl(result.assets[0].uri);
                  setShowImageEditor(true);
                }
              });
            }}
          >
            {previewUrl ? (
              <Image source={{ uri: previewUrl }} style={styles.previewImage} />
            ) : (
              <View style={styles.placeholderImage}>
                <Ionicons name="person" size={40} color="#A8A8A8" />
              </View>
            )}
            <View style={styles.uploadButton}>
              <Ionicons
                name={previewUrl ? 'refresh' : 'add'}
                size={24}
                color="#fff"
              />
            </View>
          </TouchableOpacity>

          <TextInput
            style={styles.bioInput}
            value={formData.bio}
            onChangeText={(text) =>
              setFormData((prev) => ({ ...prev, bio: text }))
            }
            placeholder="Write a short bio..."
            placeholderTextColor="#666"
            multiline
            numberOfLines={2}
          />
        </View>
      )}
    </View>
  );

  const renderStepThree = () => (
    <ScrollView style={styles.stepContainer}>
      <View style={styles.guidelinesContainer}>
        <Text style={styles.guidelinesTitle}>Our Community Standards</Text>
        <View style={styles.guidelinesList}>
          <Text style={styles.guidelineItem}>
            • Be respectful and kind to others
          </Text>
          <Text style={styles.guidelineItem}>• No hate speech or bullying</Text>
          <Text style={styles.guidelineItem}>
            • Protect your privacy and others'
          </Text>
          <Text style={styles.guidelineItem}>
            • Share appropriate content only
          </Text>
        </View>
        <TouchableOpacity
          style={styles.checkbox}
          onPress={() =>
            setFormData((prev) => ({
              ...prev,
              acceptedGuidelines: !prev.acceptedGuidelines,
            }))
          }
        >
          <View
            style={[
              styles.checkboxBox,
              formData.acceptedGuidelines && styles.checkboxChecked,
            ]}
          >
            {formData.acceptedGuidelines && (
              <Ionicons name="checkmark" size={16} color="#fff" />
            )}
          </View>
          <Text style={styles.checkboxLabel}>
            I agree to follow the community guidelines
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderStepFour = () => (
    <ScrollView style={styles.stepContainer}>
      <View style={styles.planContainer}>
        <View style={styles.planCard}>
          <View style={styles.planHeader}>
            <View>
              <Text style={styles.planTitle}>Beta Access</Text>
              <Text style={styles.planSubtitle}>Welcome to the beta!</Text>
            </View>
            <View>
              <Text style={styles.planPrice}>Free</Text>
              <Text style={styles.planPeriod}>Beta period</Text>
            </View>
          </View>
          <Text style={styles.planDescription}>
            You now have full access to all features during our beta period.
            Enjoy!
          </Text>
        </View>
      </View>
    </ScrollView>
  );

  const renderStepFive = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.completeText}>Ready to start!</Text>
    </View>
  );

  const renderCurrentStep = () => {
    switch (step) {
      case 1:
        return renderStepOne();
      case 2:
        return renderStepTwo();
      case 3:
        return renderStepThree();
      case 4:
        return renderStepFour();
      case 5:
        return renderStepFive();
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {renderHeader()}
      <Animated.View
        style={[
          styles.content,
          {
            transform: [
              {
                translateX: slideAnim,
              },
            ],
          },
        ]}
      >
        {renderCurrentStep()}
      </Animated.View>

      {error ? (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={20} color="#fff" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {step > 1 && (
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  stepContainer: {
    flex: 1,
    padding: 16,
    backgroundColor: '#1a1a1a',
  },
  inputGroup: {
    gap: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 16,
  },
  halfInput: {
    flex: 1,
  },
  label: {
    color: '#fff',
    marginBottom: 8,
    fontSize: 14,
  },
  input: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: 8,
    padding: 12,
    color: '#fff',
    fontSize: 16,
  },
  dateInput: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: 8,
    padding: 12,
  },
  dateText: {
    color: '#fff',
    fontSize: 16,
  },
  profileSetup: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageUpload: {
    width: 200,
    height: 200,
    borderRadius: 100,
    overflow: 'hidden',
    backgroundColor: '#525252',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadButton: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bioInput: {
    width: '100%',
    marginTop: 24,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.3)',
    padding: 8,
    color: '#fff',
    fontSize: 16,
  },
  guidelinesContainer: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 16,
    padding: 24,
  },
  guidelinesTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  guidelinesList: {
    gap: 12,
  },
  guidelineItem: {
    color: '#ccc',
    fontSize: 16,
  },
  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    gap: 12,
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#404040',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#ae52e3',
    borderColor: '#ae52e3',
  },
  checkboxLabel: {
    color: '#fff',
    fontSize: 14,
  },
  planContainer: {
    gap: 16,
  },
  planCard: {
    backgroundColor: 'rgba(174, 82, 227, 0.1)',
    borderRadius: 16,
    padding: 24,
    borderWidth: 2,
    borderColor: '#ae52e3',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  planTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
  },
  planSubtitle: {
    color: '#999',
    fontSize: 14,
  },
  planPrice: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
  },
  planPeriod: {
    color: '#999',
    fontSize: 14,
    textAlign: 'right',
  },
  planDescription: {
    color: '#999',
    fontSize: 16,
  },
  completeText: {
    color: '#fff',
    fontSize: 24,
    textAlign: 'center',
    marginTop: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#262626',
    borderBottomWidth: 1,
    borderBottomColor: '#404040',
  },
  logo: {
    height: 32,
    width: 32,
    resizeMode: 'contain',
  },
  stepIndicator: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  nextButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#404040',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.5,
  },
  content: {
    flex: 1,
  },
  errorContainer: {
    position: 'absolute',
    bottom: 16,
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
  backButton: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  backButtonText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
  },
});

export default OnboardingFlow;

import React, { useState, useEffect } from 'react';
    import AsyncStorage from '@react-native-async-storage/async-storage';
    import * as SecureStore from 'expo-secure-store';
    import { useAuth } from '../../context/AuthContext';
    // Removed authService import as signup is handled by context
    import { User } from '../../types/user';
    import config from '../../config/config';
    import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView, Alert, ActivityIndicator, Platform } from 'react-native';
    import { useNavigation } from '@react-navigation/native';
    import { OnboardingScreenNavigationProp } from '../../types/navigation';
    import { LinearGradient } from 'expo-linear-gradient';
    import { Ionicons } from '@expo/vector-icons';
    import DateTimePicker from '@react-native-community/datetimepicker';
    import { Picker } from '@react-native-picker/picker';
    import validationService, { Country } from '../../services/validationService';
    import RestrictedAccessModal from '../../components/RestrictedAccessModal';
    import { supabase } from '../../services/supabaseClient'; // Import supabase for potential profile update

    export const AgeScreen = () => {
      const navigation = useNavigation<any>();
      const { user } = useAuth(); // Get user from context if needed for updates
      const [birthday, setBirthday] = useState(new Date(2000, 0, 1));
      const [showDatePicker, setShowDatePicker] = useState(false);
      const [country, setCountry] = useState('');
      const [restrictionMessage, setRestrictionMessage] = useState('');
      const [showRestrictionModal, setShowRestrictionModal] = useState(false);
      const [isLoading, setIsLoading] = useState(false); // Keep loading state

      const countries: Country[] = validationService.getCountries();

      // --- Date Picker Handlers ---
      const handleDateChange = (event: any, selectedDate?: Date) => {
        setShowDatePicker(Platform.OS === 'ios'); // Keep open on iOS until confirm/cancel
        if (selectedDate) {
          setBirthday(selectedDate);
        }
      };
      const handleIOSConfirm = () => setShowDatePicker(false);
      const handleIOSCancel = () => setShowDatePicker(false);
      const formatDate = (date: Date) => date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      // --- End Date Picker Handlers ---

      // Removed useEffect for loading registrationData as signup happens earlier

      const handleNext = async () => {
        setIsLoading(true); // Start loading

        // Validate Age
        const ageValidation = validationService.validateAge(birthday);
        if (!ageValidation.isValid) {
          setRestrictionMessage(ageValidation.message || '');
          setShowRestrictionModal(true);
          setIsLoading(false); // Stop loading
          return;
        }

        // Validate Country
        const countryValidation = validationService.validateCountry(country);
        if (!countryValidation.isValid) {
          // Show alert instead of modal for country, as it's less critical than age
          Alert.alert('Location Required', 'Please select your country.');
          setIsLoading(false); // Stop loading
          return;
        }

        // --- Optional: Update User Profile/Metadata ---
        // If you want to save age/country immediately:
        try {
          if (user) { // Check if user exists in context
             console.log(`Updating Supabase user metadata for ${user.id} with age/country`);
             const { error: updateError } = await supabase.auth.updateUser({
                data: {
                   // Ensure these keys match your Supabase metadata structure
                   birthday: birthday.toISOString().split('T')[0], // Format as YYYY-MM-DD
                   country: country
                }
             });
             if (updateError) {
                console.error("Error updating user metadata:", updateError);
                // Decide if this should block navigation or just warn
                // Alert.alert("Error", "Could not save age/location data.");
             } else {
                console.log("User metadata updated successfully.");
                // Optionally update local AuthContext state if needed immediately
                // const updatedUser = mapSupabaseUserToAppUser(updateData.user);
                // setState(prev => ({ ...prev, user: updatedUser }));
             }
          } else {
             console.warn("No user found in context to update age/country for.");
          }
        } catch (error) {
           console.error("Exception during metadata update:", error);
           // Handle error appropriately, maybe allow navigation anyway
        }
        // --- End Optional Update ---


        // Navigate to the next screen regardless of metadata update success for now
        navigation.navigate('ProfilePhoto');

        setIsLoading(false); // Stop loading
      };

      const isValid = birthday && country; // Form is valid if date and country are selected

      return (
        <SafeAreaView style={styles.container}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()} // Allow going back if needed
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>

          <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
            <View>
              <Text style={styles.title}>When's your birthday?</Text>
              <Text style={styles.subtitle}>
                You must be at least 18 years old to use this app.
              </Text>

              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={styles.dateText}>{formatDate(birthday)}</Text>
              </TouchableOpacity>

              {Platform.OS === 'ios' && showDatePicker && (
                <View style={styles.iosPickerContainer}>
                  <View style={styles.iosPickerHeader}>
                    <TouchableOpacity onPress={handleIOSCancel}>
                      <Text style={styles.iosPickerButton}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleIOSConfirm}>
                      <Text style={styles.iosPickerButton}>Confirm</Text>
                    </TouchableOpacity>
                  </View>
                  <DateTimePicker
                    value={birthday}
                    mode="date"
                    display="spinner"
                    onChange={handleDateChange}
                    maximumDate={new Date()}
                    minimumDate={new Date(1900, 0, 1)}
                    themeVariant="dark"
                    style={styles.iosPicker}
                  />
                </View>
              )}

              {Platform.OS === 'android' && showDatePicker && (
                <DateTimePicker
                  value={birthday}
                  mode="date"
                  display="default"
                  onChange={handleDateChange}
                  maximumDate={new Date()}
                  minimumDate={new Date(1900, 0, 1)}
                />
              )}

              <View style={styles.countrySection}>
                <Text style={styles.countryLabel}>Where are you located?</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={country}
                    onValueChange={(value) => setCountry(value)}
                    style={styles.picker}
                    itemStyle={styles.pickerItem}
                  >
                    <Picker.Item label="Select your country" value="" />
                    {countries.map((c) => (
                      <Picker.Item key={c.code} label={c.name} value={c.code} />
                    ))}
                  </Picker>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.nextButton, (!isValid || isLoading) && styles.nextButtonDisabled]}
              onPress={handleNext}
              disabled={!isValid || isLoading}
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
                  <Text style={styles.nextButtonText}>Next</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </ScrollView>

          <RestrictedAccessModal
            visible={showRestrictionModal}
            message={restrictionMessage}
          />
        </SafeAreaView>
      );
    };

    const styles = StyleSheet.create({
      iosPickerContainer: {
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        marginBottom: 32,
        overflow: 'hidden',
      },
      iosPickerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#333333',
      },
      iosPickerButton: {
        color: '#FF4B81',
        fontSize: 16,
        fontWeight: '600',
      },
      iosPicker: {
        height: 200,
        backgroundColor: '#1A1A1A',
      },
      container: {
        flex: 1,
        backgroundColor: '#000000',
      },
      backButton: {
        padding: 16,
      },
      content: {
        flex: 1,
      },
      contentContainer: {
        padding: 24,
        justifyContent: 'space-between',
        minHeight: '100%',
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
      dateButton: {
        backgroundColor: '#1A1A1A',
        padding: 16,
        borderRadius: 12,
        marginBottom: 32,
      },
      dateText: {
        color: '#FFFFFF',
        fontSize: 18,
        textAlign: 'center',
      },
      countrySection: {
        marginBottom: 32,
      },
      countryLabel: {
        fontSize: 16,
        color: '#FFFFFF',
        marginBottom: 8,
      },
      pickerContainer: {
        backgroundColor: '#1A1A1A',
        borderRadius: 12,
        overflow: 'hidden',
      },
      picker: {
        color: '#FFFFFF',
        backgroundColor: '#1A1A1A', // Ensure background color for Android consistency
      },
      pickerItem: {
        color: '#FFFFFF', // Ensure item text color for iOS consistency
        // backgroundColor: '#1A1A1A', // Item background might not be stylable on all platforms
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
    });

    export default AgeScreen;

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  ActivityIndicator,
  Dimensions,
  Animated,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Icon } from '@rneui/themed';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useProtectedFetch } from '../../utils/protectedFetch';
import config from '../../config/config';
import userService from '../../services/userService';
import { adminReviewService } from '../../services/adminReviewService';
import ProfileImageEditor from './components/ProfileImageEditor';
import StepIndicator from '../../components/StepIndicator';
import { RootStackParamList, TabParamList } from '../../types/navigation';
import { NavigatorScreenParams } from '@react-navigation/native';

const { width: screenWidth } = Dimensions.get('window');

interface UserFormData {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  city: string;
  state: string;
  zipCode: string;
  profilePicture: string | null;
  username: string;
  bio: string;
  acceptedGuidelines: boolean;
  email: string;
}

const debounce = (func: Function, wait: number) => {
  let timeout: NodeJS.Timeout;
  return (...args: any[]) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

const OnboardingScreen: React.FC = () => {
  // ... Previous component code remains the same ...

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#121212' : '#FFFFFF' }]}>
      <View style={[styles.header, { borderBottomColor: isDark ? '#333333' : '#E5E5E5' }]}>
        <View style={styles.headerLeft}>
          {currentStep > 0 && (
            <TouchableOpacity onPress={handleBack} style={styles.navButton}>
              <Icon name="arrow-back" type="ionicon" color="#FFFFFF" />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={logout} style={styles.navButton}>
            <Icon name="log-out" type="ionicon" color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#000000' }]}>
          Complete Your Profile
        </Text>
        <TouchableOpacity
          onPress={handleNext}
          disabled={loading}
          style={[
            styles.navButton,
            { 
              opacity: loading ? 0.5 : 1,
              display: 'flex'
            }
          ]}
        >
          {buttonLoading ? (
            <ActivityIndicator size="small" color="#666666" />
          ) : buttonSuccess ? (
            <Animated.View style={{ opacity: successOpacity }}>
              <Icon name="checkmark" type="ionicon" color="#4CAF50" size={28} />
            </Animated.View>
          ) : (
            <Icon name="checkmark" type="ionicon" color="#FFFFFF" size={24} />
          )}
        </TouchableOpacity>
      </View>

      <StepIndicator
        currentStep={currentStep + 1}
        totalSteps={3}
      />

      {renderStep()}

      {error && (
        <View style={styles.errorContainer}>
          <Icon name="alert-circle" type="ionicon" color="#FFFFFF" size={24} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <Modal
        visible={showInfoModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowInfoModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, styles.infoModal]}>
            <View style={styles.infoModalHeader}>
              <Text style={styles.modalTitle}>Profile Review Process</Text>
              <TouchableOpacity onPress={() => setShowInfoModal(false)}>
                <Icon name="close" type="ionicon" color="#FFFFFF" size={24} />
              </TouchableOpacity>
            </View>
            <Text style={styles.infoModalText}>
              Your profile will be reviewed by our team to ensure it meets our community guidelines.
              This typically takes 1-2 business days. You'll be notified once your profile is approved.
            </Text>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showAgeModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAgeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, styles.ageModal]}>
            <View style={styles.ageModalContent}>
              <Icon name="alert-circle" type="ionicon" size={48} color="#FF0000" />
              <Text style={styles.ageModalTitle}>Age Restriction</Text>
              <Text style={styles.ageModalText}>
                This platform is only available to users who are 18 years or older. If you believe there's an error with your date of birth, you can request a manual review of your account.
              </Text>
              <TouchableOpacity
                style={styles.reviewButton}
                onPress={handleAgeReview}
                disabled={loading}
              >
                <Text style={styles.reviewButtonText}>Please Review My Account</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {loading && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }]}>
          <ActivityIndicator size="large" color="#0F62FE" />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    marginTop: 40,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    flex: 1,
    padding: 16,
  },
  formContainer: {
    gap: 16,
  },
  inputRow: {
    marginBottom: 16,
  },
  inputHalf: {
    flex: 1,
  },
  inputFull: {
    width: '100%',
    marginBottom: 16,
  },
  label: {
    marginBottom: 8,
    fontSize: 16,
  },
  input: {
    height: 48,
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#FFFFFF',
  },
  profileContainer: {
    flex: 1,
  },
  guidelinesContainer: {
    padding: 16,
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
  },
  guidelinesTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
  },
  guidelinesList: {
    gap: 12,
  },
  guidelineItem: {
    fontSize: 16,
  },
  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    gap: 8,
  },
  checkboxLabel: {
    fontSize: 16,
    flex: 1,
  },
  errorContainer: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    backgroundColor: '#DC2626',
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 14,
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modal: {
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
  },
  infoModal: {
    padding: 24,
  },
  infoModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  infoModalText: {
    fontSize: 16,
    color: '#FFFFFF',
    lineHeight: 24,
  },
  ageModal: {
    padding: 24,
  },
  ageModalContent: {
    alignItems: 'center',
    gap: 16,
  },
  ageModalTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  ageModalText: {
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 24,
  },
  reviewButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginTop: 8,
  },
  reviewButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default OnboardingScreen;

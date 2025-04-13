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

type NavigationProp = StackNavigationProp<OnboardingStackParamList, 'TermsAndConditions'>;

export const TermsAndConditionsScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const [agreed, setAgreed] = useState(false);

  const handleNext = () => {
    if (agreed) {
      navigation.navigate('Permissions');
    } else {
      Alert.alert(
        "Terms Required", 
        "You must agree to the Terms and Conditions to continue.",
        [{ text: "OK" }]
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
          <Text style={styles.title}>Terms and Conditions</Text>
          <Text style={styles.subtitle}>
            Please read and agree to our terms to continue
          </Text>
        </View>

        <ScrollView style={styles.termsContainer}>
          <Text style={styles.termsText}>
            <Text style={styles.termsHeader}>1. Acceptance of Terms{'\n'}</Text>
            By accessing or using the Vestige app, you agree to be bound by these Terms and Conditions.
            {'\n\n'}
            <Text style={styles.termsHeader}>2. User Accounts{'\n'}</Text>
            You are responsible for maintaining the confidentiality of your account information and for all activities that occur under your account.
            {'\n\n'}
            <Text style={styles.termsHeader}>3. User Content{'\n'}</Text>
            You retain ownership of content you post, but grant Vestige a worldwide, non-exclusive license to use, reproduce, and distribute your content.
            {'\n\n'}
            <Text style={styles.termsHeader}>4. Prohibited Conduct{'\n'}</Text>
            You agree not to engage in any conduct that violates these terms, including posting illegal content, harassing others, or impersonating others.
            {'\n\n'}
            <Text style={styles.termsHeader}>5. Privacy{'\n'}</Text>
            Your use of Vestige is also governed by our Privacy Policy, which outlines how we collect, use, and protect your personal information.
            {'\n\n'}
            <Text style={styles.termsHeader}>6. Termination{'\n'}</Text>
            Vestige reserves the right to terminate or suspend your account at any time for violations of these terms.
            {'\n\n'}
            <Text style={styles.termsHeader}>7. Changes to Terms{'\n'}</Text>
            Vestige may modify these terms at any time. Continued use of the app after changes constitutes acceptance of the modified terms.
            {'\n\n'}
            <Text style={styles.termsHeader}>8. Limitation of Liability{'\n'}</Text>
            Vestige is not liable for any indirect, incidental, or consequential damages arising from your use of the app.
            {'\n\n'}
            <Text style={styles.termsHeader}>9. Governing Law{'\n'}</Text>
            These terms are governed by the laws of the jurisdiction in which Vestige operates.
          </Text>
        </ScrollView>

        <View style={styles.agreementContainer}>
          <Switch
            trackColor={{ false: "#767577", true: "#FF4B81" }}
            thumbColor={agreed ? "#FFFFFF" : "#f4f3f4"}
            ios_backgroundColor="#3e3e3e"
            onValueChange={setAgreed}
            value={agreed}
          />
          <Text style={styles.agreementText}>
            I agree to the Terms and Conditions
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.nextButton, !agreed && styles.nextButtonDisabled]}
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
  termsContainer: {
    flex: 1,
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  termsText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'Roobert-Regular',
  },
  termsHeader: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#FFFFFF',
    fontFamily: 'Roobert-Regular',
  },
  agreementContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  agreementText: {
    color: '#FFFFFF',
    fontSize: 16,
    marginLeft: 12,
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

export default TermsAndConditionsScreen;

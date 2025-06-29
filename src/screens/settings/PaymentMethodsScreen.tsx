import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  SafeAreaView,
  RefreshControl,
  Platform,
  Text,
} from "react-native";
import {  Icon } from '@rneui/themed';
import { useTheme } from '../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import {
  StripeProvider,
  CardField,
  useStripe,
  CardFieldInput,
} from '@stripe/stripe-react-native';
import subscriptionService, {
  PaymentMethod,
} from '../../services/subscriptionService';
import { SettingsStackNavigationProp } from '../../types/navigation';
import { showMessage } from 'react-native-flash-message';

import getEnvironment from '../../config/config';
import * as Haptics from 'expo-haptics';
import LoadingSpinner from '@/src/components/Common/LoadingSpinner.native';

// Constants
const STRIPE_PUBLISHABLE_KEY = getEnvironment.STRIPE_PUBLISHABLE_KEY;

const PaymentMethodsScreen = () => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const navigation =
    useNavigation<SettingsStackNavigationProp<'PaymentMethods'>>();
  const { createPaymentMethod } = useStripe();

  // State management
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);

  // UI state
  const [addingPaymentMethod, setAddingPaymentMethod] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [cardComplete, setCardComplete] = useState(false);
  const [cardDetails, setCardDetails] = useState<CardFieldInput.Details | null>(
    null
  );

  // Load payment methods on component mount
  useEffect(() => {
    loadPaymentMethods();
  }, []);

  /**
   * Load payment methods
   */
  const loadPaymentMethods = async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }

      // Load payment methods
      const methods = await subscriptionService.getPaymentMethods();
      setPaymentMethods(methods);
    } catch (error) {
      if (!silent) {
        showMessage({
          message: 'Error loading payment methods',
          description:
            error instanceof Error ? error.message : 'Please try again later',
          type: 'danger',
          duration: 4000,
        });
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
      setRefreshing(false);
    }
  };

  /**
   * Manual refresh handler for pull-to-refresh
   */
  const handleManualRefresh = () => {
    setRefreshing(true);
    loadPaymentMethods(false);

    // Trigger haptic feedback on refresh
    if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  /**
   * Add a new payment method
   */
  const handleAddPaymentMethod = async () => {
    try {
      if (!cardDetails?.complete) {
        showMessage({
          message: 'Please complete card information',
          type: 'warning',
        });
        return;
      }

      setProcessingPayment(true);

      // Create a payment method with Stripe
      const { paymentMethod, error } = await createPaymentMethod({
        paymentMethodType: 'Card',
      });

      if (error) {
        throw new Error(error.message);
      }

      if (!paymentMethod) {
        throw new Error('Failed to create payment method');
      }

      // Add the payment method to the user's account
      await subscriptionService.addPaymentMethod(paymentMethod.id);

      // Reload payment methods
      const methods = await subscriptionService.getPaymentMethods();
      setPaymentMethods(methods);

      setAddingPaymentMethod(false);

      // Success feedback
      showMessage({
        message: 'Payment method added successfully',
        type: 'success',
      });

      // Haptic feedback
      if (Platform.OS === 'ios') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      console.error('Error adding payment method:', error);
      showMessage({
        message:
          error instanceof Error
            ? error.message
            : 'Failed to add payment method',
        description: 'Please check your card details and try again',
        type: 'danger',
        duration: 4000,
      });

      // Error feedback
      if (Platform.OS === 'ios') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } finally {
      setProcessingPayment(false);
    }
  };

  /**
   * Set a payment method as default
   */
  const handleSetDefaultPaymentMethod = async (paymentMethodId: string) => {
    try {
      setLoading(true);

      await subscriptionService.setDefaultPaymentMethod(paymentMethodId);

      // Reload payment methods
      const methods = await subscriptionService.getPaymentMethods();
      setPaymentMethods(methods);

      showMessage({
        message: 'Default payment method updated',
        type: 'success',
      });

      // Haptic feedback
      if (Platform.OS === 'ios') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      console.error('Error setting default payment method:', error);
      showMessage({
        message: 'Failed to update default payment method',
        description:
          error instanceof Error ? error.message : 'Please try again later',
        type: 'danger',
        duration: 4000,
      });

      // Error feedback
      if (Platform.OS === 'ios') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } finally {
      setLoading(false);
    }
  };

  /**
   * Remove a payment method with confirmation
   */
  const handleRemovePaymentMethod = async (paymentMethodId: string) => {
    // Show confirmation alert
    Alert.alert(
      'Remove Payment Method',
      'Are you sure you want to remove this payment method?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);

              await subscriptionService.removePaymentMethod(paymentMethodId);

              // Reload payment methods
              const methods = await subscriptionService.getPaymentMethods();
              setPaymentMethods(methods);

              showMessage({
                message: 'Payment method removed',
                type: 'success',
              });

              // Haptic feedback
              if (Platform.OS === 'ios') {
                Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success
                );
              }
            } catch (error) {
              console.error('Error removing payment method:', error);

              // Handle specific error cases
              if (error instanceof Error && error.message.includes('default')) {
                showMessage({
                  message: 'Cannot remove default payment method',
                  description:
                    'Please set another payment method as default first',
                  type: 'danger',
                  duration: 4000,
                });
              } else {
                showMessage({
                  message: 'Failed to remove payment method',
                  description:
                    error instanceof Error
                      ? error.message
                      : 'Please try again later',
                  type: 'danger',
                  duration: 4000,
                });
              }

              // Error feedback
              if (Platform.OS === 'ios') {
                Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Error
                );
              }
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const getCardIcon = (brand: string): string => {
    switch (brand.toLowerCase()) {
      case 'visa':
        return 'credit-card';
      case 'mastercard':
        return 'credit-card';
      case 'amex':
        return 'credit-card';
      case 'discover':
        return 'credit-card';
      default:
        return 'credit-card';
    }
  };

  const renderPaymentMethods = () => {
    if (paymentMethods.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Text
            style={[
              styles.emptyStateText,
              { color: isDark ? '#A3A3A3' : '#525252' },
            ]}
          >
            No payment methods added yet
          </Text>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setAddingPaymentMethod(true)}
          >
            <Text style={styles.actionButtonText}>Add Payment Method</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View>
        {paymentMethods.map((method) => (
          <View key={method.id} style={styles.paymentMethodCard}>
            <View style={styles.paymentMethodInfo}>
              <Icon
                name={getCardIcon(method.card.brand)}
                type="material-community"
                size={24}
                color={isDark ? '#F4F4F5' : '#262626'}
              />
              <View style={styles.paymentMethodDetails}>
                <Text
                  style={[
                    styles.paymentMethodText,
                    { color: isDark ? '#F4F4F5' : '#262626' },
                  ]}
                >
                  {method.card.brand.charAt(0).toUpperCase() +
                    method.card.brand.slice(1)}{' '}
                  •••• {method.card.last4}
                </Text>
                <Text
                  style={[
                    styles.paymentMethodExpiry,
                    { color: isDark ? '#A3A3A3' : '#525252' },
                  ]}
                >
                  Expires {method.card.exp_month}/{method.card.exp_year}
                </Text>
              </View>
            </View>
            <View style={styles.paymentMethodActions}>
              {!method.isDefault && (
                <TouchableOpacity
                  style={styles.paymentMethodAction}
                  onPress={() => handleSetDefaultPaymentMethod(method.id)}
                >
                  <Text style={styles.paymentMethodActionText}>
                    Set Default
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.paymentMethodAction, styles.paymentMethodRemove]}
                onPress={() => handleRemovePaymentMethod(method.id)}
              >
                <Text style={styles.paymentMethodRemoveText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
        <TouchableOpacity
          style={styles.addPaymentMethodButton}
          onPress={() => setAddingPaymentMethod(true)}
        >
          <Icon
            name="plus"
            type="material-community"
            size={16}
            color="#2196F3"
          />
          <Text style={styles.addPaymentMethodText}>Add Payment Method</Text>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <StripeProvider publishableKey={STRIPE_PUBLISHABLE_KEY}>
      <SafeAreaView style={styles.container}>
        <View style={styles.headerContainer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon
              name="arrow-left"
              type="material-community"
              size={24}
              color={isDark ? '#F4F4F5' : '#262626'}
            />
          </TouchableOpacity>
          <Text style={styles.headerText}>My Payment Methods</Text>
        </View>

        <ScrollView
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleManualRefresh}
              colors={['#2196F3']}
              tintColor={isDark ? '#F4F4F5' : '#2196F3'}
            />
          }
        >
          <View style={styles.content}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Saved Payment Methods</Text>
              {renderPaymentMethods()}
            </View>
            <Text style={styles.note}>
              Payment methods added here will be available for all subscription
              payments. Your payment information is securely stored by our
              payment processor and is not stored on our servers.
            </Text>
          </View>
        </ScrollView>

        <Modal
          visible={addingPaymentMethod}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setAddingPaymentMethod(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Add Payment Method</Text>

              <CardField
                postalCodeEnabled={true}
                placeholders={{
                  number: '4242 4242 4242 4242',
                }}
                cardStyle={{
                  backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
                  textColor: isDark ? '#F4F4F5' : '#000000',
                }}
                style={styles.cardField}
                onCardChange={(cardDetails) => {
                  setCardDetails(cardDetails);
                  setCardComplete(cardDetails.complete);
                }}
              />

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancel}
                  onPress={() => setAddingPaymentMethod(false)}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.modalSubmit,
                    !cardComplete && { opacity: 0.5 },
                  ]}
                  onPress={handleAddPaymentMethod}
                  disabled={!cardComplete || processingPayment}
                >
                  {processingPayment ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.modalSubmitText}>Add</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </StripeProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#262626',
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  headerText: {
    fontSize: 18,
    fontFamily: 'Roobert-Medium',
    color: '#F4F4F5',
  },
  content: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'Roobert-Medium',
    marginBottom: 16,
    color: '#F4F4F5',
  },
  emptyState: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
    marginBottom: 16,
    textAlign: 'center',
  },
  actionButton: {
    backgroundColor: '#2196F3',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    width: '100%',
  },
  actionButtonText: {
    fontSize: 14,
    fontFamily: 'Roobert-Medium',
    color: '#FFFFFF',
  },
  paymentMethodCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  paymentMethodInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  paymentMethodDetails: {
    marginLeft: 12,
    flex: 1,
  },
  paymentMethodText: {
    fontSize: 14,
    fontFamily: 'Roobert-Medium',
  },
  paymentMethodExpiry: {
    fontSize: 12,
    fontFamily: 'Roobert-Regular',
    marginTop: 4,
  },
  paymentMethodActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  paymentMethodAction: {
    marginLeft: 16,
  },
  paymentMethodActionText: {
    fontSize: 14,
    fontFamily: 'Roobert-Medium',
    color: '#2196F3',
  },
  paymentMethodRemove: {
    marginLeft: 16,
  },
  paymentMethodRemoveText: {
    fontSize: 14,
    fontFamily: 'Roobert-Medium',
    color: '#EF4444',
  },
  addPaymentMethodButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    marginTop: 8,
  },
  addPaymentMethodText: {
    fontSize: 14,
    fontFamily: 'Roobert-Medium',
    color: '#2196F3',
    marginLeft: 8,
  },
  note: {
    fontSize: 12,
    fontFamily: 'Roobert-Regular',
    color: '#A3A3A3',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'Roobert-Medium',
    color: '#F4F4F5',
    marginBottom: 16,
  },
  cardField: {
    height: 50,
    marginVertical: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 16,
  },
  modalCancel: {
    marginRight: 16,
  },
  modalCancelText: {
    fontSize: 14,
    fontFamily: 'Roobert-Medium',
    color: '#A3A3A3',
  },
  modalSubmit: {
    backgroundColor: '#2196F3',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 4,
  },
  modalSubmitText: {
    fontSize: 14,
    fontFamily: 'Roobert-Medium',
    color: '#FFFFFF',
  },
});

export default PaymentMethodsScreen;

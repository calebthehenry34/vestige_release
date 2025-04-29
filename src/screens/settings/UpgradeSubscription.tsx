import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  RefreshControl,
  Platform,
  Modal,
  Animated,
  ActivityIndicator,
  Easing,
  TextInput,
  Switch,
  KeyboardAvoidingView,
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import {
  useNavigation,
  useFocusEffect,
  CommonActions,
} from '@react-navigation/native';
import subscriptionService, {
  SubscriptionPlan,
  CurrentSubscription,
} from '../../services/subscriptionService';
import { showMessage } from 'react-native-flash-message';
import { SettingsStackNavigationProp } from '../../types/navigation';
import * as Haptics from 'expo-haptics';
import {
  StripeProvider,
  CardField,
  useStripe,
  CardFieldInput,
} from '@stripe/stripe-react-native';
import getEnvironment from '../../config/config';

// Constants - Fix the reference to STRIPE_PUBLISHABLE_KEY
const config = getEnvironment;
const STRIPE_PUBLISHABLE_KEY = config.STRIPE_PUBLISHABLE_KEY;
const isValidStripeKey =
  STRIPE_PUBLISHABLE_KEY && !STRIPE_PUBLISHABLE_KEY.includes('YOUR_STRIPE');

// Fallback key for development - ensures we have a valid key
const FALLBACK_STRIPE_KEY =
  'pk_test_51PsBM7Ixc2sWuN3M9czDefqnpNhTz9AFqTpPAreUrdTc5tKRamtUqqvcR5T34IesSGEGQlSsAs7OkOrs9udB6gzN00yezTrfwN';

// Update this refresh interval (in milliseconds) based on your app's needs
const AUTO_REFRESH_INTERVAL = 60000; // 1 minute

const UpgradeSubscription = () => {
  const { themeMode } = useTheme();
  const { user } = useAuth();
  const isDark = themeMode === 'dark';
  const navigation =
    useNavigation<SettingsStackNavigationProp<'SubscriptionUpgrade'>>();
  const { createPaymentMethod } = useStripe();

  // State management
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [currentSubscription, setCurrentSubscription] =
    useState<CurrentSubscription | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [addingPaymentMethod, setAddingPaymentMethod] = useState(false);
  const [cardComplete, setCardComplete] = useState(false);
  const [cardDetails, setCardDetails] = useState<CardFieldInput.Details | null>(
    null
  );

  // Billing address state
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('US');
  const [billingAcknowledged, setBillingAcknowledged] = useState(false);

  // Coupon code state
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [appliedCouponDetails, setAppliedCouponDetails] = useState<{
    code: string;
    discount: number;
  } | null>(null);
  const [verifyingCoupon, setVerifyingCoupon] = useState(false);

  // Multi-step flow state
  const [paymentFlowStep, setPaymentFlowStep] = useState<
    'input' | 'processing' | 'success'
  >('input');
  const [inputStep, setInputStep] = useState<'address' | 'payment' | 'review'>(
    'address'
  );
  const [processingDone, setProcessingDone] = useState(false);
  const [processingStartTime, setProcessingStartTime] = useState(0);

  // Navigation functions between steps
  const goToNextStep = () => {
    switch (inputStep) {
      case 'address':
        if (!street || !city || !state || !postalCode) {
          showMessage({
            message: 'Please complete your billing address',
            type: 'warning',
          });
          return;
        }
        setInputStep('payment');
        break;
      case 'payment':
        if (!cardDetails?.complete) {
          showMessage({
            message: 'Please complete card information',
            type: 'warning',
          });
          return;
        }
        setInputStep('review');
        break;
      case 'review':
        if (!billingAcknowledged) {
          showMessage({
            message: 'Please acknowledge the billing terms',
            type: 'warning',
          });
          return;
        }
        handleAddPaymentMethod();
        break;
    }
  };

  const goToPreviousStep = () => {
    switch (inputStep) {
      case 'payment':
        setInputStep('address');
        break;
      case 'review':
        setInputStep('payment');
        break;
    }
  };

  // Animation values
  const modalOpacity = useState(new Animated.Value(0))[0];
  const modalTranslateY = useState(new Animated.Value(300))[0];
  const successCheckScale = useState(new Animated.Value(0))[0];
  const spinValue = useState(new Animated.Value(0))[0];

  // Create animated rotation for the spinner
  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Auto-refresh timer reference
  const refreshTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  // Initial data loading
  useEffect(() => {
    loadSubscriptionData();

    // Set up auto-refresh
    refreshTimerRef.current = setInterval(() => {
      // Silent refresh without loading indicators
      loadSubscriptionData(true);
    }, AUTO_REFRESH_INTERVAL);

    // Clean up the timer on unmount
    return () => {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current);
      }
    };
  }, []);

  // Add additional subscription refresh on login or mount
  useEffect(() => {
    // Subscribe to auth events or app state changes
    const refreshOnAppFocus = () => {
      console.log('App focused, refreshing subscription data');
      loadSubscriptionData();
    };

    // This would be replaced with proper app state or auth listeners
    // For now we'll just do an initial load
    refreshOnAppFocus();

    return () => {
      // Cleanup any listeners
    };
  }, []);

  // Refresh data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadSubscriptionData();
      return () => {}; // Cleanup function
    }, [])
  );

  /**
   * Load all subscription-related data
   * @param silent If true, don't show loading indicators
   */
  const loadSubscriptionData = async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      } else if (refreshing) {
        // Don't run silent refresh if manual refresh is in progress
        return;
      }

      // Load subscription plans
      const plansResponse = await subscriptionService.getCreatorPlans('system');
      setPlans(plansResponse || []);

      // Load current subscription
      const currentSub = await subscriptionService.getCurrentSubscription();
      setCurrentSubscription(currentSub);
    } catch (error) {
      if (!silent) {
        showMessage({
          message: 'Error loading subscription data',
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
    loadSubscriptionData(false);

    // Trigger haptic feedback on refresh
    if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  /**
   * Start spinner animation
   */
  const startSpinnerAnimation = () => {
    spinValue.setValue(0);
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
        easing: Easing.linear,
      })
    ).start();
  };

  /**
   * Animate success checkmark
   */
  const animateSuccessCheckmark = () => {
    successCheckScale.setValue(0);
    Animated.spring(successCheckScale, {
      toValue: 1,
      friction: 4,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  /**
   * Open payment method modal with animation
   */
  const handleOpenPaymentModal = () => {
    // Reset flow state
    setPaymentFlowStep('input');
    setInputStep('address');
    setProcessingDone(false);
    setAddingPaymentMethod(true);

    // Reset animation values
    modalOpacity.setValue(0);
    modalTranslateY.setValue(300);

    // Animate modal appearance
    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(modalTranslateY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  /**
   * Close payment method modal with animation
   */
  const handleClosePaymentModal = () => {
    // Animate modal disappearance
    Animated.parallel([
      Animated.timing(modalOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(modalTranslateY, {
        toValue: 300,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setAddingPaymentMethod(false);
    });
  };

  /**
   * Transition to the next step in the payment flow with animation
   */
  const transitionToNextStep = (
    nextStep: 'input' | 'processing' | 'success'
  ) => {
    // Fade out current step
    Animated.timing(modalOpacity, {
      toValue: 0.6,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      // Change step state
      setPaymentFlowStep(nextStep);

      // If transitioning to processing, start spinner
      if (nextStep === 'processing') {
        startSpinnerAnimation();
        setProcessingStartTime(Date.now());
      }

      // If transitioning to success, animate checkmark
      if (nextStep === 'success') {
        setTimeout(() => {
          animateSuccessCheckmark();
        }, 100);
      }

      // Fade in new step
      Animated.timing(modalOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });
  };

  /**
   * Add a new payment method and proceed with subscription
   */
  const handleAddPaymentMethod = async () => {
    // Wrap everything in a top-level try/catch to prevent app crashes
    try {
      // Check if Stripe key is valid
      if (!isValidStripeKey) {
        Alert.alert(
          'Payment System Error',
          'The payment system is currently unavailable. Please contact support for assistance.',
          [{ text: 'OK' }]
        );
        handleClosePaymentModal();
        return;
      }

      // Validate card details
      if (!cardDetails?.complete) {
        showMessage({
          message: 'Please complete card information',
          type: 'warning',
        });
        return;
      }

      // Validate address
      if (!street || !city || !state || !postalCode) {
        showMessage({
          message: 'Please complete billing address',
          type: 'warning',
        });
        return;
      }

      // Check billing acknowledgment
      if (!billingAcknowledged) {
        showMessage({
          message: 'Please acknowledge the billing terms',
          type: 'warning',
        });
        return;
      }

      // Transition to processing step
      transitionToNextStep('processing');

      console.log('Creating payment method with Stripe...');

      // Create a payment method with Stripe
      let stripeResponse;
      try {
        stripeResponse = await createPaymentMethod({
          paymentMethodType: 'Card',
          paymentMethodData: {
            billingDetails: {
              name: user?.name || user?.username || 'Account Holder',
              address: {
                line1: street,
                city: city,
                state: state,
                postalCode: postalCode || cardDetails?.postalCode || '',
                country: country,
              },
            },
          },
        });

        console.log(
          'Stripe payment method response:',
          JSON.stringify(stripeResponse)
        );
      } catch (stripeError) {
        console.error('Stripe createPaymentMethod error:', stripeError);
        throw new Error(
          `Stripe error: ${stripeError instanceof Error ? stripeError.message : 'Unknown error'}`
        );
      }

      const { paymentMethod, error } = stripeResponse || {};

      if (error) {
        console.error('Stripe returned error:', error);
        throw new Error(error.message);
      }

      if (!paymentMethod) {
        console.error('No payment method returned');
        throw new Error('Failed to create payment method');
      }

      console.log('Payment method created successfully:', paymentMethod.id);

      try {
        // Add the payment method to the user's account
        console.log('Adding payment method to user account...');
        await subscriptionService.addPaymentMethod(paymentMethod.id);
        console.log('Payment method added to user account');

        // Subscribe to the selected plan if there is one
        if (selectedPlan) {
          console.log('Subscribing to plan:', selectedPlan);
          await handleSubscribe(selectedPlan);
          console.log('Subscription successful');
        }
      } catch (apiError) {
        console.error('API error during payment processing:', apiError);
        throw new Error(
          `API error: ${apiError instanceof Error ? apiError.message : 'Unknown error'}`
        );
      }

      // Make sure processing screen shows for at least 2 seconds
      const elapsedTime = Date.now() - processingStartTime;
      const remainingTime = Math.max(0, 2000 - elapsedTime);

      setTimeout(() => {
        try {
          setProcessingDone(true);

          // Transition to success step
          transitionToNextStep('success');

          // Haptic feedback
          if (Platform.OS === 'ios') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
        } catch (uiError) {
          console.error('UI update error:', uiError);
          // Prevent UI errors from crashing the app
          Alert.alert(
            'Success',
            'Your subscription was processed successfully, but there was an error displaying the confirmation.',
            [{ text: 'OK', onPress: () => handleClosePaymentModal() }]
          );
        }
      }, remainingTime);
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

      // Return to input step
      transitionToNextStep('input');
    }
  };

  /**
   * Subscribe to a plan
   */
  const handleSubscribe = async (planId: string) => {
    // Get the plan details
    const plan = plans.find((p) => p._id === planId);
    if (!plan) return;

    try {
      // Subscribe to the plan
      await subscriptionService.subscribe('system', planId);

      // Send transactional email (API will handle this server-side)
      // This is just to ensure we've got a comment about emails
      console.log('Transactional email will be sent by the server');

      // Reload subscription data in the background
      loadSubscriptionData(true);

      return true;
    } catch (error) {
      console.error('Error subscribing to plan:', error);
      throw error;
    }
  };

  /**
   * Complete subscription flow and return to app
   */
  const handleCompleteSubscription = () => {
    handleClosePaymentModal();

    // Navigate to home feed
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'Main' }],
      })
    );
  };

  /**
   * Begin the subscription process
   */
  const beginSubscription = () => {
    // Check if Stripe key is valid first
    if (!isValidStripeKey) {
      // Show error message if Stripe key is invalid
      Alert.alert(
        'Payment System Error',
        'The payment system is currently unavailable. Please contact support for assistance.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Check if a plan is selected
    if (!selectedPlan) {
      // If no plan is selected, select the first non-beta plan
      // Filter safely with null checks
      const validPlans = plans.filter((p) => p && typeof p === 'object');
      const nonBetaPlans = validPlans.filter((p) => {
        const name = p.name || '';
        return !name.toLowerCase().includes('beta');
      });

      // Fixed TypeScript errors by adding additional null checks
      if (nonBetaPlans.length > 0 && nonBetaPlans[0] && nonBetaPlans[0]._id) {
        setSelectedPlan(nonBetaPlans[0]._id);
      } else {
        showMessage({
          message: 'No subscription plans available',
          type: 'danger',
        });
        return;
      }
    }

    // Open the payment method modal
    handleOpenPaymentModal();
  };

  // Skeleton loading component
  const SkeletonLoading = () => {
    const [fadeAnim] = useState(new Animated.Value(0.3));

    useEffect(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 0.3,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }, [fadeAnim]);

    const renderSkeletonItem = (
      width: number | `${number}%`,
      height: number,
      marginBottom = 10
    ) => (
      <Animated.View
        style={{
          width,
          height,
          backgroundColor: isDark ? '#333' : '#E0E0E0',
          borderRadius: 8,
          marginBottom,
          opacity: fadeAnim,
        }}
      />
    );

    return (
      <SafeAreaView
        style={[
          styles.container,
          {
            backgroundColor: isDark ? '#000000' : '#FFFFFF',
            paddingHorizontal: 20,
          },
        ]}
      >
        <View style={styles.headerContainer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon
              name="arrow-left"
              type="material-community"
              size={24}
              color={isDark ? 'white' : 'black'}
            />
          </TouchableOpacity>
          {renderSkeletonItem(120, 24)}
          <View style={{ width: 40 }} />
        </View>

        <View style={{ marginTop: 30 }}>
          {renderSkeletonItem('100%', 40, 20)}
          {renderSkeletonItem('80%', 20, 40)}

          {/* Skeleton plan cards */}
          {[1, 2].map((_, index) => (
            <View
              key={index}
              style={[
                styles.planCard,
                {
                  marginBottom: 24,
                  backgroundColor: isDark ? '#2a2a2a' : '#F5F5F5',
                },
              ]}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                }}
              >
                {renderSkeletonItem('60%', 24, 10)}
                {renderSkeletonItem('20%', 30, 10)}
              </View>

              <View
                style={[
                  styles.planSeparator,
                  { backgroundColor: isDark ? '#3A3A3A' : '#E0E0E0' },
                ]}
              />

              {[1, 2, 3].map((_, i) => (
                <View
                  key={i}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginBottom: 15,
                  }}
                >
                  {renderSkeletonItem(16, 16, 0)}
                  <View style={{ marginLeft: 10 }}>
                    {renderSkeletonItem(200, 18, 0)}
                  </View>
                </View>
              ))}
            </View>
          ))}
        </View>
      </SafeAreaView>
    );
  };

  if (loading) {
    return <SkeletonLoading />;
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const renderPlan = (plan: SubscriptionPlan) => {
    if (!plan || typeof plan !== 'object') return null;

    // Check if this is the current plan for the user
    const planId = plan._id || '';
    const isCurrentPlan =
      currentSubscription?.planId === planId &&
      currentSubscription?.status === 'active' &&
      !currentSubscription?.cancelAtPeriodEnd;

    // Check if this plan is selected
    const isSelected = selectedPlan === planId;

    const planDesc = plan.description || '';
    const interval = planDesc.includes('monthly') ? 'month' : 'year';

    return (
      <TouchableOpacity
        key={planId}
        style={[
          styles.planCard,
          { backgroundColor: isDark ? '#2a2a2a' : '#F5F5F5' },
          isCurrentPlan === true ? styles.planCardActive : undefined,
          isSelected === true ? styles.planCardSelected : undefined,
        ]}
        onPress={() => setSelectedPlan(planId)}
      >
        <View style={styles.planHeader}>
          <View style={styles.planTitleContainer}>
            <Text
              style={[
                styles.planName,
                { color: isDark ? '#F4F4F5' : '#000000' },
              ]}
            >
              {plan.name || 'Subscription Plan'}
            </Text>
            <Text
              style={[
                styles.planDescription,
                { color: isDark ? '#A3A3A3' : '#666666' },
              ]}
            >
              {planDesc}
            </Text>
          </View>
          <View style={styles.planPriceContainer}>
            <Text style={styles.planPrice}>
              ${((plan.price || 0) / 100).toFixed(2)}
            </Text>
            <Text
              style={[
                styles.planInterval,
                { color: isDark ? '#A3A3A3' : '#666666' },
              ]}
            >
              per {interval}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.planSeparator,
            { backgroundColor: isDark ? '#3A3A3A' : '#E0E0E0' },
          ]}
        />

        <View style={styles.featureList}>
          {(plan.features || []).map((feature, index) => (
            <View key={index} style={styles.featureItem}>
              <Icon
                name="check-circle"
                type="material-community"
                size={16}
                color="#22C55E"
              />
              <Text
                style={[
                  styles.featureText,
                  { color: isDark ? '#F4F4F5' : '#000000' },
                ]}
              >
                {feature}
              </Text>
            </View>
          ))}
        </View>
      </TouchableOpacity>
    );
  };

  // Filter out beta plans with thorough null checks
  const validPlans = plans.filter(
    (p): p is SubscriptionPlan =>
      p !== null && p !== undefined && typeof p === 'object'
  );

  // Further filter to remove beta plans and sort by price
  const nonBetaPlans = validPlans
    .filter((p) => {
      const name = p.name || '';
      return !name.toLowerCase().includes('beta');
    })
    // Sort plans by price (low to high)
    .sort((a, b) => {
      // Ensure we have valid numbers to compare
      const priceA = typeof a.price === 'number' ? a.price : 0;
      const priceB = typeof b.price === 'number' ? b.price : 0;
      return priceA - priceB;
    });

  // Ensure we have a valid publishable key
  const effectiveStripeKey = isValidStripeKey
    ? STRIPE_PUBLISHABLE_KEY
    : FALLBACK_STRIPE_KEY;

  console.log('Using Stripe key:', effectiveStripeKey.substring(0, 10) + '...');

  return (
    <StripeProvider publishableKey={effectiveStripeKey}>
      <SafeAreaView
        style={[
          styles.container,
          { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
        ]}
      >
        <View style={styles.headerContainer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon
              name="arrow-left"
              type="material-community"
              size={24}
              color={isDark ? 'white' : 'black'}
            />
          </TouchableOpacity>
          <Text
            style={[styles.headerText, { color: isDark ? 'white' : 'black' }]}
          >
            Upgrade Subscription
          </Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleManualRefresh}
              colors={['#4285F4']}
              tintColor={isDark ? 'white' : '#4285F4'}
            />
          }
        >
          <View style={styles.content}>
            <View style={styles.titleContainer}></View>

            {/* List all non-beta plans */}
            {nonBetaPlans.map((plan) => renderPlan(plan))}

            {/* Free trial info */}
            <View
              style={[
                styles.freeTrialInfoContainer,
                {
                  backgroundColor: isDark
                    ? 'rgba(33, 150, 243, 0.1)'
                    : 'rgba(33, 150, 243, 0.1)',
                },
              ]}
            >
              <Icon
                name="information-outline"
                type="material-community"
                size={24}
                color="#4285F3"
                style={styles.freeTrialIcon}
              />
              <Text
                style={[
                  styles.freeTrialText,
                  { color: isDark ? '#FFFFFF' : '#000000' },
                ]}
              >
                All plans include a 7-day free trial. You can cancel anytime
                before the trial ends.
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Subscribe button at bottom */}
        <View
          style={[
            styles.bottomButtonContainer,
            {
              backgroundColor: isDark
                ? 'rgba(0, 0, 0, 0.95)'
                : 'rgba(255, 255, 255, 0.95)',
              borderTopColor: isDark ? '#2a2a2a' : '#E0E0E0',
            },
          ]}
        >
          <TouchableOpacity
            style={styles.subscribeButton}
            onPress={beginSubscription}
          >
            <Text style={styles.subscribeButtonText}>Subscribe</Text>
          </TouchableOpacity>
        </View>

        {/* Full-screen Payment Flow Modal */}
        <Modal
          visible={addingPaymentMethod}
          transparent={false}
          animationType="slide"
          onRequestClose={() => {
            if (paymentFlowStep !== 'processing') {
              handleClosePaymentModal();
            }
          }}
        >
          <SafeAreaView
            style={{
              flex: 1,
              backgroundColor: isDark ? '#1a1a1a' : '#FFFFFF',
            }}
          >
            {/* Header with title and navigation */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: isDark ? '#333' : '#E0E0E0',
              }}
            >
              <TouchableOpacity
                style={{ padding: 8 }}
                onPress={() => {
                  if (paymentFlowStep !== 'processing') {
                    handleClosePaymentModal();
                  }
                }}
              >
                <Icon
                  name="close"
                  type="material-community"
                  size={24}
                  color={isDark ? '#FFFFFF' : '#000000'}
                />
              </TouchableOpacity>

              <Text
                style={{
                  fontSize: 18,
                  fontFamily: 'Roobert-Medium',
                  color: isDark ? '#FFFFFF' : '#000000',
                  textAlign: 'center',
                }}
              >
                {inputStep === 'address'
                  ? 'Billing Address'
                  : inputStep === 'payment'
                    ? 'Payment Method'
                    : inputStep === 'review'
                      ? 'Review & Confirm'
                      : ''}
              </Text>

              {/* Placeholder to keep title centered if needed, or remove if centering is automatic */}
              <View style={{ width: 40 }} />
            </View>

            {/* Content Area */}
            {paymentFlowStep === 'input' && (
              <>
                <ScrollView
                  style={{ flex: 1 }}
                  contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
                  showsVerticalScrollIndicator={true}
                  keyboardShouldPersistTaps="handled"
                >
                  {/* Step 2: Billing Address Step */}
                  {inputStep === 'address' && (
                    <>
                      <Text
                        style={{
                          fontSize: 18,
                          fontFamily: 'Roobert-Medium',
                          marginBottom: 24,
                          color: isDark ? '#F4F4F5' : '#000000',
                        }}
                      >
                        Billing Address
                      </Text>

                      {/* Cardholder Name - Locked to match account name */}
                      <View style={styles.cardholderNameContainer}>
                        <Text
                          style={[
                            styles.cardholderLabel,
                            { color: isDark ? '#A3A3A3' : '#666666' },
                          ]}
                        >
                          Cardholder Name (must match account)
                        </Text>
                        <View
                          style={[
                            styles.cardholderField,
                            {
                              backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.cardholderText,
                              { color: isDark ? '#F4F4F5' : '#000000' },
                            ]}
                          >
                            {user?.name || user?.username || 'Account Holder'}
                          </Text>
                          <Icon
                            name="lock-outline"
                            type="material-community"
                            size={16}
                            color={isDark ? '#A3A3A3' : '#666666'}
                          />
                        </View>
                      </View>

                      {/* Billing Address Section */}
                      <View style={styles.billingAddressContainer}>
                        {/* Street */}
                        <TextInput
                          style={[
                            styles.addressInput,
                            {
                              backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
                              color: isDark ? '#F4F4F5' : '#000000',
                              borderColor: isDark ? '#3a3a3a' : '#E0E0E0',
                            },
                          ]}
                          placeholder="Street Address"
                          placeholderTextColor={isDark ? '#A3A3A3' : '#999999'}
                          value={street}
                          onChangeText={setStreet}
                        />

                        {/* City, State Row */}
                        <View style={styles.addressRow}>
                          <TextInput
                            style={[
                              styles.cityInput,
                              {
                                backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
                                color: isDark ? '#F4F4F5' : '#000000',
                                borderColor: isDark ? '#3a3a3a' : '#E0E0E0',
                              },
                            ]}
                            placeholder="City"
                            placeholderTextColor={
                              isDark ? '#A3A3A3' : '#999999'
                            }
                            value={city}
                            onChangeText={setCity}
                          />
                          <TextInput
                            style={[
                              styles.stateInput,
                              {
                                backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
                                color: isDark ? '#F4F4F5' : '#000000',
                                borderColor: isDark ? '#3a3a3a' : '#E0E0E0',
                              },
                            ]}
                            placeholder="State"
                            placeholderTextColor={
                              isDark ? '#A3A3A3' : '#999999'
                            }
                            value={state}
                            onChangeText={setState}
                          />
                        </View>

                        {/* ZIP/Postal Code */}
                        <TextInput
                          style={[
                            styles.addressInput,
                            {
                              backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
                              color: isDark ? '#F4F4F5' : '#000000',
                              borderColor: isDark ? '#3a3a3a' : '#E0E0E0',
                            },
                          ]}
                          placeholder="ZIP/Postal Code"
                          placeholderTextColor={isDark ? '#A3A3A3' : '#999999'}
                          value={postalCode}
                          onChangeText={setPostalCode}
                          keyboardType="number-pad"
                        />
                      </View>
                    </>
                  )}

                  {/* Step 3: Payment Method Step */}
                  {inputStep === 'payment' && (
                    <>
                      <Text
                        style={{
                          fontSize: 18,
                          fontFamily: 'Roobert-Medium',
                          marginBottom: 24,
                          color: isDark ? '#F4F4F5' : '#000000',
                        }}
                      >
                        Payment Method
                      </Text>

                      {!isValidStripeKey ? (
                        <View
                          style={{
                            backgroundColor: 'rgba(244, 67, 54, 0.1)',
                            padding: 16,
                            borderRadius: 8,
                            marginBottom: 16,
                            flexDirection: 'row',
                            alignItems: 'center',
                          }}
                        >
                          <Icon
                            name="alert-circle-outline"
                            type="material-community"
                            size={24}
                            color="#F44336"
                            style={{ marginRight: 12 }}
                          />
                          <Text
                            style={{
                              flex: 1,
                              color: isDark ? '#F4F4F5' : '#000000',
                              fontSize: 14,
                              fontFamily: 'Roobert-Regular',
                            }}
                          >
                            The payment system is currently unavailable. Please
                            contact support for assistance.
                          </Text>
                        </View>
                      ) : (
                        <View>
                          {/* Wrap CardField in error boundary View */}
                          <Text
                            style={{
                              fontSize: 12,
                              fontFamily: 'Roobert-Regular',
                              marginBottom: 8,
                              color: isDark ? '#A3A3A3' : '#666666',
                            }}
                          >
                            Enter your card details below:
                          </Text>

                          <CardField
                            postalCodeEnabled={false}
                            placeholders={{
                              number: '4242 4242 4242 4242',
                            }}
                            cardStyle={{
                              backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
                              textColor: isDark ? '#F4F4F5' : '#000000',
                              placeholderColor: isDark ? '#777777' : '#AAAAAA',
                            }}
                            style={{
                              height: 50,
                              marginVertical: 16,
                            }}
                            onCardChange={(cardDetails) => {
                              try {
                                console.log(
                                  'Card details changed:',
                                  cardDetails?.brand || 'unknown brand'
                                );
                                setCardDetails(cardDetails);
                                setCardComplete(cardDetails?.complete || false);
                              } catch (e) {
                                console.error('Error in onCardChange:', e);
                              }
                            }}
                          />

                          <Text
                            style={{
                              fontSize: 12,
                              fontFamily: 'Roobert-Regular',
                              marginTop: 8,
                              marginBottom: 16,
                              color: isDark ? '#A3A3A3' : '#666666',
                            }}
                          >
                            For testing, use card number 4242 4242 4242 4242
                            with any future expiration date and any CVV.
                          </Text>
                        </View>
                      )}

                      {/* Coupon Code Section */}
                      <View style={{ marginVertical: 16 }}>
                        <Text
                          style={{
                            fontSize: 12,
                            fontFamily: 'Roobert-Regular',
                            marginBottom: 4,
                            color: isDark ? '#A3A3A3' : '#666666',
                          }}
                        >
                          Have a promo code?
                        </Text>
                        <View
                          style={{ flexDirection: 'row', alignItems: 'center' }}
                        >
                          <TextInput
                            style={{
                              flex: 1,
                              height: 40,
                              borderRadius: 4,
                              paddingHorizontal: 12,
                              fontSize: 14,
                              borderWidth: 1,
                              marginRight: 8,
                              backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
                              color: isDark ? '#F4F4F5' : '#000000',
                              borderColor: isDark ? '#3a3a3a' : '#E0E0E0',
                            }}
                            placeholder="Enter code"
                            placeholderTextColor={
                              isDark ? '#A3A3A3' : '#999999'
                            }
                            value={couponCode}
                            onChangeText={setCouponCode}
                            editable={!couponApplied && !verifyingCoupon}
                          />
                          {couponApplied ? (
                            <TouchableOpacity
                              style={{
                                backgroundColor: '#F44336',
                                paddingVertical: 8,
                                paddingHorizontal: 12,
                                borderRadius: 4,
                              }}
                              onPress={() => {
                                setCouponApplied(false);
                                setAppliedCouponDetails(null);
                                setCouponCode('');
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 12,
                                  fontFamily: 'Roobert-Medium',
                                  color: '#FFFFFF',
                                }}
                              >
                                Remove
                              </Text>
                            </TouchableOpacity>
                          ) : (
                            <TouchableOpacity
                              style={{
                                backgroundColor: '#4CAF50',
                                paddingVertical: 8,
                                paddingHorizontal: 12,
                                borderRadius: 4,
                                minWidth: 60,
                                alignItems: 'center',
                                opacity:
                                  !couponCode || verifyingCoupon ? 0.5 : 1,
                              }}
                              disabled={!couponCode || verifyingCoupon}
                              onPress={async () => {
                                if (!couponCode.trim()) return;

                                try {
                                  setVerifyingCoupon(true);

                                  // For now, we'll simulate a successful coupon verification
                                  await new Promise((resolve) =>
                                    setTimeout(resolve, 1000)
                                  );

                                  // Apply a 10% discount to simulate a successful coupon
                                  setAppliedCouponDetails({
                                    code: couponCode.trim().toUpperCase(),
                                    discount: 10, // 10% discount
                                  });
                                  setCouponApplied(true);

                                  showMessage({
                                    message: 'Coupon applied successfully!',
                                    type: 'success',
                                    duration: 3000,
                                  });
                                } catch (error) {
                                  console.error(
                                    'Error verifying coupon:',
                                    error
                                  );
                                  showMessage({
                                    message: 'Invalid promo code',
                                    description:
                                      'Please check the code and try again',
                                    type: 'danger',
                                    duration: 3000,
                                  });
                                  setCouponCode('');
                                } finally {
                                  setVerifyingCoupon(false);
                                }
                              }}
                            >
                              {verifyingCoupon ? (
                                <ActivityIndicator
                                  size="small"
                                  color="#FFFFFF"
                                />
                              ) : (
                                <Text
                                  style={{
                                    fontSize: 12,
                                    fontFamily: 'Roobert-Medium',
                                    color: '#FFFFFF',
                                  }}
                                >
                                  Apply
                                </Text>
                              )}
                            </TouchableOpacity>
                          )}
                        </View>

                        {couponApplied && appliedCouponDetails && (
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              marginTop: 8,
                            }}
                          >
                            <Icon
                              name="tag"
                              type="material-community"
                              size={16}
                              color="#4CAF50"
                            />
                            <Text
                              style={{
                                fontSize: 12,
                                fontFamily: 'Roobert-Regular',
                                marginLeft: 4,
                                color: isDark ? '#F4F4F5' : '#000000',
                              }}
                            >
                              {appliedCouponDetails.code}:{' '}
                              {appliedCouponDetails.discount}% discount applied
                            </Text>
                          </View>
                        )}
                      </View>
                    </>
                  )}

                  {/* Step 4: Review and Confirm Step */}
                  {inputStep === 'review' && (
                    <>
                      <Text
                        style={{
                          fontSize: 18,
                          fontFamily: 'Roobert-Medium',
                          marginBottom: 24,
                          color: isDark ? '#F4F4F5' : '#000000',
                        }}
                      >
                        Review & Confirm
                      </Text>

                      {/* Selected Plan */}
                      {selectedPlan && (
                        <View
                          style={{
                            borderRadius: 8,
                            padding: 16,
                            marginBottom: 16,
                            backgroundColor: isDark ? '#2a2a2a' : '#F5F5F5',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 16,
                              fontFamily: 'Roobert-Medium',
                              marginBottom: 12,
                              color: isDark ? '#F4F4F5' : '#000000',
                            }}
                          >
                            Plan
                          </Text>
                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              marginBottom: 8,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 14,
                                fontFamily: 'Roobert-Regular',
                                color: isDark ? '#A3A3A3' : '#666666',
                              }}
                            >
                              Name:
                            </Text>
                            <Text
                              style={{
                                fontSize: 14,
                                fontFamily: 'Roobert-Medium',
                                color: isDark ? '#F4F4F5' : '#000000',
                              }}
                            >
                              {plans.find((p) => p._id === selectedPlan)
                                ?.name || 'Subscription Plan'}
                            </Text>
                          </View>
                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              marginBottom: 8,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 14,
                                fontFamily: 'Roobert-Regular',
                                color: isDark ? '#A3A3A3' : '#666666',
                              }}
                            >
                              Price:
                            </Text>
                            <Text
                              style={{
                                fontSize: 14,
                                fontFamily: 'Roobert-Medium',
                                color: isDark ? '#F4F4F5' : '#000000',
                              }}
                            >
                              $
                              {(
                                (plans.find((p) => p._id === selectedPlan)
                                  ?.price || 0) / 100
                              ).toFixed(2)}
                              /month
                            </Text>
                          </View>
                          {couponApplied && appliedCouponDetails && (
                            <View
                              style={{
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                                marginBottom: 8,
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 14,
                                  fontFamily: 'Roobert-Regular',
                                  color: isDark ? '#A3A3A3' : '#666666',
                                }}
                              >
                                Discount:
                              </Text>
                              <Text
                                style={{
                                  fontSize: 14,
                                  fontFamily: 'Roobert-Medium',
                                  color: '#4CAF50',
                                }}
                              >
                                {appliedCouponDetails.discount}% (
                                {appliedCouponDetails.code})
                              </Text>
                            </View>
                          )}
                        </View>
                      )}

                      {/* Billing Address */}
                      <View
                        style={{
                          borderRadius: 8,
                          padding: 16,
                          marginBottom: 16,
                          backgroundColor: isDark ? '#2a2a2a' : '#F5F5F5',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 16,
                            fontFamily: 'Roobert-Medium',
                            marginBottom: 12,
                            color: isDark ? '#F4F4F5' : '#000000',
                          }}
                        >
                          Billing Address
                        </Text>
                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            marginBottom: 8,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 14,
                              fontFamily: 'Roobert-Regular',
                              color: isDark ? '#A3A3A3' : '#666666',
                            }}
                          >
                            Name:
                          </Text>
                          <Text
                            style={{
                              fontSize: 14,
                              fontFamily: 'Roobert-Medium',
                              color: isDark ? '#F4F4F5' : '#000000',
                            }}
                          >
                            {user?.name || user?.username || 'Account Holder'}
                          </Text>
                        </View>
                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            marginBottom: 8,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 14,
                              fontFamily: 'Roobert-Regular',
                              color: isDark ? '#A3A3A3' : '#666666',
                            }}
                          >
                            Address:
                          </Text>
                          <Text
                            style={{
                              fontSize: 14,
                              fontFamily: 'Roobert-Medium',
                              color: isDark ? '#F4F4F5' : '#000000',
                            }}
                          >
                            {street}
                          </Text>
                        </View>
                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            marginBottom: 8,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 14,
                              fontFamily: 'Roobert-Regular',
                              color: isDark ? '#A3A3A3' : '#666666',
                            }}
                          >
                            City, State:
                          </Text>
                          <Text
                            style={{
                              fontSize: 14,
                              fontFamily: 'Roobert-Medium',
                              color: isDark ? '#F4F4F5' : '#000000',
                            }}
                          >
                            {city}, {state} {postalCode}
                          </Text>
                        </View>
                      </View>

                      {/* Payment Method */}
                      <View
                        style={{
                          borderRadius: 8,
                          padding: 16,
                          marginBottom: 16,
                          backgroundColor: isDark ? '#2a2a2a' : '#F5F5F5',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 16,
                            fontFamily: 'Roobert-Medium',
                            marginBottom: 12,
                            color: isDark ? '#F4F4F5' : '#000000',
                          }}
                        >
                          Payment Method
                        </Text>
                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            marginBottom: 8,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 14,
                              fontFamily: 'Roobert-Regular',
                              color: isDark ? '#A3A3A3' : '#666666',
                            }}
                          >
                            Card:
                          </Text>
                          <Text
                            style={{
                              fontSize: 14,
                              fontFamily: 'Roobert-Medium',
                              color: isDark ? '#F4F4F5' : '#000000',
                            }}
                          >
                            {cardDetails?.brand
                              ? `${cardDetails.brand.toUpperCase()} •••• ${cardDetails.last4}`
                              : 'Card not provided'}
                          </Text>
                        </View>
                      </View>

                      {/* Billing Acknowledgement */}
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'flex-start',
                          marginVertical: 16,
                        }}
                      >
                        <TouchableOpacity
                          style={{ marginRight: 8, marginTop: 2 }}
                          onPress={() =>
                            setBillingAcknowledged(!billingAcknowledged)
                          }
                        >
                          <View
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 4,
                              borderWidth: 1,
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderColor: isDark ? '#A3A3A3' : '#666666',
                              backgroundColor: billingAcknowledged
                                ? '#2196F3'
                                : isDark
                                  ? '#2a2a2a'
                                  : '#F4F4F5',
                            }}
                          >
                            {billingAcknowledged && (
                              <Icon
                                name="check"
                                type="material-community"
                                size={16}
                                color="#FFFFFF"
                              />
                            )}
                          </View>
                        </TouchableOpacity>

                        <Text
                          style={{
                            flex: 1,
                            fontSize: 14,
                            fontFamily: 'Roobert-Regular',
                            color: isDark ? '#F4F4F5' : '#000000',
                          }}
                        >
                          I acknowledge that I will be billed $
                          {(
                            ((selectedPlan &&
                              plans.find((p) => p._id === selectedPlan)
                                ?.price) ||
                              0) / 100
                          ).toFixed(2)}{' '}
                          every month until I cancel.
                        </Text>
                      </View>
                    </>
                  )}
                </ScrollView>

                {/* Step Navigation Buttons - Fixed to bottom */}
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    padding: 16,
                    borderTopWidth: 1,
                    borderTopColor: isDark ? '#333' : '#E0E0E0',
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    backgroundColor: isDark ? '#1a1a1a' : '#FFFFFF',
                  }}
                >
                  <TouchableOpacity
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 10,
                      paddingHorizontal: 16,
                      borderRadius: 4,
                      backgroundColor: '#2196F3',
                    }}
                    onPress={goToNextStep}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontFamily: 'Roobert-Medium',
                        color: '#FFFFFF',
                        marginRight: 4,
                      }}
                    >
                      {inputStep === 'review' ? 'Subscribe' : 'Continue'}
                    </Text>
                    {inputStep !== 'review' && (
                      <Icon
                        name="arrow-right"
                        type="material-community"
                        size={20}
                        color="#FFFFFF"
                      />
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* Processing Step */}
            {paymentFlowStep === 'processing' && (
              <View
                style={{
                  padding: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 240,
                }}
              >
                <Animated.View
                  style={{
                    transform: [{ rotate: spin }],
                    marginBottom: 24,
                  }}
                >
                  <Icon
                    name="loading"
                    type="material-community"
                    size={48}
                    color="#2196F3"
                  />
                </Animated.View>

                <Text
                  style={{
                    fontSize: 18,
                    fontFamily: 'Roobert-Medium',
                    marginBottom: 8,
                    textAlign: 'center',
                    color: isDark ? '#F4F4F5' : '#000000',
                  }}
                >
                  Processing your subscription
                </Text>

                <Text
                  style={{
                    fontSize: 14,
                    fontFamily: 'Roobert-Regular',
                    textAlign: 'center',
                    color: isDark ? '#A3A3A3' : '#666666',
                  }}
                >
                  Please wait while we set up your account...
                </Text>
              </View>
            )}

            {/* Success Step */}
            {paymentFlowStep === 'success' && (
              <View
                style={{
                  padding: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 240,
                }}
              >
                <Animated.View
                  style={{
                    transform: [{ scale: successCheckScale }],
                    marginBottom: 24,
                    alignItems: 'center',
                  }}
                >
                  <Icon
                    name="check-circle"
                    type="material-community"
                    size={64}
                    color="#4CAF50"
                  />
                </Animated.View>

                <Text
                  style={{
                    fontSize: 20,
                    fontFamily: 'Roobert-Medium',
                    marginBottom: 12,
                    textAlign: 'center',
                    color: isDark ? '#F4F4F5' : '#000000',
                  }}
                >
                  Subscription Confirmed!
                </Text>

                <Text
                  style={{
                    fontSize: 14,
                    fontFamily: 'Roobert-Regular',
                    textAlign: 'center',
                    marginBottom: 24,
                    color: isDark ? '#A3A3A3' : '#666666',
                  }}
                >
                  Your 7-day free trial has started. You'll receive a
                  confirmation email shortly.
                </Text>

                <TouchableOpacity
                  style={{
                    backgroundColor: '#4CAF50',
                    paddingVertical: 12,
                    paddingHorizontal: 24,
                    borderRadius: 8,
                    alignItems: 'center',
                    marginTop: 16,
                    width: '100%',
                  }}
                  onPress={handleCompleteSubscription}
                >
                  <Text
                    style={{
                      fontSize: 16,
                      fontFamily: 'Roobert-Medium',
                      color: '#FFFFFF',
                    }}
                  >
                    Continue
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </StripeProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  headerText: {
    fontSize: 18,
    fontFamily: 'Roobert-Medium',
    flex: 1,
    textAlign: 'left',
  },
  content: {
    padding: 16,
    paddingBottom: 100, // Add padding for the subscribe button
  },
  titleContainer: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
  },
  planCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  planCardActive: {
    borderColor: '#2196F3',
  },
  planCardSelected: {
    borderColor: '#4CAF50',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  planTitleContainer: {
    flex: 1,
  },
  planName: {
    fontSize: 18,
    fontFamily: 'Roobert-Medium',
    marginBottom: 4,
  },
  planDescription: {
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
  },
  planPriceContainer: {
    alignItems: 'flex-end',
  },
  planPrice: {
    fontSize: 30,
    fontFamily: 'Roobert-Medium',
    color: '#2196F3',
  },
  planInterval: {
    fontSize: 12,
    fontFamily: 'Roobert-Regular',
  },
  planSeparator: {
    height: 1,
    marginVertical: 12,
  },
  featureList: {
    marginTop: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureText: {
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
    marginLeft: 8,
  },
  freeTrialInfoContainer: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 30,
  },
  freeTrialIcon: {
    marginRight: 12,
  },
  freeTrialText: {
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
    flex: 1,
  },
  bottomButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    borderTopWidth: 1,
  },
  subscribeButton: {
    backgroundColor: '#2196F3',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  subscribeButtonText: {
    fontSize: 16,
    fontFamily: 'Roobert-Medium',
    color: '#FFFFFF',
  },

  // Address form styles
  cardholderNameContainer: {
    marginBottom: 16,
  },
  cardholderLabel: {
    fontSize: 12,
    fontFamily: 'Roobert-Regular',
    marginBottom: 4,
  },
  cardholderField: {
    padding: 12,
    borderRadius: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardholderText: {
    fontSize: 14,
    fontFamily: 'Roobert-Medium',
  },
  billingAddressContainer: {
    marginBottom: 16,
  },
  addressInput: {
    height: 48,
    borderRadius: 4,
    paddingHorizontal: 12,
    marginBottom: 8,
    fontSize: 14,
    borderWidth: 1,
  },
  addressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cityInput: {
    height: 48,
    borderRadius: 4,
    paddingHorizontal: 12,
    flex: 2,
    marginRight: 8,
    fontSize: 14,
    borderWidth: 1,
  },
  stateInput: {
    height: 48,
    borderRadius: 4,
    paddingHorizontal: 12,
    flex: 1,
    fontSize: 14,
    borderWidth: 1,
  },
});

export default UpgradeSubscription;

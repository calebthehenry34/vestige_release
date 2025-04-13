import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  SafeAreaView, 
  ScrollView,
  ActivityIndicator,
  Alert
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { OnboardingStackParamList } from '../../types/navigation';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import subscriptionService, { SubscriptionPlan } from '../../services/subscriptionService';
import { showMessage } from 'react-native-flash-message';

type NavigationProp = StackNavigationProp<OnboardingStackParamList, 'SubscriptionPlans'>;

interface Plan {
  id: string;
  name: string;
  price: string;
  interval: string;
  features: string[];
  popular?: boolean;
  stripePriceId?: string;
  isBeta?: boolean;
}

export const SubscriptionPlansScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const { user } = useAuth();
  
  const [plans, setPlans] = useState<Plan[]>([
    {
      id: 'annual',
      name: 'Annual',
      price: '$49.99',
      interval: 'year',
      features: [
        'Feature placeholder 1',
        'Feature placeholder 2',
        'Feature placeholder 3',
        'Feature placeholder 4',
        'Feature placeholder 5'
      ]
    },
    {
      id: 'monthly',
      name: 'Monthly',
      price: '$4.99',
      interval: 'month',
      features: [
        'Feature placeholder 1',
        'Feature placeholder 2',
        'Feature placeholder 3',
        'Feature placeholder 4'
      ],
      popular: true
    },
    {
      id: 'beta',
      name: 'Beta Access',
      price: '$0',
      interval: 'forever',
      features: [
        'Feature placeholder 1',
        'Feature placeholder 2',
        'Feature placeholder 3'
      ],
      isBeta: true
    }
  ]);
  
  useEffect(() => {
    const fetchPlans = async () => {
      try {
        setLoadingPlans(true);
        // Fetch subscription plans from the backend
        const backendPlans = await subscriptionService.getCreatorPlans('vestige');
        
        // Map backend plans to UI plans, filtering for only Annual, Monthly, and Beta Access
        if (backendPlans && backendPlans.length > 0) {
          const filteredPlans = backendPlans.filter(plan => 
            plan.name.toLowerCase().includes('annual') || 
            plan.name.toLowerCase().includes('monthly') ||
            plan.name.toLowerCase().includes('beta')
          );
          
          if (filteredPlans.length > 0) {
            const mappedPlans = filteredPlans.map(plan => {
              // Determine plan type
              const isAnnual = plan.name.toLowerCase().includes('annual');
              const isMonthly = plan.name.toLowerCase().includes('monthly');
              const isBeta = plan.name.toLowerCase().includes('beta');
              
              return {
                id: plan._id,
                name: isAnnual ? 'Annual' : isMonthly ? 'Monthly' : 'Beta Access',
                price: `$${(plan.price / 100).toFixed(2)}`,
                interval: isAnnual ? 'year' : isMonthly ? 'month' : 'forever',
                features: plan.features.length > 0 ? plan.features : [
                  'Feature placeholder 1',
                  'Feature placeholder 2',
                  'Feature placeholder 3',
                  isAnnual || isMonthly ? 'Feature placeholder 4' : '',
                  isAnnual ? 'Feature placeholder 5' : ''
                ].filter(f => f !== ''),
                popular: isMonthly,
                stripePriceId: plan.stripePriceId,
                isBeta
              };
            });
            
            // Sort plans: Beta, Monthly, Annual
            mappedPlans.sort((a, b) => {
              if (a.name === 'Beta Access') return -1;
              if (b.name === 'Beta Access') return 1;
              if (a.name === 'Monthly') return -1;
              if (b.name === 'Monthly') return 1;
              return 0;
            });
            
            setPlans(mappedPlans);
          }
        }
      } catch (error) {
        console.error('Error fetching subscription plans:', error);
        showMessage({
          message: 'Failed to load subscription plans',
          type: 'danger',
          duration: 3000
        });
      } finally {
        setLoadingPlans(false);
      }
    };
    
    fetchPlans();
  }, []);

  const handleSelectPlan = (planId: string) => {
    setSelectedPlan(planId);
  };

  const handleNext = async () => {
    if (!selectedPlan) return;
    
    setIsLoading(true);
    
    try {
      const selectedPlanObj = plans.find(p => p.id === selectedPlan);
      
      if (!selectedPlanObj) {
        throw new Error('Invalid plan selected');
      }
      
      // Check if this is the Beta Access plan
      if (selectedPlanObj.isBeta || selectedPlanObj.name === 'Beta Access' || selectedPlanObj.price === '$0' || selectedPlanObj.price === '$0.00') {
        // For beta access, just call the free subscription endpoint without requiring payment info
        await subscriptionService.subscribe('vestige', selectedPlanObj.id || 'beta');
        
        showMessage({
          message: 'Beta access activated',
          type: 'success',
          duration: 3000
        });
        
        navigation.navigate('ProfilePhoto');
        return;
      }
      
      // For paid plans, create a subscription with Stripe
      if (selectedPlanObj.stripePriceId) {
        const subscription = await subscriptionService.subscribe('vestige', selectedPlanObj.id);
        
        showMessage({
          message: 'Subscription activated successfully',
          type: 'success',
          duration: 3000
        });
        
        navigation.navigate('ProfilePhoto');
      } else {
        throw new Error('Invalid plan selected');
      }
    } catch (error) {
      console.error('Subscription error:', error);
      Alert.alert(
        'Subscription Error',
        'There was a problem processing your subscription. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoading(false);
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
          <Text style={styles.title}>Choose your plan</Text>
          <Text style={styles.subtitle}>
            Select a subscription plan that works for you
          </Text>
        </View>

        <ScrollView style={styles.plansContainer}>
          {plans.map((plan) => (
            <TouchableOpacity 
              key={plan.id}
              style={[
                styles.planCard,
                selectedPlan === plan.id && styles.selectedPlanCard,
                plan.popular && styles.popularPlanCard
              ]}
              onPress={() => handleSelectPlan(plan.id)}
            >
              {plan.popular && (
                <View style={styles.popularBadge}>
                  <Text style={styles.popularBadgeText}>POPULAR</Text>
                </View>
              )}
              
              {plan.isBeta && (
                <View style={styles.betaBadge}>
                  <Text style={styles.betaBadgeText}>NO PAYMENT REQUIRED</Text>
                </View>
              )}
              
              <View style={styles.planHeader}>
                <Text style={styles.planName}>{plan.name}</Text>
                <View style={styles.priceContainer}>
                  <Text style={styles.planPrice}>{plan.price}</Text>
                  <Text style={styles.planInterval}>/{plan.interval}</Text>
                </View>
              </View>
              
              <View style={styles.featuresContainer}>
                {plan.features.map((feature, index) => (
                  <View key={index} style={styles.featureRow}>
                    <Ionicons name="checkmark-circle" size={20} color="#FF4B81" />
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity
          style={[styles.nextButton, !selectedPlan && styles.nextButtonDisabled]}
          onPress={handleNext}
          disabled={!selectedPlan || isLoading}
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
                {selectedPlan && plans.find(p => p.id === selectedPlan)?.isBeta
                  ? 'Activate Beta Access'
                  : 'Subscribe Now'}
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
    fontFamily: 'Roobert-Regular',
  },
  subtitle: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.7,
    marginBottom: 24,
    fontFamily: 'Roobert-Regular',
  },
  plansContainer: {
    flex: 1,
    marginBottom: 24,
  },
  planCard: {
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedPlanCard: {
    borderColor: '#FF4B81',
  },
  popularPlanCard: {
    backgroundColor: '#2A2A2A',
  },
  popularBadge: {
    position: 'absolute',
    top: -10,
    right: 20,
    backgroundColor: '#FF4B81',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  popularBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'Roobert-Regular',
  },
  betaBadge: {
    position: 'absolute',
    top: -10,
    right: 20,
    backgroundColor: '#22C55E',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  betaBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'Roobert-Regular',
  },
  planHeader: {
    marginBottom: 16,
  },
  planName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
    fontFamily: 'Roobert-Regular',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  planPrice: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF4B81',
    fontFamily: 'Roobert-Regular',
  },
  planInterval: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.7,
    marginLeft: 4,
    fontFamily: 'Roobert-Regular',
  },
  featuresContainer: {
    marginTop: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureText: {
    fontSize: 16,
    color: '#FFFFFF',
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

export default SubscriptionPlansScreen;

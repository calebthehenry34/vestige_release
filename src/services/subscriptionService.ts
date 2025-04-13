import { AxiosError } from 'axios'; // Keep AxiosError for type checking
import NetInfo from '@react-native-community/netinfo';
import * as SecureStore from 'expo-secure-store';
// Removed TokenUpdatable, registerService imports
import { api } from './AxiosService'; // Import the shared API instance
import { getApiUrl } from '../config/config'; // Keep for potential base URL construction if needed, though api should handle it

// Removed TOKEN_KEY constant as token handling is now centralized in AxiosService/AuthService

export interface Subscription {
  _id: string;
  userId: string;
  creatorId: string;
  status: 'active' | 'canceled' | 'expired';
  startDate: Date;
  endDate: Date;
  autoRenew: boolean;
  price: number;
  stripeSubscriptionId?: string;
}

export interface SubscriptionPlan {
  _id: string;
  name: string;
  price: number;
  description: string;
  features: string[];
  stripePriceId: string;
}

export interface PaymentHistory {
  _id: string;
  subscriptionId: string;
  amount: number;
  currency: string;
  status: 'succeeded' | 'failed' | 'pending';
  date: Date;
  stripePaymentIntentId?: string;
}

export interface PaymentMethod {
  id: string;
  type: string;
  card: {
    brand: string;
    last4: string;
    exp_month: number;
    exp_year: number;
  };
  billing_details: {
    address: {
      city: string | null;
      country: string | null;
      line1: string | null;
      line2: string | null;
      postal_code: string | null;
      state: string | null;
    };
    email: string | null;
    name: string | null;
    phone: string | null;
  };
  created: number;
  customer: string;
  isDefault?: boolean;
}

export interface CurrentSubscription {
  status: string;
  planId: string;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  isFree: boolean;
  trialEnd?: Date; // Added to support trial subscription end date
  customerDetails?: any; // Customer information from Stripe
}

class SubscriptionService {
  private static instance: SubscriptionService;
  // Removed local api instance

  private constructor() {
    // No need to register with serviceManager or initialize local axios
    console.log('SubscriptionService initialized (using shared AxiosService)');
  }

  // Removed initializeAxios method

  // Keep retry logic, but it will now use the shared 'api' instance
  private async retryWithBackoff<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000,
    allowRetry: boolean = true
  ): Promise<T> {
    let retries = 0;
    while (true) {
      try {
        return await operation();
      } catch (error) {
        if (allowRetry && error instanceof AxiosError && error.response?.status === 429 && retries < maxRetries) {
          const delay = baseDelay * Math.pow(2, retries);
          console.log(`Rate limited. Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          retries++;
          continue;
        }
        throw error;
      }
    }
  }

  private handleError(error: any): Error {
    if (error.message === 'Network request failed') {
      return new Error('Network error: Unable to connect to the server. Please check your connection and verify the server is running.');
    }
    
    if (error instanceof AxiosError) {
      if (error.response?.status === 401) {
        // Handle unauthorized error - Token deletion is handled by AuthService/AxiosService now
        // SecureStore.deleteItemAsync(TOKEN_KEY).catch(console.error); // Removed this line
        return new Error('Session expired. Please log in again.');
      }
      
      if (error.response?.data?.message) {
        return new Error(error.response.data.message);
      }
    }
    
    if (error.message) {
      return new Error(error.message);
    }
    
    return new Error('An unexpected error occurred');
  }

  static getInstance(): SubscriptionService {
    if (!SubscriptionService.instance) {
      SubscriptionService.instance = new SubscriptionService();
    }
    return SubscriptionService.instance;
  }

  // Removed updateToken method

  // Note: creatorId seems unused in the original API call, keeping signature for now
  async getCreatorPlans(creatorId: string): Promise<SubscriptionPlan[]> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      // Use the shared 'api' instance
      // Construct the full URL relative to the base API URL managed by AxiosService
      const url = '/subscriptions/plans'; // Assuming '/subscriptions' is the correct prefix
      console.log(`SubscriptionService: Fetching plans from ${url}`);
      return await this.retryWithBackoff(async () => {
        const response = await api.get(url);
        return response.data;
      });
    } catch (error) {
      console.error('Failed to get subscription plans:', error);
      throw this.handleError(error);
    }
  }

  async subscribe(creatorId: string, planId: string): Promise<Subscription> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = '/subscriptions/subscribe';
      // Don't retry payment operations
      return await this.retryWithBackoff(async () => {
        const response = await api.post(url, {
          creatorId,
          planId
        });
        return response.data;
      }, 3, 1000, false);
    } catch (error) {
      console.error('Failed to subscribe:', error);
      throw this.handleError(error);
    }
  }

  async cancelSubscriptionById(subscriptionId: string): Promise<void> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = `/subscriptions/${subscriptionId}/cancel`;
      // Don't retry cancellation operations
      await this.retryWithBackoff(async () => {
        await api.post(url);
      }, 3, 1000, false);
    } catch (error) {
      console.error('Failed to cancel subscription:', error);
      throw this.handleError(error);
    }
  }

  async getActiveSubscriptions(): Promise<Subscription[]> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = '/subscriptions/active';
      return await this.retryWithBackoff(async () => {
        const response = await api.get(url);
        return response.data;
      });
    } catch (error) {
      console.error('Failed to get active subscriptions:', error);
      throw this.handleError(error);
    }
  }

  async getSubscriptionDetails(subscriptionId: string): Promise<Subscription> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = `/subscriptions/${subscriptionId}`;
      return await this.retryWithBackoff(async () => {
        const response = await api.get(url);
        return response.data;
      });
    } catch (error) {
      console.error('Failed to get subscription details:', error);
      throw this.handleError(error);
    }
  }

  async updateAutoRenewal(subscriptionId: string, autoRenew: boolean): Promise<void> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = `/subscriptions/${subscriptionId}/auto-renew`;
      // Don't retry auto-renewal updates
      await this.retryWithBackoff(async () => {
        await api.put(url, {
          autoRenew
        });
      }, 3, 1000, false);
    } catch (error) {
      console.error('Failed to update auto-renewal:', error);
      throw this.handleError(error);
    }
  }

  async getPaymentHistory(subscriptionId: string): Promise<PaymentHistory[]> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = `/subscriptions/${subscriptionId}/payments`;
      return await this.retryWithBackoff(async () => {
        const response = await api.get(url);
        return response.data;
      });
    } catch (error) {
      console.error('Failed to get payment history:', error);
      throw this.handleError(error);
    }
  }

  async isSubscribedToCreator(creatorId: string): Promise<boolean> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = `/subscriptions/check/${creatorId}`;
      return await this.retryWithBackoff(async () => {
        const response = await api.get(url);
        return response.data.isSubscribed;
      });
    } catch (error) {
      console.error('Failed to check subscription status:', error);
      throw this.handleError(error);
    }
  }

  // Payment methods
  async getPaymentMethods(): Promise<PaymentMethod[]> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = '/subscriptions/payment-methods';
      return await this.retryWithBackoff(async () => {
        const response = await api.get(url);
        return response.data;
      });
    } catch (error) {
      console.error('Failed to get payment methods:', error);
      throw this.handleError(error);
    }
  }

  async addPaymentMethod(paymentMethodId: string): Promise<void> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = '/subscriptions/payment-methods';
      // Don't retry payment operations
      await this.retryWithBackoff(async () => {
        await api.post(url, { paymentMethodId });
      }, 3, 1000, false);
    } catch (error) {
      console.error('Failed to add payment method:', error);
      throw this.handleError(error);
    }
  }

  async setDefaultPaymentMethod(paymentMethodId: string): Promise<void> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = '/subscriptions/payment-methods/default';
      // Don't retry payment operations
      await this.retryWithBackoff(async () => {
        await api.post(url, { paymentMethodId });
      }, 3, 1000, false);
    } catch (error) {
      console.error('Failed to set default payment method:', error);
      throw this.handleError(error);
    }
  }

  async removePaymentMethod(paymentMethodId: string): Promise<void> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = `/subscriptions/payment-methods/${paymentMethodId}`;
      // Don't retry payment operations
      await this.retryWithBackoff(async () => {
        await api.delete(url);
      }, 3, 1000, false);
    } catch (error) {
      console.error('Failed to remove payment method:', error);
      throw this.handleError(error);
    }
  }

  // Subscription management
  async getCurrentSubscription(): Promise<CurrentSubscription | null> {
    try {
      console.log('SubscriptionService: Getting current subscription');
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        console.warn('SubscriptionService: Network not connected');
        throw new Error('Network error: Please check your internet connection');
      }

      const url = '/subscriptions/current';
      return await this.retryWithBackoff(async () => {
        console.log(`SubscriptionService: Sending API request to ${url}`);
        const response = await api.get(url);
        console.log('SubscriptionService: Received response:', response.data);
        return response.data;
      });
    } catch (error) {
      console.error('Failed to get current subscription:', error);
      // Return null instead of throwing error to prevent the UI from crashing
      return null;
    }
  }

  async cancelSubscription(): Promise<{ cancelAtPeriodEnd: boolean; currentPeriodEnd: Date }> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = '/subscriptions/cancel';
      // Don't retry cancellation operations
      return await this.retryWithBackoff(async () => {
        const response = await api.post(url);
        return {
          cancelAtPeriodEnd: response.data.cancelAtPeriodEnd,
          currentPeriodEnd: new Date(response.data.currentPeriodEnd)
        };
      }, 3, 1000, false);
    } catch (error) {
      console.error('Failed to cancel subscription:', error);
      throw this.handleError(error);
    }
  }

  async resumeSubscription(): Promise<{ cancelAtPeriodEnd: boolean }> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = '/subscriptions/resume';
      // Don't retry resume operations
      return await this.retryWithBackoff(async () => {
        const response = await api.post(url);
        return {
          cancelAtPeriodEnd: response.data.cancelAtPeriodEnd
        };
      }, 3, 1000, false);
    } catch (error) {
      console.error('Failed to resume subscription:', error);
      throw this.handleError(error);
    }
  }

  // Get Stripe billing portal URL to view receipts
  async getBillingPortalSession(viewType: 'payment_history' | 'activity' = 'payment_history'): Promise<{ hasPaymentHistory: boolean; url?: string; message?: string }> {
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('Network error: Please check your internet connection');
      }

      const url = `/subscriptions/billing-portal?format=json&view=${viewType}`;
      return await this.retryWithBackoff(async () => {
        const response = await api.get(url);

        // If we get a 200 response with hasPaymentHistory: false, we return that info
        if (response.data && response.data.hasPaymentHistory === false) {
          return {
            hasPaymentHistory: false,
            message: response.data.message || 'No payment history found'
          };
        }
        
        // Otherwise, return the portal URL
        return {
          hasPaymentHistory: true,
          url: response.data.url
        };
      });
    } catch (error) {
      console.error('Failed to get billing portal session:', error);
      return {
        hasPaymentHistory: false,
        message: error instanceof Error ? error.message : 'Failed to get payment history'
      };
    }
  }
}

export default SubscriptionService.getInstance();

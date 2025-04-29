import React, { useState, useRef, useEffect } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  TouchableOpacity,
  ActivityIndicator,
  BackHandler,
  Text as RNText,
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { WebView } from 'react-native-webview';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import {
  SettingsStackParamList,
  SettingsStackNavigationProp,
} from '../../types/navigation';
import { useTheme } from '../../context/ThemeContext';
import subscriptionService from '../../services/subscriptionService';

type StripeReceiptsRouteProp = RouteProp<
  SettingsStackParamList,
  'StripeReceipts'
>;

const StripeReceiptsWebView = () => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const webViewRef = useRef<WebView>(null);
  const navigation =
    useNavigation<SettingsStackNavigationProp<'StripeReceipts'>>();
  const route = useRoute<StripeReceiptsRouteProp>();
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [webViewUrl, setWebViewUrl] = useState<string | null>(null);
  const [hasPaymentHistory, setHasPaymentHistory] = useState<boolean | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Get payment history and portal URL
  useEffect(() => {
    const getSessionData = async () => {
      try {
        setIsLoading(true);

        // Get the viewType from route params (payment_history or activity)
        const viewType = route.params?.viewType || 'payment_history';

        // Use the subscription service to get billing portal status
        const portalSession =
          await subscriptionService.getBillingPortalSession(viewType);

        if (portalSession.hasPaymentHistory && portalSession.url) {
          setHasPaymentHistory(true);
          setWebViewUrl(portalSession.url);
        } else {
          setHasPaymentHistory(false);
          setErrorMessage(portalSession.message || 'No payment history found');
        }
      } catch (error) {
        console.error('Failed to get payment history:', error);
        setHasPaymentHistory(false);
        setErrorMessage('Unable to retrieve payment history');
      } finally {
        setIsLoading(false);
      }
    };

    getSessionData();

    // Handle back button on Android
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (webViewRef.current) {
          webViewRef.current.goBack();
          return true;
        }
        return false;
      }
    );

    return () => backHandler.remove();
  }, [navigation]);

  // Handle WebView navigation state changes
  const handleNavigationStateChange = (navState: any) => {
    // You can add logic here to handle specific URLs or states
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2196F3" />
        </View>
      );
    }

    if (!hasPaymentHistory) {
      return (
        <View style={styles.noHistoryContainer}>
          <Icon
            name="receipt-outline"
            type="material-community"
            size={64}
            color={isDark ? '#666' : '#999'}
          />
          <Text
            style={[
              styles.noHistoryText,
              { color: isDark ? '#F4F4F5' : '#262626' },
            ]}
          >
            {errorMessage || 'No payment history found'}
          </Text>
          <RNText
            style={[
              styles.noHistorySubtext,
              { color: isDark ? '#A3A3A3' : '#666666' },
            ]}
          >
            Your payment history will appear here after you've made a purchase
          </RNText>
          <TouchableOpacity
            style={[
              styles.backToSubscriptionsButton,
              { backgroundColor: isDark ? '#333333' : '#ECECEC' },
            ]}
            onPress={() => navigation.goBack()}
          >
            <Text style={{ color: isDark ? '#F4F4F5' : '#262626' }}>
              Back to Subscription
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <WebView
        ref={webViewRef}
        source={{ uri: webViewUrl || '' }}
        style={styles.webView}
        onNavigationStateChange={handleNavigationStateChange}
        onLoadStart={() => setIsLoading(true)}
        onLoadEnd={() => setIsLoading(false)}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2196F3" />
          </View>
        )}
      />
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: isDark ? '#000000' : '#f5f5f5' }}>
      <SafeAreaView style={{ flex: 0 }} />
      <SafeAreaView
        style={{ flex: 1, backgroundColor: isDark ? '#000000' : '#f5f5f5' }}
      >
        <View style={styles.headerContainer}>
          <View style={styles.headerLeft}>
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
              Payment History
            </Text>
          </View>
        </View>

        {renderContent()}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: 8,
  },
  headerText: {
    fontSize: 18,
    fontFamily: 'Roobert-Medium',
    color: 'black',
  },
  webView: {
    flex: 1,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  noHistoryContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  noHistoryText: {
    fontSize: 18,
    fontFamily: 'Roobert-Medium',
    marginTop: 20,
    textAlign: 'center',
  },
  noHistorySubtext: {
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 30,
  },
  backToSubscriptionsButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginTop: 20,
  },
});

export default StripeReceiptsWebView;

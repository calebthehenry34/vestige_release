import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Icon } from "@rneui/themed";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router"; // <-- Add import
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Animated,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { showMessage } from "react-native-flash-message";
import { useTheme } from "../../context/ThemeContext";
import subscriptionService, {
  CurrentSubscription,
  SubscriptionPlan,
} from "../../services/subscriptionService";
import { SettingsStackNavigationProp } from "../../types/navigation";

// Update this refresh interval (in milliseconds) based on your app's needs
const AUTO_REFRESH_INTERVAL = 60000; // 1 minute

const SubscriptionScreen = () => {
  // Correctly use isDarkMode from the context
  const { isDarkMode } = useTheme();
  const isDark = isDarkMode; // Assign the boolean directly
  const navigation =
    useNavigation<SettingsStackNavigationProp<"Subscription">>();
  const router = useRouter(); // <-- Get router instance

  // State management
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [currentSubscription, setCurrentSubscription] =
    useState<CurrentSubscription | null>(null);

  // Auto-refresh timer reference
  const refreshTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  // Initial data loading
  useEffect(() => {
    console.log("SubscriptionScreen mounted, loading data...");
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
      console.log(
        "SubscriptionScreen: Loading subscription data, silent:",
        silent
      );

      if (!silent) {
        setLoading(true);
      } else if (refreshing) {
        // Don't run silent refresh if manual refresh is in progress
        return;
      }

      // Load subscription plans
      console.log("SubscriptionScreen: Fetching creator plans...");
      const plansResponse = await subscriptionService.getCreatorPlans("system");
      console.log(
        "SubscriptionScreen: Received plans:",
        plansResponse ? plansResponse.length : 0
      );
      setPlans(plansResponse || []);

      // Load current subscription
      console.log("SubscriptionScreen: Fetching current subscription...");
      const currentSub = await subscriptionService.getCurrentSubscription();
      console.log("SubscriptionScreen: Received subscription:", currentSub);
      setCurrentSubscription(currentSub);
    } catch (error) {
      console.error("SubscriptionScreen: Error loading data:", error);
      if (!silent) {
        showMessage({
          message: "Error loading subscription data",
          description:
            error instanceof Error ? error.message : "Please try again later",
          type: "danger",
          duration: 4000,
        });
      }
    } finally {
      if (!silent) {
        console.log(
          "SubscriptionScreen: Finished loading, setting loading=false"
        );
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
    if (Platform.OS === "ios") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  /**
   * Navigate to upgrade subscription screen (platform-specific)
   */
  const handleUpgradeSubscription = () => {
    if (Platform.OS === "web") {
      // Use Expo Router for web navigation
      // Assuming the route will be created at app/(app)/settings/subscription-upgrade.tsx
      router.push("/(app)/(stacks)/(main)/(settings)/subscription-upgrade");
    } else {
      router.push("/(app)/(stacks)/(main)/(settings)/subscription-upgrade");
    }
  };

  // Import usePulseAnimation from Skeleton component
  const usePulseAnimation = () => {
    const pulseAnim = new Animated.Value(0.3);

    useEffect(() => {
      const pulse = Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]);

      Animated.loop(pulse).start();

      return () => {
        pulseAnim.stopAnimation();
      };
    }, []);

    return pulseAnim;
  };

  // Skeleton loader for subscription screen
  const SubscriptionSkeleton = () => {
    // Correctly use isDarkMode from the context
    const { isDarkMode: skeletonIsDarkMode } = useTheme();
    const isDark = skeletonIsDarkMode; // Assign the boolean directly

    interface SkeletonBlockProps {
      width: number | `${number}%`;
      height: number;
      borderRadius: number;
      marginBottom: number;
      marginTop?: number;
      style?: any;
    }

    const SkeletonBlock = ({
      width,
      height,
      borderRadius,
      marginBottom,
      marginTop = 0,
      style = {},
    }: SkeletonBlockProps) => (
      <Animated.View
        style={[
          {
            width: typeof width === "number" ? width : width,
            height,
            borderRadius,
            marginBottom,
            marginTop,
            backgroundColor: isDark ? "#262626" : "#E5E5E5",
            opacity: usePulseAnimation(),
          },
          style,
        ]}
      />
    );

    return (
      <SafeAreaView
        style={[
          styles.container,
          { backgroundColor: isDark ? "#000000" : "#f5f5f5" },
        ]}
      >
        <View style={styles.headerContainer}>
          <View style={styles.headerLeft}>
            <TouchableOpacity style={styles.backButton}>
              <SkeletonBlock
                width={24}
                height={24}
                borderRadius={12}
                marginBottom={0}
              />
            </TouchableOpacity>
            <SkeletonBlock
              width={120}
              height={18}
              borderRadius={4}
              marginBottom={0}
            />
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16 }}>
          {/* Subscription Card Skeleton */}
          <View
            style={[
              styles.currentPlan,
              { backgroundColor: isDark ? "#2a2a2a" : "#fff" },
            ]}
          >
            {/* Card Header */}
            <View style={styles.currentPlanHeader}>
              <SkeletonBlock
                width={24}
                height={24}
                borderRadius={12}
                marginBottom={0}
              />
              <View style={{ marginLeft: 12 }}>
                <SkeletonBlock
                  width={120}
                  height={16}
                  borderRadius={4}
                  marginBottom={8}
                />
                <SkeletonBlock
                  width={160}
                  height={14}
                  borderRadius={4}
                  marginBottom={0}
                />
              </View>
            </View>

            {/* Subscription Details */}
            <View style={styles.subscriptionDetailsContainer}>
              {[1, 2].map((_, index) => (
                <View key={index} style={styles.subscriptionDetailRow}>
                  <SkeletonBlock
                    width={18}
                    height={18}
                    borderRadius={9}
                    marginBottom={0}
                  />
                  <SkeletonBlock
                    width={index % 2 === 0 ? 180 : 150}
                    height={14}
                    borderRadius={4}
                    marginBottom={0}
                    style={{ marginLeft: 12 }}
                  />
                </View>
              ))}

              {/* Section Headers */}
              <SkeletonBlock
                width={140}
                height={16}
                borderRadius={4}
                marginBottom={16}
                marginTop={20}
              />

              {/* Customer Details */}
              {[1, 2, 3].map((_, index) => (
                <View
                  key={`customer-${index}`}
                  style={styles.subscriptionDetailRow}
                >
                  <SkeletonBlock
                    width={18}
                    height={18}
                    borderRadius={9}
                    marginBottom={0}
                  />
                  <SkeletonBlock
                    width={index % 2 === 0 ? 200 : 170}
                    height={14}
                    borderRadius={4}
                    marginBottom={0}
                    style={{ marginLeft: 12 }}
                  />
                </View>
              ))}

              {/* Billing Details */}
              <SkeletonBlock
                width={140}
                height={16}
                borderRadius={4}
                marginBottom={16}
                marginTop={20}
              />

              {[1, 2, 3].map((_, index) => (
                <View
                  key={`billing-${index}`}
                  style={styles.subscriptionDetailRow}
                >
                  <SkeletonBlock
                    width={18}
                    height={18}
                    borderRadius={9}
                    marginBottom={0}
                  />
                  <SkeletonBlock
                    width={index % 2 === 0 ? 190 : 160}
                    height={14}
                    borderRadius={4}
                    marginBottom={0}
                    style={{ marginLeft: 12 }}
                  />
                </View>
              ))}
            </View>

            {/* Payment History Button */}
            <View style={[styles.billingOption, { marginBottom: 16 }]}>
              <View style={styles.billingOptionRow}>
                <SkeletonBlock
                  width={18}
                  height={18}
                  borderRadius={9}
                  marginBottom={0}
                />
                <SkeletonBlock
                  width={140}
                  height={14}
                  borderRadius={4}
                  marginBottom={0}
                  style={{ marginLeft: 12 }}
                />
                <SkeletonBlock
                  width={18}
                  height={18}
                  borderRadius={9}
                  marginBottom={0}
                  style={{ marginLeft: "auto" }}
                />
              </View>
            </View>

            {/* Action Buttons */}
            <SkeletonBlock
              width="100%"
              height={48}
              borderRadius={8}
              marginBottom={12}
            />
            <SkeletonBlock
              width="100%"
              height={48}
              borderRadius={8}
              marginBottom={0}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  };

  if (loading) {
    return <SubscriptionSkeleton />;
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const renderCurrentSubscription = () => {
    console.log("SubscriptionScreen: Rendering subscription, data:", {
      hasSubscription: !!currentSubscription,
      planCount: plans.length,
    });

    // If no subscription data, show placeholder
    if (!currentSubscription) {
      return (
        <View style={styles.currentPlan}>
          <View style={styles.currentPlanHeader}>
            <Icon
              name="information-outline"
              type="material-community"
              size={24}
              color="#2196F3"
              style={styles.currentPlanIcon}
            />
            <View>
              <Text style={styles.currentPlanTitle}>
                No Active Subscription
              </Text>
              <Text style={styles.currentPlanStatus}>
                Choose a plan to get started
              </Text>
            </View>
          </View>

          <View style={styles.subscriptionDetailsContainer}>
            <Text
              style={[
                styles.subscriptionDetailText,
                { color: isDark ? "#F4F4F5" : "#262626", textAlign: "center" },
              ]}
            >
              You don't have an active subscription. Select "Upgrade Plan" below
              to view available plans.
            </Text>
          </View>

          {/* Upgrade Plan Button */}
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleUpgradeSubscription}
          >
            <Text style={styles.actionButtonText}>Upgrade Plan</Text>
          </TouchableOpacity>
        </View>
      );
    }

    const currentPlan = plans.find((p) => p._id === currentSubscription.planId);

    // If no matching plan found, show basic information
    if (!currentPlan) {
      console.log(
        "SubscriptionScreen: No matching plan found for ID:",
        currentSubscription.planId
      );
      return (
        <View style={styles.currentPlan}>
          <View style={styles.currentPlanHeader}>
            <Icon
              name="star-circle"
              type="material-community"
              size={24}
              color="#2196F3"
              style={styles.currentPlanIcon}
            />
            <View>
              <Text style={styles.currentPlanTitle}>Current Subscription</Text>
              <Text style={styles.currentPlanStatus}>
                {currentSubscription.status === "active"
                  ? "Active"
                  : currentSubscription.status}
              </Text>
            </View>
          </View>

          <View style={styles.subscriptionDetailsContainer}>
            <Text
              style={[
                styles.subscriptionDetailText,
                { color: isDark ? "#F4F4F5" : "#262626" },
              ]}
            >
              Subscription ID: {currentSubscription.planId || "Unknown"}
            </Text>

            {currentSubscription.currentPeriodEnd && (
              <Text
                style={[
                  styles.subscriptionDetailText,
                  { color: isDark ? "#F4F4F5" : "#262626", marginTop: 8 },
                ]}
              >
                Valid until:{" "}
                {formatDate(currentSubscription.currentPeriodEnd.toString())}
              </Text>
            )}
          </View>

          {/* Upgrade Plan Button */}
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleUpgradeSubscription}
          >
            <Text style={styles.actionButtonText}>Upgrade Plan</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // Determine subscription type
    const isBetaAccess = currentPlan.name.toLowerCase().includes("beta");
    const isActiveTrialPeriod =
      currentSubscription.status === "active" &&
      currentSubscription.trialEnd !== undefined &&
      new Date(currentSubscription.trialEnd) > new Date();

    const trialEnd =
      isActiveTrialPeriod && currentSubscription.trialEnd
        ? new Date(currentSubscription.trialEnd)
        : null;
    const billingDate = new Date(
      currentSubscription.currentPeriodEnd.toString()
    );
    const nextBillingAmount = (currentPlan.price / 100).toFixed(2);

    return (
      <View style={styles.currentPlan}>
        <View style={styles.currentPlanHeader}>
          <Icon
            name="star-circle"
            type="material-community"
            size={24}
            color="#2196F3"
            style={styles.currentPlanIcon}
          />
          <View>
            <Text style={styles.currentPlanTitle}>
              {isBetaAccess ? "Beta Access" : currentPlan.name}
            </Text>
            <Text style={styles.currentPlanStatus}>
              {
                isBetaAccess
                  ? "Active (Beta Program)"
                  : currentSubscription.status === "active"
                  ? currentSubscription.currentPeriodEnd
                    ? `Active until ${formatDate(
                        currentSubscription.currentPeriodEnd.toString()
                      )}`
                    : "Active (no expiration date)"
                  : currentSubscription.status === "canceled" &&
                    !currentSubscription.cancelAtPeriodEnd
                  ? "Canceled"
                  : "Active" // Default to showing "Active" to match Stripe data
              }
            </Text>

            {/* Beta access info moved directly under the Beta Program status */}
            {isBetaAccess && <Text style={[styles.betaAccessText]}></Text>}
          </View>
        </View>

        {/* Detailed subscription information */}
        <View style={styles.subscriptionDetailsContainer}>
          {/* We don't need a separate status row as this information is already displayed in the header */}
          {isActiveTrialPeriod && (
            <View style={styles.subscriptionDetailRow}>
              <Icon
                name="information"
                type="material-community"
                size={18}
                color="#FF9900"
              />
              <Text
                style={[styles.subscriptionDetailText, { color: "#FF9900" }]}
              >
                Trial period ends on {formatDate(trialEnd?.toString() || "")}
              </Text>
            </View>
          )}

          {/* Starting date - show for all plans */}
          <View style={styles.subscriptionDetailRow}>
            <Icon
              name="calendar-plus"
              type="material-community"
              size={18}
              color={isDark ? "#A3A3A3" : "#525252"}
            />
            <Text
              style={[
                styles.subscriptionDetailText,
                { color: isDark ? "#F4F4F5" : "#262626" },
              ]}
            >
              Started on {formatDate(new Date().toISOString())}
            </Text>
          </View>

          {/* Expiration date - show as forever for beta plans */}
          <View style={styles.subscriptionDetailRow}>
            <Icon
              name="calendar-end"
              type="material-community"
              size={18}
              color={isDark ? "#A3A3A3" : "#525252"}
            />
            <Text
              style={[
                styles.subscriptionDetailText,
                { color: isDark ? "#F4F4F5" : "#262626" },
              ]}
            >
              {isBetaAccess
                ? "Expires: Never"
                : currentSubscription.currentPeriodEnd
                ? `Expires: ${formatDate(
                    currentSubscription.currentPeriodEnd.toString()
                  )}`
                : "Expires: Never"}
            </Text>
          </View>

          {/* Customer Details Header */}
          {currentSubscription.customerDetails && (
            <>
              <Text style={styles.sectionHeader}>Customer Details</Text>

              {/* Customer ID */}
              {currentSubscription.customerDetails.id && (
                <View style={styles.subscriptionDetailRow}>
                  <Icon
                    name="identifier"
                    type="material-community"
                    size={18}
                    color={isDark ? "#A3A3A3" : "#525252"}
                  />
                  <Text
                    style={[
                      styles.subscriptionDetailText,
                      { color: isDark ? "#F4F4F5" : "#262626" },
                    ]}
                  >
                    Customer ID: {currentSubscription.customerDetails.id}
                  </Text>
                </View>
              )}

              {/* Name */}
              {currentSubscription.customerDetails.name && (
                <View style={styles.subscriptionDetailRow}>
                  <Icon
                    name="account"
                    type="material-community"
                    size={18}
                    color={isDark ? "#A3A3A3" : "#525252"}
                  />
                  <Text
                    style={[
                      styles.subscriptionDetailText,
                      { color: isDark ? "#F4F4F5" : "#262626" },
                    ]}
                  >
                    {currentSubscription.customerDetails.name}
                  </Text>
                </View>
              )}

              {/* Email */}
              {currentSubscription.customerDetails.email && (
                <View style={styles.subscriptionDetailRow}>
                  <Icon
                    name="email"
                    type="material-community"
                    size={18}
                    color={isDark ? "#A3A3A3" : "#525252"}
                  />
                  <Text
                    style={[
                      styles.subscriptionDetailText,
                      { color: isDark ? "#F4F4F5" : "#262626" },
                    ]}
                  >
                    {currentSubscription.customerDetails.email}
                  </Text>
                </View>
              )}

              {/* Phone */}
              {currentSubscription.customerDetails.phone && (
                <View style={styles.subscriptionDetailRow}>
                  <Icon
                    name="phone"
                    type="material-community"
                    size={18}
                    color={isDark ? "#A3A3A3" : "#525252"}
                  />
                  <Text
                    style={[
                      styles.subscriptionDetailText,
                      { color: isDark ? "#F4F4F5" : "#262626" },
                    ]}
                  >
                    {currentSubscription.customerDetails.phone}
                  </Text>
                </View>
              )}

              {/* Address */}
              {currentSubscription.customerDetails.address &&
                Object.values(currentSubscription.customerDetails.address).some(
                  (val) => val
                ) && (
                  <View style={styles.subscriptionDetailRow}>
                    <Icon
                      name="map-marker"
                      type="material-community"
                      size={18}
                      color={isDark ? "#A3A3A3" : "#525252"}
                    />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      {currentSubscription.customerDetails.address.line1 && (
                        <Text
                          style={{
                            color: isDark ? "#F4F4F5" : "#262626",
                            fontFamily: "Roobert-Regular",
                          }}
                        >
                          {currentSubscription.customerDetails.address.line1}
                        </Text>
                      )}
                      {currentSubscription.customerDetails.address.line2 && (
                        <Text
                          style={{
                            color: isDark ? "#F4F4F5" : "#262626",
                            fontFamily: "Roobert-Regular",
                          }}
                        >
                          {currentSubscription.customerDetails.address.line2}
                        </Text>
                      )}
                      {(currentSubscription.customerDetails.address.city ||
                        currentSubscription.customerDetails.address.state ||
                        currentSubscription.customerDetails.address
                          .postal_code) && (
                        <Text
                          style={{
                            color: isDark ? "#F4F4F5" : "#262626",
                            fontFamily: "Roobert-Regular",
                          }}
                        >
                          {[
                            currentSubscription.customerDetails.address.city,
                            currentSubscription.customerDetails.address.state,
                            currentSubscription.customerDetails.address
                              .postal_code,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </Text>
                      )}
                      {currentSubscription.customerDetails.address.country && (
                        <Text
                          style={{
                            color: isDark ? "#F4F4F5" : "#262626",
                            fontFamily: "Roobert-Regular",
                          }}
                        >
                          {currentSubscription.customerDetails.address.country}
                        </Text>
                      )}
                    </View>
                  </View>
                )}

              {/* Description */}
              {currentSubscription.customerDetails.description && (
                <View style={styles.subscriptionDetailRow}>
                  <Icon
                    name="text"
                    type="material-community"
                    size={18}
                    color={isDark ? "#A3A3A3" : "#525252"}
                  />
                  <Text
                    style={[
                      styles.subscriptionDetailText,
                      { color: isDark ? "#F4F4F5" : "#262626" },
                    ]}
                  >
                    {currentSubscription.customerDetails.description}
                  </Text>
                </View>
              )}

              {/* Created */}
              {currentSubscription.customerDetails.created && (
                <View style={styles.subscriptionDetailRow}>
                  <Icon
                    name="clock"
                    type="material-community"
                    size={18}
                    color={isDark ? "#A3A3A3" : "#525252"}
                  />
                  <Text
                    style={[
                      styles.subscriptionDetailText,
                      { color: isDark ? "#F4F4F5" : "#262626" },
                    ]}
                  >
                    Customer since:{" "}
                    {formatDate(
                      new Date(
                        currentSubscription.customerDetails.created * 1000
                      ).toISOString()
                    )}
                  </Text>
                </View>
              )}

              {/* Currency */}
              {currentSubscription.customerDetails.currency && (
                <View style={styles.subscriptionDetailRow}>
                  <Icon
                    name="currency-usd"
                    type="material-community"
                    size={18}
                    color={isDark ? "#A3A3A3" : "#525252"}
                  />
                  <Text
                    style={[
                      styles.subscriptionDetailText,
                      { color: isDark ? "#F4F4F5" : "#262626" },
                    ]}
                  >
                    Currency:{" "}
                    {currentSubscription.customerDetails.currency.toUpperCase()}
                  </Text>
                </View>
              )}

              {/* Invoice prefix */}
              {currentSubscription.customerDetails.invoice_prefix && (
                <View style={styles.subscriptionDetailRow}>
                  <Icon
                    name="file-document-outline"
                    type="material-community"
                    size={18}
                    color={isDark ? "#A3A3A3" : "#525252"}
                  />
                  <Text
                    style={[
                      styles.subscriptionDetailText,
                      { color: isDark ? "#F4F4F5" : "#262626" },
                    ]}
                  >
                    Invoice prefix:{" "}
                    {currentSubscription.customerDetails.invoice_prefix}
                  </Text>
                </View>
              )}

              {/* Tax exempt status */}
              {currentSubscription.customerDetails.tax_exempt && (
                <View style={styles.subscriptionDetailRow}>
                  <Icon
                    name="receipt"
                    type="material-community"
                    size={18}
                    color={isDark ? "#A3A3A3" : "#525252"}
                  />
                  <Text
                    style={[
                      styles.subscriptionDetailText,
                      { color: isDark ? "#F4F4F5" : "#262626" },
                    ]}
                  >
                    Tax status: {currentSubscription.customerDetails.tax_exempt}
                  </Text>
                </View>
              )}

              {/* Balance */}
              {currentSubscription.customerDetails.balance !== undefined && (
                <View style={styles.subscriptionDetailRow}>
                  <Icon
                    name="scale-balance"
                    type="material-community"
                    size={18}
                    color={isDark ? "#A3A3A3" : "#525252"}
                  />
                  <Text
                    style={[
                      styles.subscriptionDetailText,
                      { color: isDark ? "#F4F4F5" : "#262626" },
                    ]}
                  >
                    Balance:{" "}
                    {(
                      currentSubscription.customerDetails.balance / 100
                    ).toFixed(2)}{" "}
                    {currentSubscription.customerDetails.currency?.toUpperCase() ||
                      "USD"}
                  </Text>
                </View>
              )}

              {/* Delinquent */}
              {currentSubscription.customerDetails.delinquent !== undefined && (
                <View style={styles.subscriptionDetailRow}>
                  <Icon
                    name={
                      currentSubscription.customerDetails.delinquent
                        ? "alert-circle"
                        : "check-circle"
                    }
                    type="material-community"
                    size={18}
                    color={
                      currentSubscription.customerDetails.delinquent
                        ? "#EF4444"
                        : "#22C55E"
                    }
                  />
                  <Text
                    style={[
                      styles.subscriptionDetailText,
                      {
                        color: currentSubscription.customerDetails.delinquent
                          ? "#EF4444"
                          : isDark
                          ? "#F4F4F5"
                          : "#262626",
                      },
                    ]}
                  >
                    Account status:{" "}
                    {currentSubscription.customerDetails.delinquent
                      ? "Delinquent"
                      : "Good standing"}
                  </Text>
                </View>
              )}

              {/* Metadata */}
              {currentSubscription.customerDetails.metadata &&
                Object.keys(currentSubscription.customerDetails.metadata)
                  .length > 0 && (
                  <View style={{ marginTop: 12 }}>
                    <Text
                      style={[
                        styles.subscriptionDetailSubheader,
                        { color: isDark ? "#A1A1AA" : "#71717A" },
                      ]}
                    >
                      Custom Metadata
                    </Text>
                    {Object.entries(
                      currentSubscription.customerDetails.metadata
                    ).map(([key, value], index) => (
                      <View key={index} style={styles.subscriptionDetailRow}>
                        <Icon
                          name="information-outline"
                          type="material-community"
                          size={18}
                          color={isDark ? "#A3A3A3" : "#525252"}
                        />
                        <Text
                          style={[
                            styles.subscriptionDetailText,
                            { color: isDark ? "#F4F4F5" : "#262626" },
                          ]}
                        >
                          {key}: {String(value)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

              {/* Discount */}
              {currentSubscription.customerDetails.discount && (
                <View style={{ marginTop: 12 }}>
                  <Text
                    style={[
                      styles.subscriptionDetailSubheader,
                      { color: isDark ? "#A1A1AA" : "#71717A" },
                    ]}
                  >
                    Active Discount
                  </Text>
                  <View style={styles.subscriptionDetailRow}>
                    <Icon
                      name="tag"
                      type="material-community"
                      size={18}
                      color={isDark ? "#A3A3A3" : "#525252"}
                    />
                    <Text
                      style={[
                        styles.subscriptionDetailText,
                        { color: isDark ? "#F4F4F5" : "#262626" },
                      ]}
                    >
                      {currentSubscription.customerDetails.discount.coupon
                        ?.name || "Discount"}
                      {currentSubscription.customerDetails.discount.coupon
                        ?.percent_off &&
                        `: ${currentSubscription.customerDetails.discount.coupon.percent_off}% off`}
                      {currentSubscription.customerDetails.discount.coupon
                        ?.amount_off &&
                        `: ${(
                          currentSubscription.customerDetails.discount.coupon
                            .amount_off / 100
                        ).toFixed(2)} off`}
                    </Text>
                  </View>
                </View>
              )}

              {/* Display all other Stripe metadata fields */}
              {Object.entries(currentSubscription.customerDetails)
                .filter(
                  ([key]) =>
                    ![
                      "id",
                      "name",
                      "email",
                      "phone",
                      "address",
                      "description",
                      "created",
                      "currency",
                      "invoice_prefix",
                      "tax_exempt",
                      "balance",
                      "delinquent",
                      "metadata",
                      "discount",
                    ].includes(key)
                )
                .map(([key, value]) => {
                  // Skip rendering complex objects, arrays, or undefined/null values
                  if (
                    value === null ||
                    value === undefined ||
                    typeof value === "object" ||
                    Array.isArray(value)
                  ) {
                    return null;
                  }

                  return (
                    <View key={key} style={styles.subscriptionDetailRow}>
                      <Icon
                        name="information-outline"
                        type="material-community"
                        size={18}
                        color={isDark ? "#A3A3A3" : "#525252"}
                      />
                      <Text
                        style={[
                          styles.subscriptionDetailText,
                          { color: isDark ? "#F4F4F5" : "#262626" },
                        ]}
                      >
                        {key.replace(/_/g, " ")}: {String(value)}
                      </Text>
                    </View>
                  );
                })}
            </>
          )}

          {/* Payment Status Alert - For past due or outstanding bills */}
          {currentSubscription.status === "past_due" && (
            <View style={styles.alertContainer}>
              <Icon
                name="alert-circle"
                type="material-community"
                size={24}
                color="#f44336"
              />
              <View style={styles.alertTextContainer}>
                <Text style={styles.alertTitle}>Payment Past Due</Text>
                <Text style={styles.alertDescription}>
                  Your account has an outstanding balance. Please update your
                  payment method to avoid service interruption.
                </Text>
              </View>
            </View>
          )}

          {/* Billing Details Header */}
          <Text style={styles.sectionHeader}>Billing Details</Text>

          {/* Payment method */}
          <View style={styles.subscriptionDetailRow}>
            <Icon
              name="credit-card"
              type="material-community"
              size={18}
              color={isDark ? "#A3A3A3" : "#525252"}
            />
            <Text
              style={[
                styles.subscriptionDetailText,
                { color: isDark ? "#F4F4F5" : "#262626" },
              ]}
            >
              Payment method: Visa •••• 4242
            </Text>
          </View>

          {/* Current Billing Cycle */}
          {currentSubscription.status === "active" &&
            !currentSubscription.isFree && (
              <View style={styles.subscriptionDetailRow}>
                <Icon
                  name="calendar-range"
                  type="material-community"
                  size={18}
                  color={isDark ? "#A3A3A3" : "#525252"}
                />
                <Text
                  style={[
                    styles.subscriptionDetailText,
                    { color: isDark ? "#F4F4F5" : "#262626" },
                  ]}
                >
                  Current billing cycle:{" "}
                  {formatDate(
                    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toString()
                  )}{" "}
                  to {formatDate(billingDate.toString())}
                </Text>
              </View>
            )}

          {/* Last Payment */}
          {currentSubscription.status === "active" &&
            !currentSubscription.isFree && (
              <View style={styles.subscriptionDetailRow}>
                <Icon
                  name="receipt"
                  type="material-community"
                  size={18}
                  color={isDark ? "#A3A3A3" : "#525252"}
                />
                <Text
                  style={[
                    styles.subscriptionDetailText,
                    { color: isDark ? "#F4F4F5" : "#262626" },
                  ]}
                >
                  Last payment: ${nextBillingAmount} on{" "}
                  {formatDate(
                    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toString()
                  )}
                </Text>
              </View>
            )}

          {/* Next Payment */}
          {currentSubscription.status === "active" &&
            !currentSubscription.isFree && (
              <>
                <View style={styles.subscriptionDetailRow}>
                  <Icon
                    name="calendar-clock"
                    type="material-community"
                    size={18}
                    color={isDark ? "#A3A3A3" : "#525252"}
                  />
                  <Text
                    style={[
                      styles.subscriptionDetailText,
                      { color: isDark ? "#F4F4F5" : "#262626" },
                    ]}
                  >
                    Next billing date: {formatDate(billingDate.toString())}
                  </Text>
                </View>

                <View style={styles.subscriptionDetailRow}>
                  <Icon
                    name="cash"
                    type="material-community"
                    size={18}
                    color={isDark ? "#A3A3A3" : "#525252"}
                  />
                  <Text
                    style={[
                      styles.subscriptionDetailText,
                      { color: isDark ? "#F4F4F5" : "#262626" },
                    ]}
                  >
                    Next payment: ${nextBillingAmount} on{" "}
                    {formatDate(billingDate.toString())}
                  </Text>
                </View>
              </>
            )}

          {currentSubscription.cancelAtPeriodEnd && (
            <View style={styles.subscriptionDetailRow}>
              <Icon
                name="alert-circle"
                type="material-community"
                size={18}
                color="#EF4444"
              />
              <Text
                style={[styles.subscriptionDetailText, { color: "#EF4444" }]}
              >
                Your subscription will end on{" "}
                {formatDate(currentSubscription.currentPeriodEnd.toString())}.
                You'll have full access until then.
              </Text>
            </View>
          )}
        </View>

        {/* Payment History */}
        <TouchableOpacity
          style={[styles.billingOption, { marginBottom: 16 }]}
          onPress={() => {
            // Navigate to StripeReceipts screen with payment_history view
            navigation.navigate("StripeReceipts", {
              viewType: "payment_history",
            });
          }}
        >
          <View style={styles.billingOptionRow}>
            <Icon
              name="receipt"
              type="material-community"
              size={18}
              color={isDark ? "#F4F4F5" : "#262626"}
            />
            <Text style={styles.billingOptionText}>View Payment History</Text>
            <Icon
              name="chevron-right"
              type="material-community"
              size={18}
              color="#A3A3A3"
              style={{ marginLeft: "auto" }}
            />
          </View>
        </TouchableOpacity>

        {/* Upgrade Plan Button */}
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleUpgradeSubscription}
        >
          <Text style={styles.actionButtonText}>Upgrade Plan</Text>
        </TouchableOpacity>

        {/* Cancel Subscription Button */}
        <TouchableOpacity
          style={[styles.cancelButton, { marginTop: 12 }]}
          onPress={() => {
            // Confirmation alert before showing info message
            Alert.alert(
              "Cancel Subscription",
              "Are you sure you want to cancel your subscription? You'll continue to have access until the end of your current billing period.",
              [
                {
                  text: "No, Keep My Plan",
                  style: "cancel",
                },
                {
                  text: "Yes, Cancel",
                  style: "destructive",
                  onPress: () => {
                    // Show information about cancellation
                    showMessage({
                      message: "Cancel Subscription",
                      description:
                        "You can cancel your subscription through the Stripe Customer Portal",
                      type: "info",
                      duration: 5000,
                    });
                  },
                },
              ]
            );
          }}
        >
          <Text style={styles.cancelButtonText}>Cancel Subscription</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: isDark ? "#000000" : "#f5f5f5" },
      ]}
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
              color={isDark ? "white" : "black"}
            />
          </TouchableOpacity>
          <Text
            style={[styles.headerText, { color: isDark ? "white" : "black" }]}
          >
            Subscription
          </Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Wrapper View for Max Width on Web */}
      <View style={styles.contentWrapper}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: 100 }} // Add padding for the fixed upgrade button
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleManualRefresh}
              colors={["#4285F4"]}
              tintColor={isDark ? "white" : "#333"}
            />
          }
        >
          <View style={styles.content}>{renderCurrentSubscription()}</View>
        </ScrollView>
      </View>
      {/* End Wrapper View */}

      {/* No longer need the fixed upgrade button since it's in the subscription card */}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor: '#0c1f4c', // Background color set dynamically
    alignItems: "center", // Center the contentWrapper on web
  },
  contentWrapper: {
    flex: 1,
    width: "100%",
    ...(Platform.OS === "web" && {
      // Apply maxWidth only on web
      maxWidth: 900,
    }),
  },
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  alertContainer: {
    backgroundColor: "rgba(244, 67, 54, 0.1)",
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
    marginTop: 10,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  alertTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  alertTitle: {
    fontSize: 16,
    fontFamily: "Roobert-Medium",
    color: "#f44336",
    marginBottom: 4,
  },
  alertDescription: {
    fontSize: 14,
    fontFamily: "Roobert-Regular",
    color: "#f44336",
    opacity: 0.9,
  },
  backButton: {
    padding: 8,
  },
  headerText: {
    fontSize: 18,
    fontFamily: "Roobert-Medium",
    color: "white",
  },
  content: {
    padding: 16,
  },
  currentPlan: {
    backgroundColor: "#2a2a2a",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  currentPlanHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  currentPlanIcon: {
    marginRight: 12,
  },
  currentPlanTitle: {
    fontSize: 16,
    fontFamily: "Roobert-Medium",
    color: "#F4F4F5",
  },
  currentPlanStatus: {
    fontSize: 14,
    fontFamily: "Roobert-Regular",
    color: "#A3A3A3",
    marginTop: 4,
  },
  subscriptionDetailsContainer: {
    marginTop: 16,
    marginBottom: 16,
    borderTopWidth: 1,
    borderTopColor: "#333",
    paddingTop: 16,
  },
  subscriptionDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  subscriptionDetailText: {
    fontSize: 14,
    fontFamily: "Roobert-Regular",
    marginLeft: 12,
    flex: 1,
  },
  actionButton: {
    backgroundColor: "#2196F3",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 12,
  },
  actionButtonText: {
    fontSize: 14,
    fontFamily: "Roobert-Medium",
    color: "#FFFFFF",
  },
  freeTrialInfoContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(33, 150, 243, 0.1)",
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  freeTrialIcon: {
    marginRight: 12,
  },
  freeTrialText: {
    fontSize: 14,
    fontFamily: "Roobert-Regular",
    color: "#FFFFFF",
    flex: 1,
  },
  billingOption: {
    marginTop: 4,
    marginBottom: 8,
    borderRadius: 8,
    backgroundColor: "#1f1f1f",
    overflow: "hidden",
  },
  billingOptionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  billingOptionText: {
    fontSize: 14,
    fontFamily: "Roobert-Regular",
    color: "#F4F4F5",
    marginLeft: 12,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  fixedButtonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    borderTopWidth: 1,
    borderTopColor: "#333",
  },
  betaAccessText: {
    fontSize: 12,
    fontFamily: "Roobert-Regular",
    color: "#4CAF50",
    marginTop: 4,
  },
  sectionHeader: {
    fontSize: 16,
    fontFamily: "Roobert-Medium",
    color: "#2196F3",
    marginTop: 20,
    marginBottom: 16,
  },
  subscriptionDetailSubheader: {
    fontSize: 14,
    fontFamily: "Roobert-Medium",
    marginBottom: 12,
  },
  cancelButton: {
    backgroundColor: "#333333",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#444444",
  },
  cancelButtonText: {
    fontSize: 14,
    fontFamily: "Roobert-Medium",
    color: "#FF6B6B",
  },
});

export default SubscriptionScreen;

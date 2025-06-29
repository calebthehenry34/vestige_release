import LoadingSpinner from "@/src/components/Common/LoadingSpinner.native";
import { Icon } from "@rneui/themed";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Clipboard,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { showMessage } from "react-native-flash-message";
import { useTheme } from "../../context/ThemeContext";
import settingsService from "../../services/settingsService";

interface AffiliateStats {
  referrals: number;
  earnings: number;
  pendingPayouts: number;
  totalPaid: number;
  conversionRate: number;
  affiliateLink: string;
}

const AffiliateScreen = () => {
  const { themeMode } = useTheme();
  const isDark = themeMode === "dark";
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [stats, setStats] = useState<AffiliateStats | null>(null);

  useEffect(() => {
    loadAffiliateStats();
  }, []);

  const loadAffiliateStats = async () => {
    try {
      const response = await settingsService.getAffiliateStats();
      setStats(response);
    } catch (error) {
      showMessage({
        message: "Error loading affiliate stats",
        type: "danger",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateLink = async () => {
    try {
      setGenerating(true);
      const response = await settingsService.generateAffiliateLink();
      setStats((prevStats) =>
        prevStats
          ? {
              ...prevStats,
              affiliateLink: response.link,
            }
          : null
      );
      showMessage({
        message: "New affiliate link generated",
        type: "success",
      });
    } catch (error) {
      showMessage({
        message: "Failed to generate affiliate link",
        type: "danger",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyLink = () => {
    if (stats?.affiliateLink) {
      Clipboard.setString(stats.affiliateLink);
      showMessage({
        message: "Link copied to clipboard",
        type: "success",
      });
    }
  };

  const handleShare = async () => {
    if (stats?.affiliateLink) {
      try {
        await Share.share({
          message: `Join me on Vestige using my referral link: ${stats.affiliateLink}`,
        });
      } catch (error) {
        showMessage({
          message: "Error sharing link",
          type: "danger",
        });
      }
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? "#121212" : "#FFFFFF",
    },
    header: {
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? "#262626" : "#E5E5E5",
    },
    headerText: {
      fontSize: 16,
      fontFamily: "Roobert-Medium",
      color: isDark ? "#F4F4F5" : "#262626",
    },
    description: {
      fontSize: 14,
      fontFamily: "Roobert-Regular",
      color: isDark ? "#A3A3A3" : "#525252",
      marginTop: 8,
    },
    content: {
      padding: 16,
    },
    statsContainer: {
      flexDirection: "row",
      flexWrap: "wrap",
      marginBottom: 24,
    },
    statCard: {
      width: "48%",
      backgroundColor: isDark ? "#2a2a2a" : "#F4F4F5",
      borderRadius: 8,
      padding: 16,
      marginBottom: 16,
      marginRight: "4%",
    },
    statCard_even: {
      marginRight: 0,
    },
    statValue: {
      fontSize: 20,
      fontFamily: "Roobert-Medium",
      color: "#2196F3",
    },
    statLabel: {
      fontSize: 14,
      fontFamily: "Roobert-Regular",
      color: isDark ? "#A3A3A3" : "#525252",
      marginTop: 4,
    },
    linkSection: {
      backgroundColor: isDark ? "#2a2a2a" : "#F4F4F5",
      borderRadius: 8,
      padding: 16,
      marginBottom: 24,
    },
    linkHeader: {
      fontSize: 16,
      fontFamily: "Roobert-Medium",
      color: isDark ? "#F4F4F5" : "#262626",
      marginBottom: 12,
    },
    linkContainer: {
      backgroundColor: isDark ? "#1a1a1a" : "#FFFFFF",
      borderRadius: 8,
      padding: 12,
      marginBottom: 16,
    },
    linkText: {
      fontSize: 14,
      fontFamily: "Roobert-Regular",
      color: isDark ? "#F4F4F5" : "#262626",
    },
    actionButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "#2196F3",
      padding: 16,
      borderRadius: 8,
      marginBottom: 12,
    },
    actionButtonText: {
      fontSize: 14,
      fontFamily: "Roobert-Medium",
      color: "#FFFFFF",
      marginLeft: 8,
    },
    secondaryButton: {
      backgroundColor: isDark ? "#2a2a2a" : "#F4F4F5",
    },
    secondaryButtonText: {
      color: isDark ? "#F4F4F5" : "#262626",
    },
  });

  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Affiliate Program</Text>
        <Text style={styles.description}>
          Earn rewards by referring new users to Vestige
        </Text>
      </View>

      <View style={styles.content}>
        {stats && (
          <>
            <View style={styles.statsContainer}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{stats.referrals}</Text>
                <Text style={styles.statLabel}>Total Referrals</Text>
              </View>

              <View style={[styles.statCard, styles.statCard_even]}>
                <Text style={styles.statValue}>
                  {formatCurrency(stats.earnings)}
                </Text>
                <Text style={styles.statLabel}>Total Earnings</Text>
              </View>

              <View style={styles.statCard}>
                <Text style={styles.statValue}>
                  {formatCurrency(stats.pendingPayouts)}
                </Text>
                <Text style={styles.statLabel}>Pending Payouts</Text>
              </View>

              <View style={[styles.statCard, styles.statCard_even]}>
                <Text style={styles.statValue}>
                  {formatPercentage(stats.conversionRate)}
                </Text>
                <Text style={styles.statLabel}>Conversion Rate</Text>
              </View>
            </View>

            <View style={styles.linkSection}>
              <Text style={styles.linkHeader}>Your Affiliate Link</Text>

              {stats.affiliateLink ? (
                <>
                  <View style={styles.linkContainer}>
                    <Text style={styles.linkText} numberOfLines={1}>
                      {stats.affiliateLink}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.actionButton, styles.secondaryButton]}
                    onPress={handleCopyLink}
                  >
                    <Icon
                      name="content-copy"
                      type="material-community"
                      size={20}
                      color={isDark ? "#F4F4F5" : "#262626"}
                    />
                    <Text
                      style={[
                        styles.actionButtonText,
                        styles.secondaryButtonText,
                      ]}
                    >
                      Copy Link
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={handleShare}
                  >
                    <Icon
                      name="share-variant"
                      type="material-community"
                      size={20}
                      color="#FFFFFF"
                    />
                    <Text style={styles.actionButtonText}>Share Link</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={handleGenerateLink}
                  disabled={generating}
                >
                  {generating ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Icon
                        name="link-plus"
                        type="material-community"
                        size={20}
                        color="#FFFFFF"
                      />
                      <Text style={styles.actionButtonText}>Generate Link</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
};

export default AffiliateScreen;

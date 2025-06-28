import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Modal,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import adminService from '../../services/adminService';
import { useSystemStatus } from '../../contexts/SystemStatusContext';
import EncryptionStatusCard from './EncryptionStatusCard';

// Types for health check data
interface HealthCheckResult {
  system: string;
  status: 'up' | 'down' | 'degraded' | 'unknown';
  details: string;
  lastChecked: string;
}

interface HealthCheckHistoryItem {
  timestamp: string;
  overallStatus: string;
  results: Record<string, HealthCheckResult>;
}

interface HealthMetric {
  name: string;
  value: string | number;
  trend: 'up' | 'down' | 'neutral';
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

// Props definition
interface HealthCheckDashboardProps {
  colors: {
    text: string;
    background: string;
    card: string;
    border: string;
    primary: string;
    secondary: string;
    success: string;
    warning: string;
    danger: string;
    info: string;
  };
  showDetailedView?: boolean;
}

const HealthCheckDashboard: React.FC<HealthCheckDashboardProps> = ({
  colors,
  showDetailedView = true,
}) => {
  // State
  // const [healthHistory, setHealthHistory] = useState<HealthCheckHistoryItem[]>(
  //   []
  // );
  const [latestCheck, setLatestCheck] = useState<HealthCheckResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isRunningCheck, setIsRunningCheck] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [healthMetrics, setHealthMetrics] = useState<HealthMetric[]>([]);
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [selectedSystem, setSelectedSystem] =
    useState<HealthCheckResult | null>(null);

  // Encryption system specific state
  const [encryptionStatus, setEncryptionStatus] = useState<{
    status: 'up' | 'down' | 'degraded' | 'unknown';
    lastChecked: string | null;
    details?: string;
  }>({
    status: 'unknown',
    lastChecked: null,
  });
  const [isCheckingEncryption, setIsCheckingEncryption] = useState(false);
  const [encryptionCheckFrequency, setEncryptionCheckFrequency] = useState(12); // Default to 12 hours

  // Get context system status
  const { systemStatuses, updateSystemStatus } = useSystemStatus();

  // Refs to track mount state
  const isMounted = useRef(true);

  // Load health check data on mount
  useEffect(() => {
    fetchLatestHealthChecks();
    checkEncryptionSystem(); // Also check encryption system specifically

    // Cleanup
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Fetch latest health check data
  const fetchLatestHealthChecks = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Get latest health check status from backend
      const results = await adminService.getLatestSystemStatuses();

      if (!isMounted.current) return;

      setLatestCheck(results);

      // Calculate and set metrics
      calculateHealthMetrics(results);

      // Fetch historical data (mock for now, you can implement this API later)
      // In a real implementation, we would fetch this from the backend
      // setHealthHistory(await adminService.getHealthCheckHistory());
    } catch (error) {
      console.log('Failed to fetch health checks:', error);
      if (isMounted.current) {
        setError('Failed to load health check data. Please try again.');
      }
    } finally {
      if (isMounted.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  };

  // Run encryption system health check
  const checkEncryptionSystem = async () => {
    try {
      setIsCheckingEncryption(true);
      setError(null);

      console.log('Running encryption system health check...');
      const result = await adminService.checkSystemHealth(
        'Encryption%20System'
      );

      if (!isMounted.current) return;

      setEncryptionStatus({
        status: result.status as 'up' | 'down' | 'degraded' | 'unknown',
        details: result.details,
        lastChecked: new Date(result.lastChecked).toLocaleString(),
      });
    } catch (error) {
      console.error('Failed to check encryption system:', error);
      if (isMounted.current) {
        setError('Failed to check encryption system. Please try again.');
        setEncryptionStatus((prev) => ({
          ...prev,
          status: 'unknown',
          details: 'Error checking encryption system',
        }));
      }
    } finally {
      if (isMounted.current) {
        setIsCheckingEncryption(false);
      }
    }
  };

  // Show modal to change encryption check frequency
  const handleChangeEncryptionFrequency = () => {
    Alert.alert(
      'Encryption Check Frequency',
      'How often should the encryption system be checked?',
      [
        { text: 'Every hour', onPress: () => updateEncryptionFrequency(1) },
        { text: 'Every 6 hours', onPress: () => updateEncryptionFrequency(6) },
        {
          text: 'Every 12 hours',
          onPress: () => updateEncryptionFrequency(12),
        },
        {
          text: 'Every 24 hours',
          onPress: () => updateEncryptionFrequency(24),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  // Update the encryption check frequency
  const updateEncryptionFrequency = async (hours: number) => {
    try {
      setIsCheckingEncryption(true);
      setEncryptionCheckFrequency(hours);

      // Make API call to update the frequency in the backend
      await adminService.updateEncryptionCheckFrequency(hours);

      // Update the schedule info in the UI
      setEncryptionStatus((prev) => ({
        ...prev,
        details: prev.details
          ? `${prev.details} (Check frequency updated to ${hours} hours)`
          : `Check frequency updated to ${hours} hours`,
      }));

      Alert.alert(
        'Frequency Updated',
        `Encryption system will now be checked every ${hours} hour${hours === 1 ? '' : 's'}.`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Failed to update encryption check frequency:', error);
      Alert.alert(
        'Update Failed',
        'Failed to update encryption check frequency. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsCheckingEncryption(false);
    }
  };

  // Run a new health check for all systems
  const runHealthCheck = async () => {
    try {
      setIsRunningCheck(true);
      setError(null);

      console.log('Running new health check for all systems...');
      const results = (await adminService.runAllHealthChecks()) as Record<
        string,
        HealthCheckResult
      >;

      if (!isMounted.current) return;

      // Update latest check with new results
      const newLatestCheck = Object.entries(results).map(
        ([system, result]) => ({
          system,
          status: result.status as 'up' | 'down' | 'degraded' | 'unknown',
          details: result.details,
          lastChecked: new Date().toISOString(),
        })
      );

      setLatestCheck(newLatestCheck);

      // Calculate and set metrics
      calculateHealthMetrics(newLatestCheck);

      // Add to history (if implemented)
      // In a real implementation, we would update the history state
    } catch (error) {
      console.error('Failed to run health check:', error);
      if (isMounted.current) {
        setError('Failed to run health check. Please try again.');
      }
    } finally {
      if (isMounted.current) {
        setIsRunningCheck(false);
      }
    }
  };

  // Calculate health metrics based on check results
  const calculateHealthMetrics = (results: HealthCheckResult[]) => {
    // Count systems by status
    const totalSystems = results.length;
    const upSystems = results.filter((r) => r.status === 'up').length;
    const downSystems = results.filter((r) => r.status === 'down').length;
    const degradedSystems = results.filter(
      (r) => r.status === 'degraded'
    ).length;

    // Calculate uptime percentage
    const uptimePercentage = Math.round((upSystems / totalSystems) * 100);

    // Create metrics array
    const metrics: HealthMetric[] = [
      {
        name: 'Uptime',
        value: `${uptimePercentage}%`,
        trend: 'neutral',
        icon: 'pulse-outline',
        color:
          uptimePercentage > 95
            ? colors.success
            : uptimePercentage > 85
              ? colors.warning
              : colors.danger,
      },
      {
        name: 'Operational',
        value: upSystems,
        trend: 'neutral',
        icon: 'checkmark-circle-outline',
        color: colors.success,
      },
      {
        name: 'Degraded',
        value: degradedSystems,
        trend: 'neutral',
        icon: 'warning-outline',
        color: colors.warning,
      },
      {
        name: 'Down',
        value: downSystems,
        trend: 'neutral',
        icon: 'close-circle-outline',
        color: colors.danger,
      },
    ];

    setHealthMetrics(metrics);
  };

  // Refresh the health checks (pull-to-refresh)
  const onRefresh = () => {
    setIsRefreshing(true);
    fetchLatestHealthChecks();
    checkEncryptionSystem(); // Also refresh encryption status
  };

  // Open system details modal
  const openSystemDetails = (system: HealthCheckResult) => {
    setSelectedSystem(system);
    setStatusModalVisible(true);
  };

  // Get status color based on status
  const getStatusColor = (status: 'up' | 'down' | 'degraded' | 'unknown') => {
    switch (status) {
      case 'up':
        return colors.success;
      case 'down':
        return colors.danger;
      case 'degraded':
        return colors.warning;
      case 'unknown':
      default:
        return colors.secondary;
    }
  };

  // Get status icon based on status
  const getStatusIcon = (status: 'up' | 'down' | 'degraded' | 'unknown') => {
    switch (status) {
      case 'up':
        return 'checkmark-circle';
      case 'down':
        return 'close-circle';
      case 'degraded':
        return 'warning';
      case 'unknown':
      default:
        return 'help-circle';
    }
  };

  // Calculate overall system status
  const calculateOverallStatus = (): {
    status: 'up' | 'down' | 'degraded' | 'unknown';
    label: string;
  } => {
    if (latestCheck.length === 0)
      return { status: 'unknown', label: 'Unknown' };

    const downsystems = latestCheck.filter((r) => r.status === 'down').length;
    const degradedSystems = latestCheck.filter(
      (r) => r.status === 'degraded'
    ).length;

    if (downsystems > 0) {
      return { status: 'down', label: 'Major Outage' };
    } else if (degradedSystems > 0) {
      return { status: 'degraded', label: 'Performance Issues' };
    } else {
      return { status: 'up', label: 'All Systems Operational' };
    }
  };

  // Render the last checked time as a relative time
  const renderLastCheckedTime = (lastChecked: string) => {
    const date = new Date(lastChecked);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return `${diffInSeconds} seconds ago`;
    } else if (diffInSeconds < 3600) {
      return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    } else if (diffInSeconds < 86400) {
      return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    } else {
      return `${Math.floor(diffInSeconds / 86400)} days ago`;
    }
  };

  // Overall status
  const overallStatus = calculateOverallStatus();

  // If loading, show a loading indicator
  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.text }]}>
          Loading Health Check Data...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {/* Overall Status Card */}
        <View
          style={[
            styles.statusCard,
            {
              backgroundColor: colors.card,
              borderColor: getStatusColor(overallStatus.status),
              borderLeftWidth: 4,
            },
          ]}
        >
          <View style={styles.statusCardHeader}>
            <Ionicons
              name={getStatusIcon(overallStatus.status)}
              size={32}
              color={getStatusColor(overallStatus.status)}
            />
            <View style={styles.statusTextContainer}>
              <Text style={[styles.statusLabel, { color: colors.text }]}>
                {overallStatus.label}
              </Text>
              <Text style={[styles.statusTime, { color: colors.secondary }]}>
                Last updated:{' '}
                {latestCheck.length > 0
                  ? renderLastCheckedTime(latestCheck[0].lastChecked)
                  : 'Never'}
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.refreshButton,
                {
                  backgroundColor: colors.primary,
                },
              ]}
              onPress={runHealthCheck}
              disabled={isRunningCheck}
            >
              {isRunningCheck ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="refresh" size={22} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Encryption Status Card */}
        <EncryptionStatusCard
          status={encryptionStatus.status}
          lastChecked={encryptionStatus.lastChecked}
          details={encryptionStatus.details}
          colors={colors}
          onRefresh={checkEncryptionSystem}
          isChecking={isCheckingEncryption}
          onChangeFrequency={handleChangeEncryptionFrequency}
        />

        {/* Health Metrics Row */}
        <View style={styles.metricsContainer}>
          {healthMetrics.map((metric, index) => (
            <View
              key={index}
              style={[
                styles.metricCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name={metric.icon} size={24} color={metric.color} />
              <Text style={[styles.metricValue, { color: metric.color }]}>
                {metric.value}
              </Text>
              <Text style={[styles.metricName, { color: colors.text }]}>
                {metric.name}
              </Text>
            </View>
          ))}
        </View>

        {/* Error Message */}
        {error && (
          <View style={styles.errorContainer}>
            <Text style={[styles.errorText, { color: colors.danger }]}>
              {error}
            </Text>
          </View>
        )}

        {/* Systems List */}
        {showDetailedView && (
          <>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              System Status
            </Text>
            <View style={styles.systemsList}>
              {latestCheck.map((system, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.systemCard,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => openSystemDetails(system)}
                >
                  <View style={styles.systemHeader}>
                    <Ionicons
                      name={getStatusIcon(system.status)}
                      size={22}
                      color={getStatusColor(system.status)}
                    />
                    <Text style={[styles.systemName, { color: colors.text }]}>
                      {system.system}
                    </Text>
                  </View>
                  <View style={styles.systemInfo}>
                    <Text
                      style={[
                        styles.systemStatus,
                        {
                          color: getStatusColor(system.status),
                        },
                      ]}
                    >
                      {system.status.toUpperCase()}
                    </Text>
                    <Text
                      style={[
                        styles.systemChecked,
                        { color: colors.secondary },
                      ]}
                    >
                      {renderLastCheckedTime(system.lastChecked)}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {/* System Details Modal */}
      <Modal
        visible={statusModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setStatusModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            {selectedSystem && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>
                    {selectedSystem.system}
                  </Text>
                  <TouchableOpacity
                    style={styles.closeButton}
                    onPress={() => setStatusModalVisible(false)}
                  >
                    <Ionicons name="close" size={24} color={colors.text} />
                  </TouchableOpacity>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        getStatusColor(selectedSystem.status) + '20',
                      borderColor: getStatusColor(selectedSystem.status),
                    },
                  ]}
                >
                  <Ionicons
                    name={getStatusIcon(selectedSystem.status)}
                    size={18}
                    color={getStatusColor(selectedSystem.status)}
                  />
                  <Text
                    style={[
                      styles.statusBadgeText,
                      {
                        color: getStatusColor(selectedSystem.status),
                      },
                    ]}
                  >
                    {selectedSystem.status.toUpperCase()}
                  </Text>
                </View>

                <Text style={[styles.modalLabel, { color: colors.secondary }]}>
                  Last Checked
                </Text>
                <Text style={[styles.modalValue, { color: colors.text }]}>
                  {new Date(selectedSystem.lastChecked).toLocaleString()}
                </Text>

                <Text style={[styles.modalLabel, { color: colors.secondary }]}>
                  Details
                </Text>
                <Text style={[styles.modalValue, { color: colors.text }]}>
                  {selectedSystem.details || 'No details available'}
                </Text>

                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    { backgroundColor: colors.primary },
                  ]}
                  onPress={() => {
                    // Run health check for this specific system
                    // You can implement this functionality
                    setStatusModalVisible(false);
                  }}
                >
                  <Text style={styles.actionButtonText}>Run Check Again</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    textAlign: 'center',
  },
  statusCard: {
    margin: 16,
    borderRadius: 8,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  statusCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  statusLabel: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  statusTime: {
    fontSize: 12,
    marginTop: 4,
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: 12,
  },
  metricCard: {
    width: '46%',
    margin: '2%',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 8,
  },
  metricName: {
    fontSize: 14,
    marginTop: 4,
  },
  errorContainer: {
    margin: 16,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#FFE8E8',
  },
  errorText: {
    textAlign: 'center',
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  systemsList: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  systemCard: {
    marginBottom: 10,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  systemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  systemName: {
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 10,
  },
  systemInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  systemStatus: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  systemChecked: {
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 500,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  modalLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  modalValue: {
    fontSize: 16,
    marginBottom: 16,
  },
  actionButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});

export default HealthCheckDashboard;

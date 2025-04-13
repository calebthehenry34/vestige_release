import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, TouchableOpacity, Switch, ScrollView, RefreshControl, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import adminService from '../../../services/adminService';

interface SecuritySetting {
  _id: string;
  key: string;
  value: number;
  enabled: boolean;
  description: string;
}

// Accept colors as props rather than using ThemeContext
interface SecurityTabProps {
  colors: any;
}

const SecurityTab: React.FC<SecurityTabProps> = ({ colors }) => {
  const [settings, setSettings] = useState<SecuritySetting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingChanges, setPendingChanges] = useState<Record<string, SecuritySetting>>({});

  useEffect(() => {
    fetchSecuritySettings();
  }, []);

  const fetchSecuritySettings = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Fetch real security settings from the backend API
      const data = await adminService.getSecuritySettings();
      
      setSettings(data);
      setPendingChanges({});
      setIsLoading(false);
    } catch (err: any) {
      setIsLoading(false);
      setError(err.message || 'Failed to fetch security settings');
      console.error('Security settings fetch error:', err);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchSecuritySettings();
    } catch (err) {
      // Error is already handled in fetchSecuritySettings
    }
    setIsRefreshing(false);
  };

  const handleToggleEnabled = (setting: SecuritySetting) => {
    const updatedSetting = {
      ...setting,
      enabled: !setting.enabled
    };
    
    setPendingChanges({
      ...pendingChanges,
      [setting._id]: updatedSetting
    });
  };

  const handleValueChange = (settingId: string, value: number) => {
    const setting = settings.find(s => s._id === settingId) || 
                     Object.values(pendingChanges).find(s => s?._id === settingId);
    
    if (setting) {
      const updatedSetting = {
        ...setting,
        value: Math.round(value)
      };
      
      setPendingChanges({
        ...pendingChanges,
        [settingId]: updatedSetting
      });
    }
  };

  const getDisplayedSetting = (setting: SecuritySetting) => {
    return pendingChanges[setting._id] || setting;
  };

  const handleSaveChanges = async (settingId: string) => {
    const updatedSetting = pendingChanges[settingId];
    
    if (!updatedSetting) return;
    
    try {
      await adminService.updateSecuritySetting(settingId, {
        enabled: updatedSetting.enabled,
        value: updatedSetting.value
      });
      
      // Update local state after successful save
      setSettings(prev => 
        prev.map(s => s._id === settingId ? updatedSetting : s)
      );
      
      // Remove from pending changes
      const { [settingId]: _, ...restChanges } = pendingChanges;
      setPendingChanges(restChanges);
      
      Alert.alert('Success', `${updatedSetting.key} settings saved successfully.`);
    } catch (err: any) {
      Alert.alert('Error', `Failed to save changes: ${err.message}`);
    }
  };

  const hasPendingChanges = (settingId: string) => {
    return !!pendingChanges[settingId];
  };

  const getSettingMaxValue = (key: string) => {
    switch (key) {
      case 'maxLoginAttempts':
        return 10;
      case 'loginLockoutDuration':
        return 60; // minutes
      case 'passwordMinLength':
        return 16;
      case 'requireEmailVerification':
        return 1;
      case 'sessionTimeout':
        return 480; // minutes (8 hours)
      case 'rateLimitRequests':
        return 1000;
      case 'rateLimitWindow':
        return 60; // minutes
      default:
        return 100;
    }
  };

  const getSettingUnit = (key: string) => {
    switch (key) {
      case 'loginLockoutDuration':
      case 'sessionTimeout':
      case 'rateLimitWindow':
        return 'minutes';
      case 'maxLoginAttempts':
      case 'rateLimitRequests':
        return 'attempts';
      case 'passwordMinLength':
        return 'characters';
      default:
        return '';
    }
  };

  const getFormattedValue = (key: string, value: number) => {
    switch (key) {
      case 'requireEmailVerification':
        return value === 1 ? 'Required' : 'Optional';
      default:
        return `${value} ${getSettingUnit(key)}`;
    }
  };

  const renderSettingItem = (setting: SecuritySetting) => {
    const displayedSetting = getDisplayedSetting(setting);
    const hasChanges = hasPendingChanges(setting._id);
    const maxValue = getSettingMaxValue(setting.key);
    
    return (
      <View style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.settingHeader}>
          <View>
            <Text style={[styles.settingKey, { color: colors.text }]}>
              {setting.key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
            </Text>
            <Text style={[styles.settingDescription, { color: colors.secondary }]}>
              {setting.description}
            </Text>
          </View>
          <View style={styles.toggleContainer}>
            <Text style={[styles.toggleLabel, { color: colors.text }]}>
              {displayedSetting.enabled ? 'Enabled' : 'Disabled'}
            </Text>
            <Switch
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.background}
              value={displayedSetting.enabled}
              onValueChange={() => handleToggleEnabled(setting)}
            />
          </View>
        </View>
        
        {setting.key !== 'requireEmailVerification' && (
          <View style={styles.sliderContainer}>
            <Text style={[styles.valueLabel, { color: colors.text }]}>
              Value: {getFormattedValue(setting.key, displayedSetting.value)}
            </Text>
            <Slider
              style={styles.slider}
              minimumValue={1}
              maximumValue={maxValue}
              step={1}
              value={displayedSetting.value}
              onValueChange={(value) => handleValueChange(setting._id, value)}
              minimumTrackTintColor={colors.primary}
              maximumTrackTintColor={colors.border}
              thumbTintColor={colors.primary}
              disabled={!displayedSetting.enabled}
            />
            <View style={styles.sliderLabels}>
              <Text style={[styles.sliderLabel, { color: colors.secondary }]}>1</Text>
              <Text style={[styles.sliderLabel, { color: colors.secondary }]}>{maxValue}</Text>
            </View>
          </View>
        )}
        
        {hasChanges && (
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: colors.primary + '20' }]}
            onPress={() => handleSaveChanges(setting._id)}
          >
            <Ionicons name="save-outline" size={18} color={colors.primary} />
            <Text style={[styles.saveButtonText, { color: colors.primary }]}>Save Changes</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  if (isLoading && !isRefreshing) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.danger }]}>Error: {error}</Text>
        <Text style={[styles.refreshText, { color: colors.primary }]} onPress={fetchSecuritySettings}>
          Tap to retry
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }
    >
      <View style={[styles.infoCard, { backgroundColor: colors.info + '20', borderColor: colors.info }]}>
        <Ionicons name="information-circle-outline" size={24} color={colors.info} />
        <Text style={[styles.infoText, { color: colors.text }]}>
          Security settings help protect your platform from abuse and unauthorized access. Changes will take effect immediately.
        </Text>
      </View>
      
      {settings.map(setting => (
        <View key={setting._id} style={styles.settingContainer}>
          {renderSettingItem(setting)}
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  infoCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 20,
    alignItems: 'center',
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    lineHeight: 20,
  },
  settingContainer: {
    marginBottom: 16,
  },
  settingCard: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 16,
  },
  settingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  settingKey: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 12,
    maxWidth: '80%',
  },
  toggleContainer: {
    alignItems: 'center',
  },
  toggleLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  sliderContainer: {
    marginBottom: 16,
  },
  valueLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sliderLabel: {
    fontSize: 12,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
    paddingVertical: 8,
  },
  saveButtonText: {
    fontWeight: '500',
    marginLeft: 8,
  },
  errorText: {
    margin: 20,
    fontSize: 16,
    textAlign: 'center',
  },
  refreshText: {
    fontSize: 16,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});

export default SecurityTab;

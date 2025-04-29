import React, { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import {
  Card,
  Text,
  Switch,
  TextInput,
  useTheme,
  ActivityIndicator,
} from 'react-native-paper';
import adminService from '../../../services/adminService';
import { useTheme as useAppTheme } from '../../../context/ThemeContext';

interface SecuritySetting {
  _id: string;
  key: string;
  value: number;
  enabled: boolean;
  description: string;
}

const AdminSecurity = () => {
  const [settings, setSettings] = useState<SecuritySetting[]>([]);
  const [loading, setLoading] = useState(true);
  const paperTheme = useTheme();
  const { themeMode } = useAppTheme();
  const isDarkMode = themeMode === 'dark';

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await adminService.getSecuritySettings();
      setSettings(response);
    } catch (error) {
      console.error('Error loading security settings:', error);
      Alert.alert('Error', 'Failed to load security settings');
    } finally {
      setLoading(false);
    }
  };

  const [updatingSettings, setUpdatingSettings] = useState<Set<string>>(
    new Set()
  );

  const handleToggle = async (setting: SecuritySetting) => {
    try {
      setUpdatingSettings((prev) => new Set(prev).add(setting._id));
      await adminService.updateSecuritySetting(setting._id, {
        enabled: !setting.enabled,
      });
      setSettings(
        settings.map((s) =>
          s._id === setting._id ? { ...s, enabled: !s.enabled } : s
        )
      );
    } catch (error) {
      console.error('Error updating security setting:', error);
      Alert.alert('Error', 'Failed to update setting');
    } finally {
      setUpdatingSettings((prev) => {
        const next = new Set(prev);
        next.delete(setting._id);
        return next;
      });
    }
  };

  const handleValueChange = useCallback(
    async (setting: SecuritySetting, value: string) => {
      const numValue = parseInt(value);
      if (isNaN(numValue) || numValue < 0) return;

      try {
        setUpdatingSettings((prev) => new Set(prev).add(setting._id));

        // Update local state immediately for better UX
        setSettings(
          settings.map((s) =>
            s._id === setting._id ? { ...s, value: numValue } : s
          )
        );

        // Debounce the API call
        await new Promise((resolve) => setTimeout(resolve, 500));

        await adminService.updateSecuritySetting(setting._id, {
          value: numValue,
        });
      } catch (error) {
        console.error('Error updating security setting value:', error);
        Alert.alert('Error', 'Failed to update setting value');

        // Revert the value on error
        setSettings(settings.map((s) => (s._id === setting._id ? setting : s)));
      } finally {
        setUpdatingSettings((prev) => {
          const next = new Set(prev);
          next.delete(setting._id);
          return next;
        });
      }
    },
    [settings]
  );

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: isDarkMode ? '#000' : '#f5f5f5' },
        ]}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={paperTheme.colors.primary} />
          <Text
            style={[
              styles.loadingText,
              { color: isDarkMode ? '#fff' : '#000' },
            ]}
          >
            Loading settings...
          </Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[
        styles.container,
        { backgroundColor: isDarkMode ? '#000' : '#f5f5f5' },
      ]}
      contentContainerStyle={styles.content}
    >
      {settings.map((setting) => (
        <Card
          key={setting._id}
          style={[
            styles.card,
            { backgroundColor: isDarkMode ? '#1a1a1a' : '#fff' },
          ]}
        >
          <Card.Content>
            <View style={styles.headerRow}>
              <Text
                style={[styles.title, { color: isDarkMode ? '#fff' : '#000' }]}
              >
                {setting.key
                  .replace(/([A-Z])/g, ' $1')
                  .split(/(?=[A-Z])/)
                  .map(
                    (word) =>
                      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
                  )
                  .join(' ')}
              </Text>
              <View style={styles.switchContainer}>
                {updatingSettings.has(setting._id) ? (
                  <ActivityIndicator
                    size="small"
                    color={paperTheme.colors.primary}
                  />
                ) : (
                  <Switch
                    value={setting.enabled}
                    onValueChange={() => handleToggle(setting)}
                    color={paperTheme.colors.primary}
                  />
                )}
              </View>
            </View>

            <Text
              style={[
                styles.description,
                { color: isDarkMode ? '#ccc' : '#666' },
              ]}
            >
              {setting.description}
            </Text>

            <View style={styles.valueContainer}>
              <TextInput
                style={[
                  styles.valueInput,
                  { backgroundColor: isDarkMode ? '#333' : '#f5f5f5' },
                ]}
                value={setting.value.toString()}
                onChangeText={(value) => handleValueChange(setting, value)}
                keyboardType="numeric"
                disabled={!setting.enabled || updatingSettings.has(setting._id)}
                mode="outlined"
                label={getInputLabel(setting.key)}
                placeholder={getInputPlaceholder(setting.key)}
                right={
                  updatingSettings.has(setting._id) ? (
                    <TextInput.Icon
                      icon={() => (
                        <ActivityIndicator
                          size={20}
                          color={paperTheme.colors.primary}
                        />
                      )}
                    />
                  ) : (
                    <TextInput.Affix text={getUnitText(setting.key)} />
                  )
                }
              />
            </View>
          </Card.Content>
        </Card>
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
  },
  card: {
    marginBottom: 16,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  description: {
    fontSize: 14,
    marginBottom: 16,
  },
  valueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  valueInput: {
    flex: 1,
    height: 40,
    marginTop: 8,
  },
  switchContainer: {
    minWidth: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
});

const getInputLabel = (key: string): string => {
  switch (key) {
    case 'maxLoginAttempts':
      return 'Max Attempts';
    case 'loginLockoutDuration':
      return 'Lockout Duration';
    case 'passwordMinLength':
      return 'Minimum Length';
    case 'sessionTimeout':
      return 'Timeout Duration';
    case 'rateLimitRequests':
      return 'Request Limit';
    case 'rateLimitWindow':
      return 'Time Window';
    default:
      return 'Value';
  }
};

const getInputPlaceholder = (key: string): string => {
  switch (key) {
    case 'maxLoginAttempts':
      return 'Enter max login attempts';
    case 'loginLockoutDuration':
      return 'Enter lockout duration';
    case 'passwordMinLength':
      return 'Enter minimum password length';
    case 'sessionTimeout':
      return 'Enter session timeout';
    case 'rateLimitRequests':
      return 'Enter request limit';
    case 'rateLimitWindow':
      return 'Enter time window';
    default:
      return 'Enter value';
  }
};

const getUnitText = (key: string): string => {
  switch (key) {
    case 'loginLockoutDuration':
    case 'sessionTimeout':
    case 'rateLimitWindow':
      return 'min';
    case 'maxLoginAttempts':
    case 'passwordMinLength':
      return 'chars';
    case 'rateLimitRequests':
      return 'req';
    default:
      return '';
  }
};

export default AdminSecurity;

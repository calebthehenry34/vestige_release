import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import userService, { UserSettings } from '../services/userService';
import { useAuth } from './AuthContext';

interface SettingsContextType {
  settings: UserSettings | null;
  loading: boolean;
  error: string | null;
  updateSettings: (newSettings: Partial<UserSettings>) => Promise<void>;
  refreshSettings: () => Promise<void>;
  settingsVersion: number; // Version counter to track settings changes
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settingsVersion, setSettingsVersion] = useState(0);
  const { user, isLoading: authLoading } = useAuth();

  const refreshSettings = async () => {
    // Don't fetch settings if there's no authenticated user
    if (!user) {
      setSettings(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const fetchedSettings = await userService.getSettings();
      setSettings(fetchedSettings);
      // Increment version to notify components of settings refresh
      setSettingsVersion(prev => prev + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch settings');
      // Don't throw error here, just log it
      console.error('Failed to fetch settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = async (newSettings: Partial<UserSettings>) => {
    if (!user) {
      throw new Error('Cannot update settings: User not authenticated');
    }

    try {
      setLoading(true);
      setError(null);
      const updatedSettings = await userService.updateSettings(newSettings);
      setSettings(updatedSettings);
      // Increment version to notify components of settings changes
      setSettingsVersion(prev => prev + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update settings');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Only fetch settings when auth is initialized and we have a user
  useEffect(() => {
    if (!authLoading) {
      refreshSettings();
    }
  }, [authLoading, user?.id]);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        loading,
        error,
        updateSettings,
        refreshSettings,
        settingsVersion,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};

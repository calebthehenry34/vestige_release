import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Platform } from 'react-native';
import config from '../config/config';
// Import api wrapper with authentication handling
import { api } from '../services/AxiosService';

export interface SystemStatus {
  name: string;
  status: 'up' | 'down' | 'degraded' | 'unknown';
  lastChecked: string | null;
  details?: string;
  isChecking: boolean;
}

interface SystemStatusContextType {
  systemStatuses: SystemStatus[];
  updateSystemStatus: (updatedStatus: SystemStatus) => void;
  checkApiServerStatus: () => Promise<void>;
  isCheckingApiServer: boolean;
  lastApiServerCheck: string | null;
  checkRegistrationStatus: () => Promise<void>;
  isCheckingRegistration: boolean;
  lastRegistrationCheck: string | null;
}

const SystemStatusContext = createContext<SystemStatusContextType | undefined>(
  undefined
);

export const useSystemStatus = (): SystemStatusContextType => {
  const context = useContext(SystemStatusContext);
  if (!context) {
    throw new Error(
      'useSystemStatus must be used within a SystemStatusProvider'
    );
  }
  return context;
};

export const SystemStatusProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [systemStatuses, setSystemStatuses] = useState<SystemStatus[]>([]);
  const [isCheckingApiServer, setIsCheckingApiServer] = useState(false);
  const [lastApiServerCheck, setLastApiServerCheck] = useState<string | null>(
    null
  );
  const [isCheckingRegistration, setIsCheckingRegistration] = useState(false);
  const [lastRegistrationCheck, setLastRegistrationCheck] = useState<
    string | null
  >(null);

  // Load saved statuses on mount
  useEffect(() => {
    const loadSavedStatuses = async () => {
      try {
        const savedStatusesJson = await AsyncStorage.getItem('systemStatuses');
        if (savedStatusesJson) {
          const savedStatuses = JSON.parse(savedStatusesJson);
          setSystemStatuses(savedStatuses);
        }
      } catch (error) {
        console.error('Failed to load saved system statuses:', error);
      }
    };

    loadSavedStatuses();
  }, []);

  // Auto-check API server status every 5 minutes if the app is active
  useEffect(() => {
    const checkInterval = setInterval(
      () => {
        checkApiServerStatus();
      },
      5 * 60 * 1000
    );

    // Initial check on mount
    checkApiServerStatus();

    return () => {
      clearInterval(checkInterval);
    };
  }, []);

  const updateSystemStatus = (updatedStatus: SystemStatus) => {
    setSystemStatuses((prevStatuses) => {
      const newStatuses = [...prevStatuses];
      const index = newStatuses.findIndex(
        (status) => status.name === updatedStatus.name
      );

      if (index >= 0) {
        newStatuses[index] = updatedStatus;
      } else {
        newStatuses.push(updatedStatus);
      }

      // Save the updated statuses to AsyncStorage
      AsyncStorage.setItem('systemStatuses', JSON.stringify(newStatuses)).catch(
        (error) => console.error('Failed to save system statuses:', error)
      );

      return newStatuses;
    });
  };

  const checkApiServerStatus = async () => {
    if (isCheckingApiServer) return;

    setIsCheckingApiServer(true);

    try {
      // For API Server, we'll directly check if we can connect
      // Use config.API_URL which already has platform-specific logic
      const apiEndpoint =
        Platform.OS === 'web'
          ? typeof window !== 'undefined' && window.location
            ? window.location.origin
            : config.API_URL
          : config.API_URL;

      console.log(`[SystemStatus] Checking API server at: ${apiEndpoint}`);

      // Use a direct axios instance without auth for API server check
      // This avoids potential token-related issues when checking server status
      const response = await axios.create().get(apiEndpoint, {
        timeout: 5000,
        validateStatus: () => true, // Accept any status to check if server is responding
        headers: {
          'Cache-Control': 'no-cache',
          Pragma: 'no-cache',
        },
      });

      // If we got any response, the server is up (even if it's a 404)
      const now = new Date().toLocaleString();
      const serverAddress = apiEndpoint.includes('://')
        ? new URL(apiEndpoint).hostname
        : apiEndpoint.split('/')[0];

      // Any response (even an error) means the server is up
      const updatedStatus: SystemStatus = {
        name: 'API Server',
        status: 'up',
        details: `Server ${serverAddress} is responding. Status: ${response.status}`,
        lastChecked: now,
        isChecking: false,
      };

      updateSystemStatus(updatedStatus);
      setLastApiServerCheck(now);
    } catch (error) {
      // Network error or timeout means server is down
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      console.error(`API Server check failed: ${errorMessage}`);

      const updatedStatus: SystemStatus = {
        name: 'API Server',
        status: 'down',
        details: `Server connection error: ${errorMessage}`,
        lastChecked: new Date().toLocaleString(),
        isChecking: false,
      };

      updateSystemStatus(updatedStatus);
      setLastApiServerCheck(new Date().toLocaleString());
    } finally {
      setIsCheckingApiServer(false);
    }
  };

  const checkRegistrationStatus = async () => {
    if (isCheckingRegistration) return;

    setIsCheckingRegistration(true);

    try {
      // Import adminService dynamically to prevent circular dependencies
      const adminService = (await require('../services/adminService')).default;

      // Use adminService to check registration health
      const result = await adminService.checkSystemHealth('Registration');

      const now = new Date().toLocaleString();

      const updatedStatus: SystemStatus = {
        name: 'Registration',
        status: result.status,
        details: result.details,
        lastChecked: now,
        isChecking: false,
      };

      updateSystemStatus(updatedStatus);
      setLastRegistrationCheck(now);
    } catch (error) {
      // Handle error more gracefully
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      console.error(`Registration check failed: ${errorMessage}`);

      const updatedStatus: SystemStatus = {
        name: 'Registration',
        status: 'down',
        details: `Registration check failed: ${errorMessage}`,
        lastChecked: new Date().toLocaleString(),
        isChecking: false,
      };

      updateSystemStatus(updatedStatus);
      setLastRegistrationCheck(new Date().toLocaleString());
    } finally {
      setIsCheckingRegistration(false);
    }
  };

  return (
    <SystemStatusContext.Provider
      value={{
        systemStatuses,
        updateSystemStatus,
        checkApiServerStatus,
        isCheckingApiServer,
        lastApiServerCheck,
        checkRegistrationStatus,
        isCheckingRegistration,
        lastRegistrationCheck,
      }}
    >
      {children}
    </SystemStatusContext.Provider>
  );
};

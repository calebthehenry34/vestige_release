import { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import settingsSyncService from '../services/settingsSyncService';
import { showToast } from '../components/Common/Toast';
import { Platform } from 'react-native';

/**
 * Hook to manage settings synchronization
 * Only activates when user is authenticated
 * Provides functions to check for changes and sync settings
 */
export const useSettingsSync = (autoCheck: boolean = false) => {
  const { isAuthenticated, isLoading, accessToken } = useAuth();
  const [isChecking, setIsChecking] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [initialCheckDone, setInitialCheckDone] = useState(false);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // Use console.debug instead of console.log for less important messages
  const logDebug = (message: string, ...args: any[]) => {
    if (__DEV__) {
      console.debug(`[useSettingsSync] ${message}`, ...args);
    }
  };

  // Start/stop the settings sync service based on auth state
  useEffect(() => {
    // Clear any existing timer on dependency changes
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }

    // Only start syncing when user is fully authenticated with a token and not in loading state
    if (isAuthenticated && !isLoading && accessToken) {
      console.log('[useSettingsSync] Starting settings sync service');
      
      // Add a small delay to ensure auth state is fully propagated
      syncTimerRef.current = setTimeout(() => {
        settingsSyncService.startPeriodicSync();
        
        // Perform initial check if autoCheck is true and not already done
        if (autoCheck && !initialCheckDone) {
          logDebug('Performing initial settings check');
          checkForChanges(true)
            .then(() => setInitialCheckDone(true))
            .catch(err => console.error('[useSettingsSync] Initial check error:', err));
        }
      }, 500); // Short delay to ensure auth is fully ready
      
      return () => {
        logDebug('Stopping settings sync service');
        if (syncTimerRef.current) {
          clearTimeout(syncTimerRef.current);
          syncTimerRef.current = null;
        }
        settingsSyncService.stopPeriodicSync();
      };
    }
    
    // Return empty cleanup if not authenticated
    return () => {
      if (syncTimerRef.current) {
        clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
    };
  }, [isAuthenticated, isLoading, accessToken, autoCheck, initialCheckDone]);
  
  // Function to check for settings changes
  const checkForChanges = async (forceRefresh: boolean = false) => {
    if (!isAuthenticated || isChecking) {
      return false;
    }
    
    try {
      setIsChecking(true);
      const diff = await settingsSyncService.checkForSettingsChanges(forceRefresh);
      setLastSyncTime(new Date());
      
      return !!diff?.hasChanges;
    } catch (error) {
      console.error('[useSettingsSync] Error checking for settings changes:', error);
      return false;
    } finally {
      setIsChecking(false);
    }
  };
  
  // Function to sync settings
  const syncSettings = async () => {
    if (!isAuthenticated || isChecking) {
      return false;
    }
    
    try {
      setIsChecking(true);
      const success = await settingsSyncService.syncSettings();
      setLastSyncTime(new Date());
      
      if (success) {
        showToast({
          type: 'success',
          title: 'Settings Synced',
          message: 'Your settings have been synchronized successfully.',
          duration: 3000
        });
      }
      
      return success;
    } catch (error) {
      console.error('[useSettingsSync] Error syncing settings:', error);
      
      showToast({
        type: 'error',
        title: 'Sync Failed',
        message: 'Could not sync settings. Please try again later.',
        duration: 3000
      });
      
      return false;
    } finally {
      setIsChecking(false);
    }
  };
  
  return {
    checkForChanges,
    syncSettings,
    isChecking,
    lastSyncTime
  };
};

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import userService, { UserSettings } from '../services/userService';
import { showToast } from '../components/Common/Toast';

// Constants
const SETTINGS_LAST_SYNC_KEY = '@vestige_settings_last_sync';
const SETTINGS_CACHE_KEY = '@vestige_settings_cache';
const SYNC_INTERVAL = 1000 * 60 * 30; // Check every 30 minutes (reduced from 1 hour)
const MAX_RETRIES = 3;
const RETRY_DELAY = 3000; // 3 seconds

interface SettingsDiff {
  hasChanges: boolean;
  changedSettings: {
    name: string;
    localValue: any;
    remoteValue: any;
  }[];
}

class SettingsSyncService {
  private static instance: SettingsSyncService;
  private isCheckingForChanges = false;
  private lastSyncTimestamp: number = 0;
  private cachedSettings: UserSettings | null = null;
  private syncTimer: ReturnType<typeof setInterval> | null = null;
  private pendingSync = false;

  private constructor() {
    this.loadLastSyncTime();
  }

  static getInstance(): SettingsSyncService {
    if (!SettingsSyncService.instance) {
      SettingsSyncService.instance = new SettingsSyncService();
    }
    return SettingsSyncService.instance;
  }

  /**
   * Load the last sync time from storage
   */
  private async loadLastSyncTime(): Promise<void> {
    try {
      const lastSyncTime = await AsyncStorage.getItem(SETTINGS_LAST_SYNC_KEY);
      if (lastSyncTime) {
        this.lastSyncTimestamp = parseInt(lastSyncTime);
      }

      // Also load cached settings
      const cachedSettingsStr = await AsyncStorage.getItem(SETTINGS_CACHE_KEY);
      if (cachedSettingsStr) {
        try {
          this.cachedSettings = JSON.parse(cachedSettingsStr);
          console.log('[SettingsSyncService] Loaded cached settings:', 
            this.cachedSettings ? 'Success' : 'No cached settings');
        } catch (parseError) {
          console.error('[SettingsSyncService] Failed to parse cached settings:', parseError);
          await AsyncStorage.removeItem(SETTINGS_CACHE_KEY); // Remove invalid cache
        }
      }
    } catch (error) {
      console.error('[SettingsSyncService] Failed to load last sync time:', error);
    }
  }

  /**
   * Update the last sync time
   */
  private async updateLastSyncTime(): Promise<void> {
    this.lastSyncTimestamp = Date.now();
    try {
      await AsyncStorage.setItem(SETTINGS_LAST_SYNC_KEY, this.lastSyncTimestamp.toString());
    } catch (error) {
      console.error('[SettingsSyncService] Failed to update last sync time:', error);
    }
  }

  /**
   * Update cached settings
   */
  private async updateCachedSettings(settings: UserSettings): Promise<void> {
    // Deep copy the settings to avoid reference issues
    this.cachedSettings = JSON.parse(JSON.stringify(settings));
    
    try {
      const settingsJson = JSON.stringify(settings);
      await AsyncStorage.setItem(SETTINGS_CACHE_KEY, settingsJson);
      console.log('[SettingsSyncService] Settings cached successfully', this.cachedSettings);
    } catch (error) {
      console.error('[SettingsSyncService] Failed to cache settings:', error);
    }
  }

  /**
   * Start periodic sync check
   */
  public startPeriodicSync(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
    }

    console.log('[SettingsSyncService] Starting periodic sync checks');
    
    // First fetch happens immediately
    this.checkForSettingsChanges(true).catch(err => 
      console.error('[SettingsSyncService] Initial sync check failed:', err));
    
    this.syncTimer = setInterval(() => {
      if (!this.pendingSync) {
        this.checkForSettingsChanges()
          .catch(err => console.error('[SettingsSyncService] Periodic sync check failed:', err));
      }
    }, SYNC_INTERVAL);
  }

  /**
   * Stop periodic sync check
   */
  public stopPeriodicSync(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
      console.log('[SettingsSyncService] Stopped periodic sync checks');
    }
  }

  /**
   * Compare settings objects to find differences
   */
  private compareSettings(localSettings: UserSettings, remoteSettings: UserSettings): SettingsDiff {
    const diff: SettingsDiff = {
      hasChanges: false,
      changedSettings: []
    };

    if (!localSettings || !remoteSettings) {
      console.warn('[SettingsSyncService] Cannot compare settings, one is null:',
        { hasLocalSettings: !!localSettings, hasRemoteSettings: !!remoteSettings });
      return diff;
    }

    // Log settings for debugging
    console.log('[SettingsSyncService] Comparing settings:',
      { local: JSON.stringify(localSettings), remote: JSON.stringify(remoteSettings) });

    // Check theme
    if (localSettings.theme !== remoteSettings.theme) {
      diff.hasChanges = true;
      diff.changedSettings.push({
        name: 'Theme',
        localValue: localSettings.theme,
        remoteValue: remoteSettings.theme
      });
    }

    // Check privacy settings (with safe access)
    const localPrivacy = localSettings.privacy || {};
    const remotePrivacy = remoteSettings.privacy || {};

    if (localPrivacy.profileVisibility !== remotePrivacy.profileVisibility) {
      diff.hasChanges = true;
      diff.changedSettings.push({
        name: 'Profile Visibility',
        localValue: localPrivacy.profileVisibility,
        remoteValue: remotePrivacy.profileVisibility
      });
    }

    // Check followers/following visibility
    if (localPrivacy.showFollowersFollowing !== remotePrivacy.showFollowersFollowing) {
      diff.hasChanges = true;
      diff.changedSettings.push({
        name: 'Show Followers/Following',
        localValue: localPrivacy.showFollowersFollowing,
        remoteValue: remotePrivacy.showFollowersFollowing
      });
    }

    // Check likes modal visibility
    if (localPrivacy.showLikesModal !== remotePrivacy.showLikesModal) {
      diff.hasChanges = true;
      diff.changedSettings.push({
        name: 'Show Likes Modal',
        localValue: localPrivacy.showLikesModal,
        remoteValue: remotePrivacy.showLikesModal
      });
    }

    // Check notification settings (with safe access)
    const localNotif = localSettings.notifications || {};
    const remoteNotif = remoteSettings.notifications || {};

    if (localNotif.push !== remoteNotif.push) {
      diff.hasChanges = true;
      diff.changedSettings.push({
        name: 'Push Notifications',
        localValue: localNotif.push,
        remoteValue: remoteNotif.push
      });
    }

    if (localNotif.email !== remoteNotif.email) {
      diff.hasChanges = true;
      diff.changedSettings.push({
        name: 'Email Notifications',
        localValue: localNotif.email,
        remoteValue: remoteNotif.email
      });
    }

    return diff;
  }

  /**
   * Retry an async operation with exponential backoff
   */
  private async retry<T>(
    operation: () => Promise<T>,
    maxRetries = MAX_RETRIES
  ): Promise<T> {
    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        console.warn(`[SettingsSyncService] Attempt ${attempt}/${maxRetries} failed:`, error);
        
        if (attempt < maxRetries) {
          // Exponential backoff
          const delay = RETRY_DELAY * Math.pow(2, attempt - 1);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    throw lastError || new Error('Operation failed after multiple attempts');
  }

  /**
   * Check for settings changes
   */
  public async checkForSettingsChanges(forceCheck: boolean = false): Promise<SettingsDiff | null> {
    // Prevent multiple checks from running simultaneously
    if (this.isCheckingForChanges || this.pendingSync) {
      console.log('[SettingsSyncService] Check skipped: already in progress');
      return null;
    }

    try {
      this.isCheckingForChanges = true;
      this.pendingSync = true;

      // Skip check if we've checked recently and it's not a forced check
      if (!forceCheck && Date.now() - this.lastSyncTimestamp < SYNC_INTERVAL) {
        console.log('[SettingsSyncService] Skipping check, too soon since last check');
        return null;
      }

      // Fetch current local settings from cache
      if (!this.cachedSettings) {
        // If no cached settings, fetch from API first to establish baseline
        try {
          console.log('[SettingsSyncService] No cached settings, fetching from server...');
          const settings = await this.retry(() => userService.getSettings());
          console.log('[SettingsSyncService] Initial settings loaded:', settings);
          await this.updateCachedSettings(settings);
          await this.updateLastSyncTime();
          return null; // No diff needed, just updated baseline
        } catch (error) {
          console.error('[SettingsSyncService] Failed to fetch baseline settings:', error);
          return null;
        }
      }

      // Fetch remote settings from API with retry
      console.log('[SettingsSyncService] Fetching current settings from server...');
      const remoteSettings = await this.retry(() => userService.getSettings());
      console.log('[SettingsSyncService] Remote settings loaded:', remoteSettings);
      
      // Compare with cached settings
      const diff = this.compareSettings(this.cachedSettings, remoteSettings);
      
      // If there are changes, show notification and update cache
      if (diff.hasChanges) {
        console.log('[SettingsSyncService] Settings changes detected:', diff.changedSettings);
        
        // Auto-update cache with remote settings to stay in sync
        await this.updateCachedSettings(remoteSettings);
        await this.updateLastSyncTime();
        
        // Notify user of changes
        this.notifyUserOfChanges(diff);
      } else {
        console.log('[SettingsSyncService] No settings changes detected');
        // Update last sync time even if no changes
        await this.updateLastSyncTime();
      }

      return diff;
    } catch (error) {
      console.error('[SettingsSyncService] Failed to check for settings changes:', error);
      return null;
    } finally {
      this.isCheckingForChanges = false;
      this.pendingSync = false;
    }
  }

  /**
   * Notify user of settings changes
   */
  private notifyUserOfChanges(diff: SettingsDiff): void {
    // Show toast notification on all platforms
    showToast({
      type: 'info',
      title: 'Settings Updated',
      message: 'Your settings were updated on another device. Tap to refresh.',
      duration: 7000,
      actionText: 'Refresh',
      onAction: () => this.syncSettings()
    });
    
    // Also log to console for debugging
    console.log('[SettingsSyncService] Settings updated from another device:', 
      diff.changedSettings.map(c => `${c.name}: ${c.localValue} → ${c.remoteValue}`).join(', '));
  }

  /**
   * Sync settings from server to local
   */
  public async syncSettings(): Promise<boolean> {
    if (this.pendingSync) {
      console.log('[SettingsSyncService] Sync already in progress');
      return false;
    }

    try {
      this.pendingSync = true;
      
      // Fetch current settings from API with retry
      console.log('[SettingsSyncService] Syncing settings from server...');
      const remoteSettings = await this.retry(() => userService.getSettings());
      
      if (!remoteSettings) {
        console.error('[SettingsSyncService] Failed to sync: No settings received from server');
        return false;
      }
      
      // Update cached settings
      await this.updateCachedSettings(remoteSettings);
      await this.updateLastSyncTime();
      
      console.log('[SettingsSyncService] Settings synced successfully');
      
      // Show success toast on all platforms
      showToast({
        type: 'success',
        title: 'Settings Synced',
        message: 'Settings synchronized successfully.',
        duration: 3000
      });
      
      // Return success
      return true;
    } catch (error) {
      console.error('[SettingsSyncService] Failed to sync settings:', error);
      
      // Show error toast on all platforms
      showToast({
        type: 'error',
        title: 'Sync Failed',
        message: 'Could not sync settings. Please try again.',
        duration: 3000
      });
      
      return false;
    } finally {
      this.pendingSync = false;
    }
  }

  /**
   * Update settings locally and on server with improved reliability
   */
  public async updateSettings(newSettings: Partial<UserSettings>): Promise<boolean> {
    if (this.pendingSync) {
      console.log('[SettingsSyncService] Update rejected: sync in progress');
      return false;
    }

    try {
      this.pendingSync = true;
      
      // Log the settings update request
      console.log('[SettingsSyncService] Updating settings:', JSON.stringify(newSettings));
      
      // Verify we can reach the server before updating cached settings
      const remoteSettings = await this.retry(() => userService.getSettings());
      if (!remoteSettings) {
        throw new Error('Cannot fetch existing settings before update');
      }
      
      // Update settings on server with retry
      console.log('[SettingsSyncService] Sending settings update to server...');
      const updatedSettings = await this.retry(() => userService.updateSettings(newSettings));
      
      if (!updatedSettings) {
        throw new Error('Server returned no settings after update');
      }
      
      console.log('[SettingsSyncService] Settings updated successfully on server:', updatedSettings);
      
      // Update cached settings with what the server returned
      await this.updateCachedSettings(updatedSettings);
      await this.updateLastSyncTime();
      
      // Show success toast on all platforms
      showToast({
        type: 'success',
        title: 'Settings Updated',
        message: 'Your settings have been updated successfully.',
        duration: 3000
      });
      
      console.log('[SettingsSyncService] Settings update complete');
      return true;
    } catch (error) {
      console.error('[SettingsSyncService] Failed to update settings:', error);
      
      // Show error toast on all platforms
      showToast({
        type: 'error',
        title: 'Update Failed',
        message: 'Could not update settings. Please try again.',
        duration: 3000
      });
      
      return false;
    } finally {
      this.pendingSync = false;
    }
  }
}

export default SettingsSyncService.getInstance();

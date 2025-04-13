export interface PrivacySettings {
  profileVisibility: 'public' | 'private';
  privateAccount: boolean;
  showActivity: boolean;
}

export interface UserSettings {
  privacy: PrivacySettings;
  notifications?: {
    push: boolean;
    email: boolean;
  };
  theme?: {
    darkMode: boolean;
  };
}

export interface SecuritySetting {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  lastUpdated?: string;
}

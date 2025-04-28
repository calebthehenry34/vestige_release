import React, { useEffect } from 'react';
import AccountSettingsScreen from '../../../../../src/screens/settings/AccountSettingsScreen'; // Adjust path as needed
import { useSettingsSync } from '../../../../../src/hooks/useSettingsSync';

export default function AccountSettingsRoute() {
  // Initialize settings sync to ensure settings are synced when this screen loads
  const { checkForChanges } = useSettingsSync(true);

  useEffect(() => {
    // Force a check for settings changes when this screen loads
    checkForChanges(true).catch((err) =>
      console.error('Failed to check settings on account settings load:', err)
    );
  }, []);

  return <AccountSettingsScreen />;
}

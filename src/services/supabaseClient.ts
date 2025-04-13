import { Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import config from '../config/config'; // Assuming config might hold keys in future
// Import the named 'storage' export directly for consistency
import { storage as crossPlatformStorage } from '../utils/crossPlatformStorage'; 

// Use provided credentials directly for now
const supabaseUrl = 'https://csmludmyfmpnmxgbyflr.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNzbWx1ZG15Zm1wbm14Z2J5ZmxyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDM0NTY3NzMsImV4cCI6MjA1OTAzMjc3M30.Zyeu09gFq3NsF-B-KLQshxIKk_azcqLsiBHDeqdgxpA';

// Validate that the URL and key are present
if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase URL or Anon Key is missing. Please check configuration.');
  // Optionally throw an error or handle appropriately
}

// Create and export the Supabase client using our cross-platform storage
export const supabase = createClient(supabaseUrl!, supabaseAnonKey!, {
  auth: {
    storage: crossPlatformStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web', // Enable for web, disable for React Native
  },
});

console.log(`Supabase client initialized for ${Platform.OS} platform with cross-platform storage.`);

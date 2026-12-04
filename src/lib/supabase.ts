// Connection to the Will Travel backend (Supabase).
// These two values are designed to be public: the database's safety rules,
// not this key, decide who can see what. A .env file can override them
// (for example to point at a test project). See BACKEND.md.
import 'expo-sqlite/localStorage/install';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const WILL_TRAVEL_URL = 'https://dmrjhrwmwpgryhhanbgd.supabase.co';
const WILL_TRAVEL_KEY = 'sb_publishable_rjBlxr31VfhGNKFSldNElg_nem4-rhz';

// Set EXPO_PUBLIC_DEMO=1 to run on sample data without the backend.
const demo = process.env.EXPO_PUBLIC_DEMO === '1';
const url = demo ? undefined : process.env.EXPO_PUBLIC_SUPABASE_URL || WILL_TRAVEL_URL;
const key = demo ? undefined : process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || WILL_TRAVEL_KEY;

export const backendConfigured = Boolean(url && key);

export const supabase: SupabaseClient | null = backendConfigured
  ? createClient(url!, key!, {
      auth: {
        storage: localStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

// Keep the sign-in fresh while the app is open, and pause when it's in the background.
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

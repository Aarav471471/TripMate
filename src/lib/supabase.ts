import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import type { Database } from '@/types/database';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabasePublishableKey,
);

const webStorage = {
  getItem: (key: string) => {
    if (typeof window === 'undefined') return Promise.resolve(null);
    return Promise.resolve(window.localStorage.getItem(key));
  },
  setItem: (key: string, value: string) => {
    if (typeof window === 'undefined') return Promise.resolve();
    window.localStorage.setItem(key, value);
    return Promise.resolve();
  },
  removeItem: (key: string) => {
    if (typeof window === 'undefined') return Promise.resolve();
    window.localStorage.removeItem(key);
    return Promise.resolve();
  },
};

const authStorage = Platform.OS === 'web' ? webStorage : AsyncStorage;

let clientInstance: SupabaseClient<Database> | null = null;

function buildClient(): SupabaseClient<Database> | null {
  if (!isSupabaseConfigured) {
    return null;
  }

  if (!clientInstance) {
    clientInstance = createClient<Database>(
      supabaseUrl,
      supabasePublishableKey,
      {
        auth: {
          storage: authStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: Platform.OS === 'web',
        },
      },
    );
  }

  return clientInstance;
}

/**
 * Shared singleton Supabase client.
 * Returns `null` when `EXPO_PUBLIC_SUPABASE_URL` or
 * `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is not set so existing screens
 * continue working without backend credentials.
 */
export const supabase: SupabaseClient<Database> | null = buildClient();

/**
 * Returns the configured Supabase client or throws a descriptive error when
 * backend features are invoked without environment variables configured.
 */
export function getSupabaseClient(): SupabaseClient<Database> {
  const client = buildClient();
  if (!client) {
    throw new Error(
      'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your local .env file.',
    );
  }
  return client;
}

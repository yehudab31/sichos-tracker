import { createClient, type User } from '@supabase/supabase-js';

const url: string = import.meta.env.VITE_SUPABASE_URL;

export const supabase = createClient(url, import.meta.env.VITE_SUPABASE_ANON_KEY);

/**
 * The user saved on this device. Offline, Supabase reports no session once the
 * hourly token expires, though the person never logged out.
 */
export function getStoredUser(): User | null {
  try {
    const key = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
    return JSON.parse(localStorage.getItem(key) ?? 'null')?.user ?? null;
  } catch {
    return null;
  }
}

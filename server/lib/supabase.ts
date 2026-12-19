import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ENV } from '../config/env.js';

export const isServerSupabaseConfigured = Boolean(ENV.SUPABASE.url && (ENV.SUPABASE.anonKey || ENV.SUPABASE.serviceRoleKey));

export function getSupabaseUserClient(accessToken?: string): SupabaseClient | null {
  const key = ENV.SUPABASE.anonKey || ENV.SUPABASE.serviceRoleKey;
  if (!ENV.SUPABASE.url || !key) return null;
  return createClient(ENV.SUPABASE.url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    },
    ...(accessToken
      ? {
          global: {
            headers: {
              Authorization: `Bearer ${accessToken}`
            }
          }
        }
      : {})
  });
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!ENV.SUPABASE.url || !ENV.SUPABASE.serviceRoleKey) return null;
  return createClient(ENV.SUPABASE.url, ENV.SUPABASE.serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

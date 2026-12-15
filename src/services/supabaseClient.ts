/**
 * CoParenta (CobraTEK) — Cliente Resiliente de Supabase
 * Si VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY están configuradas, conecta a
 * Supabase PostgreSQL + Supabase Realtime. Si están vacías, activa el modo
 * resiliente con persistencia local (localStorage) sin bloquear la interfaz.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('http') &&
    supabaseAnonKey.length > 10
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

export const CONNECTION_MODE: 'supabase' | 'localStorage' = isSupabaseConfigured
  ? 'supabase'
  : 'localStorage';

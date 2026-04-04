
import { createClient } from '@supabase/supabase-js';
import { CONFIG } from './config';

// Variabili d'ambiente da config.ts (che a sua volta legge da .env)
const supabaseUrl = CONFIG.SUPABASE_URL;
const supabaseAnonKey = CONFIG.SUPABASE_ANON_KEY;

// Funzione helper per validare l'URL
const isValidUrl = (url: string) => {
  try {
    const parsed = new URL(url);
    // Verifica che sia https e contenga supabase.co
    return parsed.protocol === 'https:' && url.includes('supabase.co');
  } catch (e) {
    return false;
  }
};

// EXPORT THIS FLAG
export const isConfigured = isValidUrl(supabaseUrl) && supabaseAnonKey && supabaseAnonKey.length > 20;

console.log('[SUPABASE INIT]', {
  urlPresent: !!supabaseUrl,
  urlValid: isValidUrl(supabaseUrl),
  keyPresent: !!supabaseAnonKey,
  keyLength: supabaseAnonKey?.length || 0,
  configured: isConfigured
});

if (!isConfigured) {
  console.warn(
    "%c ⚠️  DATABASE NON COLLEGATO - USANDO LOCALSTORAGE ",
    "background: #ffcc00; color: #000; font-size: 14px; font-weight: bold;"
  );
  console.warn("❌ VITE_SUPABASE_URL:", supabaseUrl || 'MANCANTE');
  console.warn("❌ VITE_SUPABASE_ANON_KEY:", supabaseAnonKey ? supabaseAnonKey.substring(0, 10) + '...' : 'MANCANTE');
  console.warn("💾 I dati verranno salvati in localStorage - nessuna sincronizzazione tra dispositivi");
} else {
  console.log(
    "%c ✅ DATABASE COLLEGATO - REALTIME ATTIVO ",
    "background: #4ade80; color: #000; font-size: 14px; font-weight: bold;"
  );
  console.log("✅ URL:", supabaseUrl.substring(0, 40) + '...');
  console.log("✅ Key:", supabaseAnonKey.substring(0, 10) + '...');
}

// Crea il client SOLO se l'URL è valido e la chiave è presente.
// In dev con HMR evitare istanze multiple (warning GoTrueClient).
const globalForSupabase = globalThis as unknown as {
  __supabaseClient?: ReturnType<typeof createClient>;
  __supabaseAuthInit?: boolean;
  __supabaseTestDone?: boolean;
};

const createSupabaseClient = () =>
  createClient(supabaseUrl, supabaseAnonKey, {
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });

export const supabase = isConfigured
  ? (globalForSupabase.__supabaseClient ??
      (globalForSupabase.__supabaseClient = createSupabaseClient()))
  : null;

// Debug exports
export const SUPABASE_DEBUG = {
  url: supabaseUrl,
  urlValid: isValidUrl(supabaseUrl),
  keyPreview: supabaseAnonKey ? `${supabaseAnonKey.substring(0, 8)}...` : 'MISSING',
  keyLength: supabaseAnonKey ? supabaseAnonKey.length : 0,
  isConfigured,
};

console.log('[SUPABASE_DEBUG]', SUPABASE_DEBUG);

// NOTE: We no longer auto-create anonymous sessions to avoid "Utente" profiles.
// Auth is established on explicit login (name/password mapped to email/password).
if (supabase && isConfigured && !globalForSupabase.__supabaseAuthInit) {
  globalForSupabase.__supabaseAuthInit = true;
  (async () => {
    try {
      await supabase.auth.getSession();
    } catch (e) {
      // Silent in simplified mode
    }
  })();
}

// CRITICAL TEST: Try a direct query from the client immediately after creation
if (supabase && isConfigured && !globalForSupabase.__supabaseTestDone) {
  globalForSupabase.__supabaseTestDone = true;
  (async () => {
    try {
      console.log('[SUPABASE_TEST] Testing database connection...');
      const { data, error } = await supabase.from('tasks').select('id').limit(1);
      if (error) {
        console.error('[SUPABASE_TEST] ❌ Query error:', error.message, error.code);
      } else {
        console.log('[SUPABASE_TEST] ✅ Database connected! Got', data?.length || 0, 'record(s)');
      }
    } catch (e) {
      console.error('[SUPABASE_TEST] ❌ Exception:', e);
    }
  })();
} else {
  console.warn('[SUPABASE_TEST] ⚠️  Client not initialized - using LocalStorage fallback only');
}

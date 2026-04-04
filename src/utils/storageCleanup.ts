/**
 * Storage Cleanup Utilities
 * Gestisce la pulizia dei dati persistenti dell'app in modo sicuro e selettivo
 */

/**
 * Lista delle chiavi specifiche dell'app da cancellare
 * Solo questi dati verranno rimossi per non toccare altri dati del browser
 */
const APP_STORAGE_KEYS = [
  // Session & Auth
  'follonica_session_user',
  
  // Dati Operativi
  'follonica_tasks',
  'follonica_messages',
  'follonica_roadblocks',
  'follonica_users',
  'follonica_shifts',
  'follonica_logs',
  'follonica_user_logs_table_unavailable',
  
  // Configurazione
  'follonica_api_key',
  'follonica_intervention_types',
  'follonica_email_settings',
  'follonica_fixed_teams',
  'follonica_sectors',
  'follonica_qualifications',
  'follonica_emergency_team_tasks',
  
  // Personnel (NEW)
  'follonica_volunteer_teams',
  'follonica_municipal_workers',
  'follonica_police_officers',
  
  // Emergency Mode
  'follonica_emergency_messages',
  'follonica_emergency_interventions',
  
  // UI State
  'follonica_theme',
  
  // Preference
  'follonica_notifications_enabled',
];

/**
 * Log di debug per tracciare cosa viene cancellato
 */
const logCleanup = (stage: string, data?: any) => {
  const timestamp = new Date().toLocaleTimeString('it-IT');
  console.log(`%c[STORAGE CLEANUP ${timestamp}] ${stage}`, 'color: #ff6b6b; font-weight: bold;', data || '');
};

/**
 * Cancella selettivamente i dati dell'app da localStorage
 * Non cancella altri dati che potrebbero appartenere ad altre applicazioni
 */
export const clearAppLocalStorage = (): { cleared: string[]; total: number } => {
  logCleanup('INIZIO PULIZIA localStorage');
  const cleared: string[] = [];
  
  APP_STORAGE_KEYS.forEach(key => {
    if (localStorage.getItem(key) !== null) {
      const value = localStorage.getItem(key) || '';
      const valuePreview = value.substring(0, 50) + (value.length > 50 ? '...' : '');
      logCleanup(`Rimozione: ${key}`, valuePreview);
      
      localStorage.removeItem(key);
      cleared.push(key);
    }
  });
  
  logCleanup('COMPLETATO localStorage', `${cleared.length} chiavi cancellate`);
  return { cleared, total: APP_STORAGE_KEYS.length };
};

/**
 * Cancella completamente sessionStorage (di solito vuoto, ma per completezza)
 */
export const clearAppSessionStorage = (): { cleared: string[]; total: number } => {
  logCleanup('INIZIO PULIZIA sessionStorage');
  const cleared: string[] = [];
  
  // Ottieni tutte le chiavi da sessionStorage
  const sessionKeys: string[] = [];
  for (let i = 0; i < sessionStorage.length; i++) {
    const key = sessionStorage.key(i);
    if (key && key.startsWith('follonica_')) {
      sessionKeys.push(key);
    }
  }
  
  sessionKeys.forEach(key => {
    logCleanup(`Rimozione sessionStorage: ${key}`);
    sessionStorage.removeItem(key);
    cleared.push(key);
  });
  
  logCleanup('COMPLETATO sessionStorage', `${cleared.length} chiavi cancellate`);
  return { cleared, total: sessionKeys.length };
};

/**
 * Reset operativo: cancella SOLO i dati operativi (tasks, messages, etc.)
 * Mantiene: utenti, impostazioni, API Key, preferenze
 */
export const operationalReset = (): { cleared: string[]; kept: string[] } => {
  logCleanup('INIZIO RESET OPERATIVO');
  
  const operationalKeys = [
    'follonica_tasks',
    'follonica_messages',
    'follonica_roadblocks',
    'follonica_shifts',
    'follonica_emergency_messages',
    'follonica_emergency_interventions',
    'follonica_logs',
  ];
  
  const cleared: string[] = [];
  const kept: string[] = [];
  
  APP_STORAGE_KEYS.forEach(key => {
    if (operationalKeys.includes(key) && localStorage.getItem(key) !== null) {
      logCleanup(`Rimozione operativa: ${key}`);
      localStorage.removeItem(key);
      cleared.push(key);
    } else if (localStorage.getItem(key) !== null) {
      kept.push(key);
    }
  });
  
  logCleanup('COMPLETATO RESET OPERATIVO', { cleared, kept });
  return { cleared, kept };
};

/**
 * Reset di fabbrica: cancella TUTTO (localStorage, sessionStorage)
 * Riporta l'app allo stato iniziale
 */
export const factoryReset = (): {
  localStorage: { cleared: string[]; total: number };
  sessionStorage: { cleared: string[]; total: number };
} => {
  logCleanup('INIZIO RESET FABBRICA - CANCELLAZIONE TOTALE');
  
  const localStorageResult = clearAppLocalStorage();
  const sessionStorageResult = clearAppSessionStorage();
  
  logCleanup('COMPLETATO RESET FABBRICA', {
    localStorage: localStorageResult,
    sessionStorage: sessionStorageResult,
    totalCleared: localStorageResult.cleared.length + sessionStorageResult.cleared.length,
  });
  
  return {
    localStorage: localStorageResult,
    sessionStorage: sessionStorageResult,
  };
};

/**
 * Reset selettivo: cancella solo chiavi specifiche
 * Utile per cancellare solo certi tipi di dati
 */
export const selectiveReset = (keys: string[]): { cleared: string[]; failed: string[] } => {
  logCleanup('INIZIO RESET SELETTIVO', keys);
  
  const cleared: string[] = [];
  const failed: string[] = [];
  
  keys.forEach(key => {
    try {
      if (localStorage.getItem(key) !== null) {
        localStorage.removeItem(key);
        logCleanup(`Rimosso: ${key}`);
        cleared.push(key);
      } else {
        failed.push(key);
      }
    } catch (error) {
      console.error(`Errore rimozione ${key}:`, error);
      failed.push(key);
    }
  });
  
  logCleanup('COMPLETATO RESET SELETTIVO', { cleared, failed });
  return { cleared, failed };
};

/**
 * Ricarica la pagina dopo un reset
 * Con un piccolo delay per permettere i log
 */
export const reloadPageClean = (delayMs: number = 500) => {
  logCleanup('RICARICA PAGINA IN CORSO');
  setTimeout(() => {
    // Disabilita cache per evitare di ricaricare dati vecchi
    window.location.href = window.location.href;
  }, delayMs);
};

/**
 * Export di un oggetto di riepilogo per debugging
 */
export const getStorageInfo = () => {
  const appKeys = Object.keys(localStorage).filter(k => k.startsWith('follonica_'));
  const otherKeys = Object.keys(localStorage).filter(k => !k.startsWith('follonica_'));
  
  return {
    totalLocalStorageItems: localStorage.length,
    appSpecificItems: appKeys.length,
    appKeys,
    otherKeys,
    otherItemsCount: otherKeys.length,
    appStorageBytes: appKeys.reduce((sum, key) => sum + (localStorage.getItem(key)?.length || 0), 0),
  };
};

/**
 * Log diagnostico completo dello stato storage
 */
export const diagnosticStorageLog = () => {
  const info = getStorageInfo();
  console.group('📊 DIAGNOSTIC: Storage State');
  console.log('Total Items:', info.totalLocalStorageItems);
  console.log('App-Specific Items:', info.appSpecificItems);
  console.log('App Keys:', info.appKeys);
  console.log('Storage Size (bytes):', info.appStorageBytes);
  console.log('Other Apps Data Items:', info.otherItemsCount);
  console.groupEnd();
  return info;
};

/**
 * Reset della sezione Reperibilità (Availability)
 * Cancella cache di Polizia Locale, turni e assegnazioni
 * NON cancella altre configurazioni dell'app
 */
export const clearReperibilityCache = (): {
  cleared: string[];
  message: string;
} => {
  logCleanup('INIZIO RESET CACHE REPERIBILITÀ');
  
  const reperibilityKeys = [
    'follonica_shifts', // Turni degli agenti
    'follonica_fixed_teams', // Contenitori squadre reperibilità
    'follonica_police_officers', // Lista Polizia Locale
    'follonica_police_assignments', // Assegnazioni polizia locale
    'follonica_team_assignments', // Assegnazioni team
  ];
  
  const cleared: string[] = [];
  
  reperibilityKeys.forEach(key => {
    if (localStorage.getItem(key) !== null) {
      logCleanup(`Rimozione cache reperibilità: ${key}`);
      localStorage.removeItem(key);
      cleared.push(key);
    }
  });
  
  // Pulisci anche eventuali dati residui di form autofill
  // I browser memorizzano l'autocomplete in modo diverso, questo aiuta con il refresh
  const message = `Cache reperibilità ripulita. ${cleared.length} voci cancellate. La lista della Polizia è stata completamente azzerata.`;
  logCleanup('COMPLETATO RESET CACHE REPERIBILITÀ', { cleared, message });
  
  return { cleared, message };
};

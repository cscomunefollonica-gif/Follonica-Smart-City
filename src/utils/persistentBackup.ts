const APP_STORAGE_PREFIX = 'follonica_';
const PERSISTENT_BACKUP_KEY = '__fsc_persistent_backup_v1';

type PersistentBackupPayload = {
  savedAt: string;
  entries: Record<string, string>;
};

const getAppStorageEntries = (): Record<string, string> => {
  const entries: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(APP_STORAGE_PREFIX)) continue;
      const value = localStorage.getItem(key);
      if (value === null) continue;
      entries[key] = value;
    }
  } catch (e) {
    console.warn('[PERSISTENT_BACKUP] Unable to read localStorage:', e);
  }
  return entries;
};

export const savePersistentBackup = (): void => {
  try {
    const entries = getAppStorageEntries();
    if (Object.keys(entries).length === 0) return;
    const payload: PersistentBackupPayload = {
      savedAt: new Date().toISOString(),
      entries,
    };
    localStorage.setItem(PERSISTENT_BACKUP_KEY, JSON.stringify(payload));
  } catch (e) {
    console.warn('[PERSISTENT_BACKUP] Unable to save backup snapshot:', e);
  }
};

export const restorePersistentBackupIfNeeded = (): {
  restored: boolean;
  restoredKeys: number;
  reason: string;
} => {
  try {
    const existingAppKeys = Object.keys(localStorage).filter((k) => k.startsWith(APP_STORAGE_PREFIX));
    if (existingAppKeys.length > 0) {
      return { restored: false, restoredKeys: 0, reason: 'app_storage_present' };
    }

    const raw = localStorage.getItem(PERSISTENT_BACKUP_KEY);
    if (!raw) {
      return { restored: false, restoredKeys: 0, reason: 'no_backup_snapshot' };
    }

    const parsed = JSON.parse(raw) as PersistentBackupPayload;
    if (!parsed || typeof parsed !== 'object' || !parsed.entries || typeof parsed.entries !== 'object') {
      return { restored: false, restoredKeys: 0, reason: 'invalid_backup_snapshot' };
    }

    let restoredKeys = 0;
    Object.entries(parsed.entries).forEach(([key, value]) => {
      if (!key.startsWith(APP_STORAGE_PREFIX)) return;
      if (typeof value !== 'string') return;
      localStorage.setItem(key, value);
      restoredKeys += 1;
    });

    return {
      restored: restoredKeys > 0,
      restoredKeys,
      reason: restoredKeys > 0 ? 'restored_from_snapshot' : 'snapshot_empty',
    };
  } catch (e) {
    console.warn('[PERSISTENT_BACKUP] Unable to restore backup snapshot:', e);
    return { restored: false, restoredKeys: 0, reason: 'restore_failed' };
  }
};


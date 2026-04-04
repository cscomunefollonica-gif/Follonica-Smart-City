
import { supabase } from '../supabaseClient';
import { Task, User, RoadBlock, Message, Role, Shift, FixedMaintenanceTeam, InterventionTypeDefinition, EmailSettings, SectorDefinition, Qualification, UserLog, VolunteerTeam, Personnel } from '../types';
import { INITIAL_TASKS, INITIAL_FIXED_TEAMS, INITIAL_INTERVENTION_TYPES, INITIAL_EMAIL_SETTINGS, INITIAL_SECTORS, INITIAL_QUALIFICATIONS, INITIAL_TEAMS, INITIAL_WORKERS, INITIAL_POLICE } from '../data/constants';
import { normalizeRole } from '../utils/role';
import { normalizeAccessScope } from '../utils/accessScope';
import {
  EMPTY_TEAM_MEMBERS,
  WORKERS_EMPTY_LOCK_KEY,
  getLocal as sharedGetLocal,
  hasExplicitLocalValue as sharedHasExplicitLocalValue,
  isLegacySeedMunicipalWorkers as sharedIsLegacySeedMunicipalWorkers,
  isMissingUserLogsTableError as sharedIsMissingUserLogsTableError,
  isUuid as sharedIsUuid,
  isValidPersonnel as sharedIsValidPersonnel,
  isValidVolunteerTeam as sharedIsValidVolunteerTeam,
  normalizeEmailSettings as sharedNormalizeEmailSettings,
  normalizeFixedTeam as sharedNormalizeFixedTeam,
  normalizePersonnel as sharedNormalizePersonnel,
  normalizeVolunteerTeam as sharedNormalizeVolunteerTeam,
  sanitizeQualifications as sharedSanitizeQualifications,
  setLocal as sharedSetLocal,
  setLocalUsers as sharedSetLocalUsers,
} from './supabaseShared';
import {
  hydrateTask as sharedHydrateTask,
  mapTaskFromDB as sharedMapTaskFromDB,
  mapTaskToDB as sharedMapTaskToDB
} from './taskMappers';

// --- LOCAL STORAGE HELPERS (RELIABLE) ---
const getLocal = sharedGetLocal;
const setLocal = sharedSetLocal;
const setLocalUsers = sharedSetLocalUsers;
const hasExplicitLocalValue = sharedHasExplicitLocalValue;

const LOGIN_USERS_SETTING_KEY = 'login_users';
const VOLUNTEER_TEAMS_SETTING_KEY = 'volunteer_teams';
const MUNICIPAL_WORKERS_SETTING_KEY = 'municipal_workers';
const POLICE_OFFICERS_SETTING_KEY = 'police_officers';
const PROFILES_REQUIRE_AUTH_KEY = 'follonica_profiles_require_auth';
let profilesRequireAuth = localStorage.getItem(PROFILES_REQUIRE_AUTH_KEY) === '1';

const markProfilesRequireAuth = () => {
  profilesRequireAuth = true;
  try {
    localStorage.setItem(PROFILES_REQUIRE_AUTH_KEY, '1');
  } catch (e) {
    console.warn('Unable to persist profiles auth requirement flag:', e);
  }
};

const toIso = (value: any) => {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

const GENERIC_USER_NAME_RE = /^(utente|user)(\s*\d+)?$/i;

const normalizeStoredUser = (u: any): User => ({
  id: u.id,
  email: u.email || undefined,
  name: u.name || 'Utente',
  role: normalizeRole(u.role),
  accessScope: normalizeAccessScope(u.accessScope, u.role),
  avatar: u.avatar || 'https://ui-avatars.com/api/?background=random',
  password: u.password,
  expirationDate: u.expirationDate ? new Date(u.expirationDate) : undefined,
  isOnline: u.isOnline,
  lastLocation: u.lastLocation ? {
    ...u.lastLocation,
    timestamp: u.lastLocation.timestamp ? new Date(u.lastLocation.timestamp) : new Date()
  } : undefined
});

const serializeUserForSettings = (u: User) => ({
  id: u.id,
  email: u.email || null,
  name: u.name,
  role: u.role,
  accessScope: normalizeAccessScope(u.accessScope, u.role),
  avatar: u.avatar,
  password: u.password || null,
  expirationDate: toIso(u.expirationDate),
  isOnline: u.isOnline ?? false,
  lastLocation: u.lastLocation ? {
    ...u.lastLocation,
    timestamp: toIso(u.lastLocation.timestamp)
  } : null
});

const getBootstrapPasswordForRole = (role: Role): string =>
  role === Role.MANAGER ? 'admin' : '123';

const bootstrapLoginUsersFromProfiles = (profiles: any[], localUsers: User[] = []): User[] => {
  const localById = new Map(localUsers.map((user) => [user.id, user]));

  return sanitizeLoginUsers(
    profiles
      .filter((profile: any) => !isAnonymousProfileRow(profile))
      .map((profile: any) => {
        const normalizedRole = normalizeRole(profile?.role);
        const local = localById.get(profile.id);
        return {
          id: profile.id,
          email: profile.email || local?.email || undefined,
          name: profile.name || local?.name || 'Utente',
          role: normalizedRole,
          accessScope: normalizeAccessScope(local?.accessScope, normalizedRole),
          avatar: profile.avatar_url || local?.avatar || 'https://ui-avatars.com/api/?background=random',
          password: local?.password || getBootstrapPasswordForRole(normalizedRole),
          expirationDate: profile.expiration_date ? new Date(profile.expiration_date) : local?.expirationDate,
          isOnline: profile.is_online ?? local?.isOnline ?? false,
          lastLocation: profile.last_location
            ? {
                ...profile.last_location,
                timestamp: new Date(profile.last_location.timestamp)
              }
            : local?.lastLocation
        } as User;
      })
  );
};

const hasLoginPassword = (u: User): boolean =>
  typeof u.password === 'string' && u.password.trim().length > 0;

const sanitizeLoginUsers = (users: User[]): User[] => {
  const byId = new Map<string, User>();

  users.forEach((u) => {
    if (!u || typeof u.id !== 'string' || !u.id.trim()) return;
    const name = typeof u.name === 'string' ? u.name.trim() : '';
    const email = typeof u.email === 'string' ? u.email.trim() : '';
    const password = typeof u.password === 'string' ? u.password.trim() : '';
    const looksLikePlaceholder = !email && !password && (name === '' || GENERIC_USER_NAME_RE.test(name));
    if (looksLikePlaceholder) return;
    if (!password) return;

    byId.set(u.id, {
      ...u,
      name: name || 'Utente',
      email: email || undefined,
      password,
      accessScope: normalizeAccessScope(u.accessScope, u.role),
    });
  });

  return Array.from(byId.values());
};

const fetchUsersFromSettings = async (): Promise<{ users: User[]; hasSetting: boolean }> => {
  if (!supabase) return { users: [], hasSetting: false };
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('setting_key', LOGIN_USERS_SETTING_KEY)
      .limit(1)
      .maybeSingle();
    if (error) {
      console.warn('[FETCH_USERS] app_settings login_users unavailable:', error);
      return { users: [], hasSetting: false };
    }
    const hasSetting = data !== null && data !== undefined;
    const raw = Array.isArray(data?.value) ? data.value : [];
    const normalized = raw.map(normalizeStoredUser);
    const sanitized = sanitizeLoginUsers(normalized);

    if (hasSetting && sanitized.length !== normalized.length) {
      saveUsersToSettings(sanitized).catch((e) => {
        console.warn('[FETCH_USERS] Unable to clean login_users setting:', e);
      });
    }

    return { users: sanitized, hasSetting };
  } catch (e) {
    console.warn('[FETCH_USERS] Error reading app_settings login_users:', e);
    return { users: [], hasSetting: false };
  }
};

const saveUsersToSettings = async (users: User[]) => {
  if (!supabase) return;
  try {
    const payload = users.map(serializeUserForSettings);
    await supabase
      .from('app_settings')
      .upsert({ setting_key: LOGIN_USERS_SETTING_KEY, value: payload }, { onConflict: 'setting_key' });
  } catch (e) {
    console.warn('[USERS] Error saving login_users to app_settings:', e);
  }
};

const fetchArraySetting = async <T>(
  settingKey: string,
  normalize: (item: any) => T
): Promise<{ items: T[]; hasSetting: boolean }> => {
  if (!supabase) return { items: [], hasSetting: false };
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('setting_key', settingKey)
      .limit(1)
      .maybeSingle();
    if (error) {
      console.warn(`[SETTINGS] app_settings ${settingKey} unavailable:`, error);
      return { items: [], hasSetting: false };
    }
    const hasSetting = data !== null && data !== undefined;
    const raw = Array.isArray(data?.value) ? data.value : [];
    return { items: raw.map(normalize), hasSetting };
  } catch (e) {
    console.warn(`[SETTINGS] Error reading app_settings ${settingKey}:`, e);
    return { items: [], hasSetting: false };
  }
};

const saveArraySetting = async (settingKey: string, value: any[]) => {
  if (!supabase) return;
  try {
    await supabase
      .from('app_settings')
      .upsert({ setting_key: settingKey, value }, { onConflict: 'setting_key' });
  } catch (e) {
    console.warn(`[SETTINGS] Error saving app_settings ${settingKey}:`, e);
  }
};

const normalizePersonnel = sharedNormalizePersonnel;
const isValidPersonnel = sharedIsValidPersonnel;
const isLegacySeedMunicipalWorkers = sharedIsLegacySeedMunicipalWorkers;
const sanitizeQualifications = sharedSanitizeQualifications;
const normalizeVolunteerTeam = sharedNormalizeVolunteerTeam;
const isValidVolunteerTeam = sharedIsValidVolunteerTeam;
const normalizeFixedTeam = sharedNormalizeFixedTeam;
const isUuid = sharedIsUuid;

const isAnonymousProfileRow = (row: any): boolean => {
  const name = typeof row?.name === 'string' ? row.name.trim().toLowerCase() : '';
  const email = typeof row?.email === 'string' ? row.email.trim() : '';
  return !email && (name === '' || GENERIC_USER_NAME_RE.test(name));
};

export const DEFAULT_USERS: User[] = [
  {
    id: '110e8400-e29b-41d4-a716-446655440000',
    email: 'csalvadori@comune.follonica.gr.it',
    name: 'Claudio Salvadori',
    role: Role.MANAGER,
    accessScope: 'BOTH',
    avatar: 'https://ui-avatars.com/api/?name=Claudio+Salvadori&background=0D8ABC&color=fff',
    isOnline: true,
    password: 'admin',
  },
  {
    id: '220e8400-e29b-41d4-a716-446655440000',
    email: 'rsigismondi@comune.follonica.gr.it',
    name: 'Roberto Sigismondi',
    role: Role.OPERATOR,
    accessScope: 'BOTH',
    avatar: 'https://ui-avatars.com/api/?name=Roberto+Sigismondi&background=16a34a&color=fff',
    isOnline: true,
    password: '123',
  },
];

const LOGS_STORAGE_KEY = 'follonica_logs';
const USER_LOGS_TABLE_UNAVAILABLE_KEY = 'follonica_user_logs_table_unavailable';
let userLogsTableUnavailable = localStorage.getItem(USER_LOGS_TABLE_UNAVAILABLE_KEY) === '1';
let realtimeChannelCounter = 0;

const markUserLogsTableUnavailable = () => {
  userLogsTableUnavailable = true;
  try {
    localStorage.setItem(USER_LOGS_TABLE_UNAVAILABLE_KEY, '1');
  } catch (e) {
    console.warn('Unable to persist user_logs table availability flag:', e);
  }
};

const readLocalLogs = (): UserLog[] => {
  const logs = getLocal(LOGS_STORAGE_KEY, []);
  return logs.map((l: any) => ({ ...l, timestamp: new Date(l.timestamp) }));
};

const writeLocalLog = (log: UserLog) => {
  const logs = getLocal(LOGS_STORAGE_KEY, []);
  const updatedLogs = [log, ...logs];
  setLocal(LOGS_STORAGE_KEY, updatedLogs);
};

const isMissingUserLogsTableError = sharedIsMissingUserLogsTableError;
const normalizeEmailSettings = sharedNormalizeEmailSettings;
const hydrateTask = sharedHydrateTask;
export const mapTaskFromDB = sharedMapTaskFromDB;

// --- MAPPERS ---

const maybeProfileRef = (value?: string | null) => {
  if (!value) return null;
  if (!isUuid(value)) return null;
  if (profilesRequireAuth) return null;
  return value;
};

const mapTaskToDB = (task: Task) => sharedMapTaskToDB(task, maybeProfileRef);

export const mapRoadBlockFromDB = (b: any): RoadBlock => ({
    id: b.id,
    points: b.points,
    type: b.type,
    reason: b.reason,
    createdAt: new Date(b.created_at)
});

// --- API FUNCTIONS ---

// 1. TASKS
export const fetchTasks = async (): Promise<Task[]> => {
  const localTasks = getLocal('follonica_tasks', INITIAL_TASKS).map(hydrateTask);
  
  if (!supabase) {
     console.log('[FETCH_TASKS] LocalStorage fallback - loaded', localTasks.length, 'tasks');
     return localTasks;
  }
  
  try {
    const { data, error } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
    if (error) {
      console.warn('[FETCH_TASKS] ⚠️ Supabase query error:', error.message);
      console.log('[FETCH_TASKS] Fallback to LocalStorage - loaded', localTasks.length, 'tasks');
      return localTasks;
    }
    
    const remoteTasks = data.map(mapTaskFromDB);
    const remoteTaskIds = new Set(remoteTasks.map(t => t.id));
    const localOnlyTasks = localTasks.filter(t => !remoteTaskIds.has(t.id));

    if (localOnlyTasks.length > 0) {
      console.log(`[FETCH_TASKS] ✅ Merged ${remoteTasks.length} remote tasks with ${localOnlyTasks.length} local-only tasks.`);
      const finalTasks = [...localOnlyTasks, ...remoteTasks].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      // Let's also update localStorage to remove tasks that are now confirmed on the server,
      // but keep the ones that are still local-only.
      const updatedLocal = finalTasks.filter(t => localOnlyTasks.some(l => l.id === t.id));
      setLocal('follonica_tasks', updatedLocal);

      return finalTasks;
    } 
    
    console.log('[FETCH_TASKS] ✅ Loaded', data.length, 'tasks from Supabase');
    // Clear local tasks if all of them are now on the server
    if (localTasks.length > 0) {
        setLocal('follonica_tasks', []);
    }
    return remoteTasks;

  } catch (e) {
    console.error('[FETCH_TASKS] ❌ Exception:', e);
    return localTasks;
  }
};

export const saveTask = async (task: Task) => {
  if (!supabase) {
     const tasks = getLocal('follonica_tasks', INITIAL_TASKS);
     const idx = tasks.findIndex((t:any) => t.id === task.id);
     let updatedTasks;
     if (idx >= 0) {
        updatedTasks = [...tasks];
        updatedTasks[idx] = task;
     } else {
        updatedTasks = [task, ...tasks];
     }
     setLocal('follonica_tasks', updatedTasks);
     console.log('[LOCAL SAVE] Task saved to localStorage:', task.id);
     return task;
  }

  const payload = mapTaskToDB(task);
  let { error } = await supabase.from('tasks').upsert(payload);
  
  // Handle RLS policy violations - fallback to localStorage
  if (error?.code === '42501') {
     console.warn('❌ Row-Level Security policy violation. Saving to localStorage instead:', error.message);
     const tasks = getLocal('follonica_tasks', INITIAL_TASKS);
     const idx = tasks.findIndex((t:any) => t.id === task.id);
     if (idx >= 0) {
        tasks[idx] = task;
     } else {
        tasks.unshift(task);
     }
     setLocal('follonica_tasks', tasks);
     console.log('✅ Task saved to localStorage as fallback');
     return task;
  }
  
  if (error && error.code === '23503') {
     const retryPayload = { ...payload } as any;
     let shouldRetry = false;

     if (error.message?.includes('tasks_assigned_to_fkey')) {
        retryPayload.assigned_to = null;
        shouldRetry = true;
     }
     if (error.message?.includes('tasks_assigned_team_id_fkey')) {
        retryPayload.assigned_team_id = null;
        shouldRetry = true;
     }
     if (error.message?.includes('tasks_created_by_fkey')) {
        retryPayload.created_by = null;
        shouldRetry = true;
     }
     if (error.message?.includes('tasks_responsible_user_id_fkey')) {
        retryPayload.responsible_user_id = null;
        shouldRetry = true;
     }

     if (shouldRetry) {
        console.warn("Invalid foreign key on task save. Retrying with sanitized references.", error);
        const retry = await supabase.from('tasks').upsert(retryPayload);
        if (!retry.error) {
           // Manteniamo i riferimenti locali nel task (salvati nei note di sistema)
           return { ...task };
        }
        error = retry.error;
     }
  }

  if (error) { 
     console.error('❌ Error saving task to Supabase:', error);
     // Final fallback: save to localStorage instead of throwing
     console.warn('📦 Attempting localStorage fallback due to Supabase error...');
     try {
       const tasks = getLocal('follonica_tasks', INITIAL_TASKS);
       const idx = tasks.findIndex((t:any) => t.id === task.id);
       if (idx >= 0) {
          tasks[idx] = task;
       } else {
          tasks.unshift(task);
       }
       setLocal('follonica_tasks', tasks);
       console.log('✅ Task saved to localStorage as emergency fallback');
       return task;
     } catch (localError) {
       console.error('❌ Even localStorage save failed:', localError);
       throw error;
     }
  }
  return task; 
};

export const deleteTask = async (taskId: string) => {
  if (!supabase) {
     const tasks = getLocal('follonica_tasks', INITIAL_TASKS);
     const newTasks = tasks.filter((t: any) => t.id !== taskId);
     setLocal('follonica_tasks', newTasks);
     return true;
  }

  const { error } = await supabase.from('tasks').delete().eq('id', taskId);
  if (error) { 
     console.error('Error deleting task:', error); 
     return false; 
  }
  return true;
};

// 2. USERS
export const fetchUsers = async (): Promise<User[]> => {
  const hasExplicitLocalUsers = hasExplicitLocalValue('follonica_users');
  const storedUsers = getLocal('follonica_users', []);
  
  // DEDUPLICAZIONE IMMEDIATA: Rimuove duplicati dalla localStorage stessa
  const dedupedStoredUsers = Array.from(
    new Map((storedUsers || []).map((u: any) => [u.id, u])).values()
  );
  
  const storedUsersNormalized = dedupedStoredUsers.length > 0
    ? dedupedStoredUsers.map((u: any) => normalizeStoredUser(u))
    : [];
  const localLoginUsers = sanitizeLoginUsers(storedUsersNormalized);
  const settingsState = supabase
    ? await fetchUsersFromSettings()
    : { users: [], hasSetting: false };
  const settingsUsers = settingsState.users;
  const hasSettingsUsers = settingsState.hasSetting;
  const baseUsers = (() => {
    if (hasSettingsUsers) {
      // app_settings.login_users è la fonte principale per gli account di login.
      // Manteniamo solo gli ID presenti lì, evitando di "resuscitare" utenti rimossi.
      const localById = new Map(localLoginUsers.map(u => [u.id, u]));
      return settingsUsers.map((u) => {
        const local = localById.get(u.id);
        return {
          ...local,
          ...u,
          // Password sempre da login_users (o fallback locale sullo stesso id)
          password: u.password ?? local?.password,
        };
      });
    }
    if (localLoginUsers.length > 0) {
      return localLoginUsers;
    }
    // Niente fallback automatico ai default: gli account predefiniti
    // devono comparire solo su azione esplicita dell'utente.
    return [];
  })();

  if (!supabase) {
     setLocalUsers(baseUsers);
     return baseUsers;
  }

  const { data, error } = await supabase.from('profiles').select('*');
  if (error) {
    console.warn('[FETCH_USERS] Supabase profiles unavailable, using localStorage:', error);
    setLocalUsers(baseUsers);
    return baseUsers;
  }
  const filteredRemote = (data || []).filter((u: any) => !isAnonymousProfileRow(u));
  const anonymousCount = (data || []).length - filteredRemote.length;
  if (anonymousCount > 0) {
    // Silent: filtered anonymous profiles are expected in simplified mode
  }
  if (!filteredRemote || filteredRemote.length === 0) {
    setLocalUsers(baseUsers);
    return baseUsers;
  }

  // Se l'utente ha esplicitamente svuotato la lista login in locale,
  // non riattiviamo bootstrap automatici da profiles.
  if (!hasSettingsUsers && hasExplicitLocalUsers && localLoginUsers.length === 0) {
    setLocalUsers([]);
    return [];
  }

  if (!hasSettingsUsers && baseUsers.length === 0) {
    const bootstrappedUsers = bootstrapLoginUsersFromProfiles(filteredRemote, localLoginUsers);
    if (bootstrappedUsers.length > 0) {
      saveUsersToSettings(bootstrappedUsers).catch((e) => {
        console.warn('[FETCH_USERS] Unable to bootstrap login_users from profiles:', e);
      });
      setLocalUsers(bootstrappedUsers);
      return bootstrappedUsers;
    }
  }

  const remoteById = new Map(filteredRemote.map((u: any) => [u.id, u]));
  const merged = baseUsers.map((u) => {
    const remote = remoteById.get(u.id);
    if (!remote) return u;
    return {
      ...u,
      email: remote.email || u.email,
      name: remote.name || u.name || 'Utente',
      role: normalizeRole(remote.role ?? u.role),
      accessScope: normalizeAccessScope(u.accessScope, remote.role ?? u.role),
      avatar: remote.avatar_url || u.avatar || 'https://ui-avatars.com/api/?background=random',
      // password resta sempre locale/settings, mai dai profiles
      password: u.password,
      expirationDate: remote.expiration_date ? new Date(remote.expiration_date) : u.expirationDate,
      isOnline: remote.is_online ?? u.isOnline,
      lastLocation: remote.last_location ? {
        ...remote.last_location,
        timestamp: new Date(remote.last_location.timestamp)
      } : u.lastLocation
    };
  });

  // DEDUPLICAZIONE SAFEGUARD: Elimina ogni possibile utente duplicato nel risultato finale
  const finalUsers = Array.from(
    new Map(sanitizeLoginUsers(merged).map((u: any) => [u.id, u])).values()
  );
  
  if (!hasSettingsUsers && finalUsers.length > 0) {
    // Bootstrap iniziale: se manca login_users proviamo a popolarlo
    // una volta con i dati disponibili.
    saveUsersToSettings(finalUsers).catch((e) => {
      console.warn('[FETCH_USERS] Unable to sync merged users to app_settings.login_users:', e);
    });
  }
  setLocalUsers(finalUsers);
  return finalUsers;
};

export const saveUser = async (user: User) => {
   const users = getLocal('follonica_users', []);
   const idx = users.findIndex((u:any) => u.id === user.id);
   let updatedUsers;
   if(idx >= 0) {
      updatedUsers = [...users];
      updatedUsers[idx] = user;
   } else {
      updatedUsers = [...users, user];
   }
   setLocalUsers(updatedUsers);

  if (!supabase) {
      return;
  }
  await saveUsersToSettings(updatedUsers);
   if (!isUuid(user.id)) {
      console.warn('[USERS] Invalid uuid for user, skipping remote save:', user.id);
      return;
   }

   const payload = {
      id: user.id,
      email: user.email || null,
      name: user.name,
      role: user.role,
      avatar_url: user.avatar,
      expiration_date: user.expirationDate ? user.expirationDate.toISOString() : null,
      is_online: user.isOnline
   };

   const { error } = await supabase.from('profiles').upsert(payload);
   if (error) {
      if ((error as any)?.code === '23503') markProfilesRequireAuth();
      console.error('Error saving user:', error);
   }
};

export const deleteUser = async (userId: string) => {
   const users = getLocal('follonica_users', []);
   const updatedUsers = users.filter((u:any) => u.id !== userId);
   setLocalUsers(updatedUsers);
   if (!supabase || !isUuid(userId)) {
      if (supabase) await saveUsersToSettings(updatedUsers);
      if (supabase && !isUuid(userId)) {
         console.warn('[USERS] Invalid uuid for user delete, local-only:', userId);
      }
      return;
   }
   await saveUsersToSettings(updatedUsers);
   await supabase.from('profiles').delete().eq('id', userId);
};

export const updateUserLocation = async (userId: string, location: {x: number, y: number}) => {
  if (!supabase || !isUuid(userId)) {
     const users = getLocal('follonica_users', []);
     const idx = users.findIndex((u:any) => u.id === userId);
     if (idx >= 0) {
        users[idx].lastLocation = { ...location, timestamp: new Date() };
        users[idx].isOnline = true;
        setLocalUsers(users);
     }
     if (supabase && !isUuid(userId)) {
        console.warn('[USERS] Invalid uuid for user location update, local-only:', userId);
     }
     return;
  } 
  await supabase.from('profiles').update({
    last_location: { ...location, timestamp: new Date() },
    is_online: true
  }).eq('id', userId);
};

export const updateUserStatus = async (userId: string, isOnline: boolean) => {
  if (!supabase || !isUuid(userId)) {
     const users = getLocal('follonica_users', []);
     const idx = users.findIndex((u:any) => u.id === userId);
     if (idx >= 0) {
        users[idx].isOnline = isOnline;
        setLocalUsers(users);
     }
     if (supabase && !isUuid(userId)) {
        console.warn('[USERS] Invalid uuid for user status update, local-only:', userId);
     }
     return;
  }
  await supabase.from('profiles').update({ is_online: isOnline }).eq('id', userId);
};

export const syncProfiles = async (users: User[]) => {
  if (!supabase) return;
  if (!users || users.length === 0) return;
  setLocalUsers(users);
  await saveUsersToSettings(users);

  const invalidIds = users.filter(u => !isUuid(u.id));
  if (invalidIds.length > 0) {
    console.warn('[PROFILES SYNC] Skipping users with invalid uuid ids:', invalidIds.map(u => u.id));
  }
  const syncableUsers = users.filter(u => isUuid(u.id));
  if (syncableUsers.length === 0) return;
  const payload = syncableUsers.map(u => ({
    id: u.id,
    name: u.name,
    role: u.role,
    avatar_url: u.avatar,
    expiration_date: u.expirationDate ? u.expirationDate.toISOString() : null,
    is_online: u.isOnline
  }));
  const { error } = await supabase.from('profiles').upsert(payload);
  if (error) {
    if ((error as any)?.code === '23503') {
      markProfilesRequireAuth();
      console.warn(
        '[PROFILES SYNC] FK violation: profiles.id requires an auth.users record. ' +
        'I login locali non possono essere salvati su Supabase senza creare utenti Auth.'
      );
    } else {
      console.warn('[PROFILES SYNC] Failed to sync profiles:', error);
    }
  } else {
    console.log('[PROFILES SYNC] Profiles synced:', users.length);
  }
};

// 3. ROAD BLOCKS
export const fetchRoadBlocks = async (): Promise<RoadBlock[]> => {
  const localBlocks = getLocal('follonica_roadblocks', []).map((b: any) => ({ ...b, createdAt: new Date(b.createdAt) }));
  if (!supabase) {
     return localBlocks;
  }
  const { data, error } = await supabase.from('road_blocks').select('*');
  if (error) return localBlocks;
  const remoteBlocks = (data || []).map(mapRoadBlockFromDB);
  const remoteIds = new Set(remoteBlocks.map((block) => block.id));
  const localOnlyBlocks = localBlocks.filter((block) => !remoteIds.has(block.id));
  return [...remoteBlocks, ...localOnlyBlocks];
};

export const saveRoadBlock = async (block: RoadBlock) => {
  if (!supabase) {
     const blocks = getLocal('follonica_roadblocks');
     const idx = blocks.findIndex((b:any) => b.id === block.id);
     let updatedBlocks;
     if (idx >= 0) {
        updatedBlocks = [...blocks];
        updatedBlocks[idx] = block;
     } else {
        updatedBlocks = [...blocks, block];
     }
     setLocal('follonica_roadblocks', updatedBlocks);
     return;
  }
  const { error } = await supabase.from('road_blocks').upsert({
    id: block.id,
    points: block.points,
    type: block.type,
    reason: block.reason,
    created_at: block.createdAt.toISOString()
  });
  if (error) console.error(error);
};

export const deleteRoadBlock = async (id: string) => {
  if (!supabase) {
     const blocks = getLocal('follonica_roadblocks');
     setLocal('follonica_roadblocks', blocks.filter((b:any) => b.id !== id));
     return;
  }
  await supabase.from('road_blocks').delete().eq('id', id);
};

// 4. MESSAGES
export const fetchMessages = async (): Promise<Message[]> => {
  const localMessages = getLocal('follonica_messages', []).map((m: any) => ({...m, timestamp: new Date(m.timestamp)}));

  if (!supabase) {
     console.log('[FETCH_MESSAGES] LocalStorage fallback - loaded', localMessages.length, 'messages');
     return localMessages;
  }
  try {
    const { data, error } = await supabase.from('messages').select('*').order('created_at', { ascending: true });
    if (error) {
      console.warn('[FETCH_MESSAGES] ⚠️ Supabase query error:', error.message);
      console.log('[FETCH_MESSAGES] Fallback to LocalStorage - loaded', localMessages.length, 'messages');
      return localMessages;
    }
    
    const remoteMessages = data.map((m: any) => ({
      id: m.id,
      senderId: m.sender_id,
      taskId: m.task_id,
      text: m.text,
      isSystem: m.is_system,
      channel: m.channel || 'STANDARD',
      timestamp: new Date(m.created_at)
    }));

    const remoteMessageIds = new Set(remoteMessages.map(m => m.id));
    const localOnlyMessages = localMessages.filter(m => !remoteMessageIds.has(m.id));

    if (localOnlyMessages.length > 0) {
      console.log(`[FETCH_MESSAGES] ✅ Merged ${remoteMessages.length} remote messages with ${localOnlyMessages.length} local-only messages.`);
      const finalMessages = [...remoteMessages, ...localOnlyMessages].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
      
      // Update local storage to only contain the messages that are still local-only
      setLocal('follonica_messages', finalMessages.filter(m => localOnlyMessages.some(l => l.id === m.id)));

      return finalMessages;
    }

    console.log('[FETCH_MESSAGES] ✅ Loaded', data.length, 'messages from Supabase');
    if (localMessages.length > 0) {
        setLocal('follonica_messages', []);
    }
    return remoteMessages;

  } catch (e) {
    console.error('[FETCH_MESSAGES] ❌ Exception:', e);
    return localMessages;
  }
};

export const sendMessage = async (msg: Message) => {
  if (!supabase) {
     const msgs = getLocal('follonica_messages');
     const updatedMsgs = [...msgs, msg];
     setLocal('follonica_messages', updatedMsgs);
     console.log('[LOCAL MESSAGE] Saved to localStorage:', msg.id);
     return msg; 
  }
  let { data, error } = await supabase.from('messages').insert({
    id: msg.id,
    sender_id: msg.senderId,
    task_id: msg.taskId,
    text: msg.text,
    channel: msg.channel,
    created_at: new Date().toISOString()
  }).select().single();

  // Compatibilità schema: se la colonna id non accetta valori client-side, ritenta senza id.
  if (error && (error.code === '22P02' || error.code === '23502')) {
    const retry = await supabase.from('messages').insert({
      sender_id: msg.senderId,
      task_id: msg.taskId,
      text: msg.text,
      channel: msg.channel,
      created_at: new Date().toISOString()
    }).select().single();
    data = retry.data;
    error = retry.error;
  }
  
  if(error) { 
     console.warn('[MESSAGE DB ERROR] Falling back to localStorage:', error);
     // FALLBACK: Salva in localStorage se il DB fallisce
     const msgs = getLocal('follonica_messages');
     const updatedMsgs = [...msgs, msg];
     setLocal('follonica_messages', updatedMsgs);
     console.log('[MESSAGE FALLBACK] Saved to localStorage:', msg.id);
     return msg;
  }
  return { ...msg, id: data.id, timestamp: new Date(data.created_at) };
};

export const deleteShift = async (shiftId: string) => {
  if (!supabase) {
    const shifts = getLocal('follonica_shifts', []);
    setLocal('follonica_shifts', shifts.filter((s: any) => s.id !== shiftId));
    return;
  }
  const { error } = await supabase.from('shifts').delete().eq('id', shiftId);
  if (error) {
    console.error('Error deleting shift:', error);
    throw error;
  }
};

// 5. SHIFTS
export const fetchShifts = async (): Promise<Shift[]> => {
  const localShifts = getLocal('follonica_shifts', []);
  if (!supabase) return localShifts;
  const { data, error } = await supabase.from('shifts').select('*');
  if(error) { console.error(error); return localShifts; }
  const remoteShifts = data.map((s:any) => ({
     id: s.id,
     dateString: s.date_string,
     type: s.type,
     assignedTeamId: s.assigned_team_id,
     overrides: s.overrides,
     assignedPoliceIds: s.assigned_police_ids,
     assignedPoliceNames: s.assigned_police_names
  }));
  const remoteIds = new Set(remoteShifts.map((shift) => shift.id));
  const localOnlyShifts = localShifts.filter((shift: Shift) => !remoteIds.has(shift.id));
  return [...remoteShifts, ...localOnlyShifts];
};

export const saveShift = async (shift: Shift) => {
  if (!supabase) {
     const shifts = getLocal('follonica_shifts', []);
     const idx = shifts.findIndex((s:any) => s.id === shift.id);
     let updatedShifts;
     if (idx >= 0) {
        updatedShifts = [...shifts];
        updatedShifts[idx] = shift;
     } else {
        updatedShifts = [...shifts, shift];
     }
     setLocal('follonica_shifts', updatedShifts);
     return;
  }
  await supabase.from('shifts').upsert({
     id: shift.id,
     date_string: shift.dateString,
     type: shift.type,
     assigned_team_id: shift.assignedTeamId,
     overrides: shift.overrides,
     assigned_police_ids: shift.assignedPoliceIds,
     assigned_police_names: shift.assignedPoliceNames
  });
};

// 6. FIXED TEAMS
export const fetchFixedTeams = async (): Promise<FixedMaintenanceTeam[]> => {
  const localTeams = (getLocal('follonica_fixed_teams', INITIAL_FIXED_TEAMS) as FixedMaintenanceTeam[])
    .map(normalizeFixedTeam);
  if (!supabase) return localTeams;
  const { data, error } = await supabase.from('fixed_teams').select('*');
  if (error) return localTeams;
  if (!data || data.length === 0) return localTeams;

  const remoteTeams = data.map((t:any) => normalizeFixedTeam({
     id: t.id,
     name: t.name,
     color: t.color,
     members: t.members,
     operator1Absences: t.operator1_absences ?? t.operator1Absences,
     operator2Absences: t.operator2_absences ?? t.operator2Absences,
  }));

  const localById = new Map(localTeams.map((team) => [team.id, team]));
  const mergedTeams = remoteTeams.map((team) => {
    const local = localById.get(team.id);
    return {
      ...team,
      operator1Absences: (team.operator1Absences && team.operator1Absences.length > 0)
        ? team.operator1Absences
        : (local?.operator1Absences || []),
      operator2Absences: (team.operator2Absences && team.operator2Absences.length > 0)
        ? team.operator2Absences
        : (local?.operator2Absences || []),
    };
  });

  const remoteIds = new Set(mergedTeams.map((team) => team.id));
  const localOnlyTeams = localTeams.filter((team) => !remoteIds.has(team.id));
  const finalTeams = [...mergedTeams, ...localOnlyTeams];
  setLocal('follonica_fixed_teams', finalTeams);
  return finalTeams;
};

export const saveFixedTeam = async (team: FixedMaintenanceTeam) => {
  const teams = (getLocal('follonica_fixed_teams', INITIAL_FIXED_TEAMS) as FixedMaintenanceTeam[])
    .map(normalizeFixedTeam);
  const normalizedTeam = normalizeFixedTeam(team);
  const idx = teams.findIndex((t:any) => t.id === normalizedTeam.id);
  let updatedTeams;
  if(idx >= 0) {
     updatedTeams = [...teams];
     updatedTeams[idx] = normalizedTeam;
  } else {
     updatedTeams = [...teams, normalizedTeam];
  }
  setLocal('follonica_fixed_teams', updatedTeams);

  if (!supabase) {
     return;
  }

  const payloadWithAbsences = {
     id: normalizedTeam.id,
     name: normalizedTeam.name,
     color: normalizedTeam.color,
     members: normalizedTeam.members,
     operator1_absences: normalizedTeam.operator1Absences || [],
     operator2_absences: normalizedTeam.operator2Absences || [],
  };

  const { error } = await supabase.from('fixed_teams').upsert(payloadWithAbsences);
  if (!error) return;

  await supabase.from('fixed_teams').upsert({
     id: team.id,
     name: team.name,
     color: team.color,
     members: team.members
  });
};

/**
 * Reset completo dati di Reperibilità:
 * - cancella tutti i turni (incluse assegnazioni Polizia)
 * - azzera i nominativi dentro i contenitori delle squadre
 */
export const clearAvailabilityPersistence = async (
  sourceTeams: FixedMaintenanceTeam[] = INITIAL_FIXED_TEAMS
): Promise<{ clearedShifts: number; resetTeams: number }> => {
  const baseTeams = sourceTeams.length > 0 ? sourceTeams : INITIAL_FIXED_TEAMS;
  const emptyTeams = baseTeams.map(team => ({
    ...team,
    members: { ...EMPTY_TEAM_MEMBERS },
  }));

  if (!supabase) {
    const existingShifts = getLocal('follonica_shifts', []);
    setLocal('follonica_shifts', []);
    setLocal('follonica_fixed_teams', emptyTeams);
    return { clearedShifts: existingShifts.length, resetTeams: emptyTeams.length };
  }

  let remoteShiftCount = 0;
  const { count, error: shiftsCountError } = await supabase
    .from('shifts')
    .select('id', { count: 'exact', head: true });
  if (shiftsCountError) {
    console.warn('Unable to count shifts before availability reset:', shiftsCountError);
  } else {
    remoteShiftCount = count || 0;
  }

  const { error: shiftsDeleteError } = await supabase
    .from('shifts')
    .delete()
    .not('id', 'is', null);
  if (shiftsDeleteError) {
    console.error('Error clearing shifts during availability reset:', shiftsDeleteError);
    throw shiftsDeleteError;
  }

  const payload = emptyTeams.map(team => ({
    id: team.id,
    name: team.name,
    color: team.color,
    members: team.members,
    operator1_absences: [],
    operator2_absences: [],
  }));

  const { error: teamsResetError } = await supabase
    .from('fixed_teams')
    .upsert(payload);
  if (teamsResetError) {
    console.error('Error resetting fixed teams during availability reset:', teamsResetError);
    throw teamsResetError;
  }

  return { clearedShifts: remoteShiftCount, resetTeams: emptyTeams.length };
};

// 7. INTERVENTION TYPES
export const fetchInterventionTypes = async (): Promise<InterventionTypeDefinition[]> => {
  const localTypes = getLocal('follonica_types', INITIAL_INTERVENTION_TYPES);
  if(!supabase) return localTypes;
  try {
    const { data, error } = await supabase.from('intervention_types').select('*');
    if(error) {
      console.warn('Supabase intervention_types unavailable, using localStorage/initial:', error);
      return localTypes;
    }
    const remoteTypes = (data || []) as InterventionTypeDefinition[];
    // Se il database è vuoto, usa i tipi iniziali/locali
    if(remoteTypes.length === 0) return localTypes;

    // Merge: preserva tipi locali non presenti nel DB (utile per test locali)
    const remoteIds = new Set(remoteTypes.map(t => t.id));
    const merged = [
      ...remoteTypes,
      ...localTypes.filter(t => !remoteIds.has(t.id))
    ];
    setLocal('follonica_types', merged);
    return merged;
  } catch (e) {
    console.warn('Error fetching intervention types, using localStorage/initial:', e);
    return localTypes;
  }
};

export const saveInterventionType = async (type: InterventionTypeDefinition) => {
  const types = getLocal('follonica_types', INITIAL_INTERVENTION_TYPES);
  const idx = types.findIndex((t:any) => t.id === type.id);
  let updatedTypes;
  if(idx >= 0) {
     updatedTypes = [...types];
     updatedTypes[idx] = type;
  } else {
     updatedTypes = [...types, type];
  }
  setLocal('follonica_types', updatedTypes);

  if(!supabase) return;
  try {
     const { error } = await supabase.from('intervention_types').upsert(type);
     if (error) {
        console.warn('Error saving intervention type to Supabase (saved to localStorage):', error);
     }
  } catch (e) {
     console.warn('Error saving intervention type to Supabase (saved to localStorage):', e);
  }
};

export const deleteInterventionType = async (id: string) => {
   if(!supabase) {
      const types = getLocal('follonica_types', INITIAL_INTERVENTION_TYPES);
      setLocal('follonica_types', types.filter((t:any) => t.id !== id));
      return;
   }
   await supabase.from('intervention_types').delete().eq('id', id);
};

// 8. APP SETTINGS (EMAIL + SECURITY)
export const fetchEmailSettings = async (): Promise<EmailSettings> => {
   if(!supabase) return normalizeEmailSettings(getLocal('follonica_email_settings', INITIAL_EMAIL_SETTINGS));
   try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('value')
        .eq('setting_key', 'email_settings')
        .limit(1)
        .maybeSingle();
      if (error) {
         console.warn('Supabase app_settings unavailable, using localStorage:', error);
         return normalizeEmailSettings(getLocal('follonica_email_settings', INITIAL_EMAIL_SETTINGS));
      }
      return normalizeEmailSettings(data?.value);
   } catch (e) {
      console.warn('Error fetching email settings, using localStorage:', e);
      return normalizeEmailSettings(getLocal('follonica_email_settings', INITIAL_EMAIL_SETTINGS));
   }
};

export const saveEmailSettings = async (settings: EmailSettings) => {
   const safeSettings = normalizeEmailSettings(settings);
   setLocal('follonica_email_settings', safeSettings);
   if(!supabase) return;
   try {
      await supabase
        .from('app_settings')
        .upsert({ setting_key: 'email_settings', value: safeSettings }, { onConflict: 'setting_key' });
   } catch (e) {
      console.warn('Error saving email settings to Supabase, saved to localStorage:', e);
   }
};

export const fetchSecurityPassword = async (): Promise<string> => {
   if(!supabase) return getLocal('follonica_sec_pass', 'admin');
   try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('value')
        .eq('setting_key', 'security_password')
        .limit(1)
        .maybeSingle();
      if (error) {
         console.warn('Supabase security_password unavailable, using localStorage:', error);
         return getLocal('follonica_sec_pass', 'admin');
      }
      return data?.value || 'admin';
   } catch (e) {
      console.warn('Error fetching security password, using localStorage:', e);
      return getLocal('follonica_sec_pass', 'admin');
   }
};

export const saveSecurityPassword = async (pass: string) => {
   setLocal('follonica_sec_pass', pass);
   if(!supabase) return;
   try {
      await supabase
        .from('app_settings')
        .upsert({ setting_key: 'security_password', value: pass }, { onConflict: 'setting_key' });
   } catch (e) {
      console.warn('Error saving security password to Supabase, saved to localStorage:', e);
   }
};

// 8b. PERSONALIZZAZIONE CENTRALE (SYNC CROSS-DEVICE)
export const fetchVolunteerTeams = async (): Promise<VolunteerTeam[]> => {
   const localTeams = (getLocal('follonica_volunteer_teams', INITIAL_TEAMS) as VolunteerTeam[])
      .map(normalizeVolunteerTeam)
      .filter(isValidVolunteerTeam);
   if (!supabase) return localTeams;
   const { items, hasSetting } = await fetchArraySetting<VolunteerTeam>(
      VOLUNTEER_TEAMS_SETTING_KEY,
      normalizeVolunteerTeam
   );
   if (hasSetting) {
      const safe = items.filter(isValidVolunteerTeam);
      setLocal('follonica_volunteer_teams', safe);
      return safe;
   }
   if (localTeams.length > 0) {
      await saveArraySetting(VOLUNTEER_TEAMS_SETTING_KEY, localTeams);
   }
   return localTeams;
};

export const saveVolunteerTeams = async (teams: VolunteerTeam[]) => {
   const safe = teams.filter(isValidVolunteerTeam);
   setLocal('follonica_volunteer_teams', safe);
   if (!supabase) return;
   await saveArraySetting(VOLUNTEER_TEAMS_SETTING_KEY, safe);
};

export const fetchMunicipalWorkers = async (): Promise<Personnel[]> => {
   const hasExplicitLocalWorkers = hasExplicitLocalValue('follonica_municipal_workers');
   const isWorkersEmptyLocked = hasExplicitLocalValue(WORKERS_EMPTY_LOCK_KEY);
   const localWorkers = (getLocal('follonica_municipal_workers', INITIAL_WORKERS) as Personnel[])
      .map(normalizePersonnel)
      .filter(isValidPersonnel);
   const sanitizedLocalWorkers = isLegacySeedMunicipalWorkers(localWorkers) ? [] : localWorkers;
   if (sanitizedLocalWorkers.length !== localWorkers.length) {
      setLocal('follonica_municipal_workers', sanitizedLocalWorkers);
   }
   if (!supabase) {
      if (isWorkersEmptyLocked) {
         setLocal('follonica_municipal_workers', []);
         return [];
      }
      return sanitizedLocalWorkers;
   }

   // In modalità online, il lock locale non deve impedire
   // la propagazione dei dati remoti verso l'app.
   if (isWorkersEmptyLocked) {
      try {
         localStorage.removeItem(WORKERS_EMPTY_LOCK_KEY);
      } catch (e) {
         console.warn('[MUNICIPAL_WORKERS] Unable to clear stale empty lock:', e);
      }
   }

   const { items, hasSetting } = await fetchArraySetting<Personnel>(
      MUNICIPAL_WORKERS_SETTING_KEY,
      normalizePersonnel
   );
   if (hasSetting) {
      const safe = items.filter(isValidPersonnel);
      const sanitizedSafe = isLegacySeedMunicipalWorkers(safe) ? [] : safe;
      if (sanitizedSafe.length !== safe.length) {
         await saveArraySetting(MUNICIPAL_WORKERS_SETTING_KEY, sanitizedSafe);
      }
      setLocal('follonica_municipal_workers', sanitizedSafe);
      return sanitizedSafe;
   }
   try {
      const loginUsersState = await fetchUsersFromSettings();
      const fromLoginUsers = loginUsersState.users
         .filter((u) => normalizeRole(u.role) === Role.OPERATOR)
         .map((u) => normalizePersonnel({
            id: u.id,
            name: u.name,
            role: 'Operatore',
            phone: undefined,
         }))
         .filter(isValidPersonnel);

      if (fromLoginUsers.length > 0) {
         setLocal('follonica_municipal_workers', fromLoginUsers);
         await saveArraySetting(MUNICIPAL_WORKERS_SETTING_KEY, fromLoginUsers);
         return fromLoginUsers;
      }
   } catch (e) {
      console.warn('[MUNICIPAL_WORKERS] Bootstrap from login_users failed:', e);
   }

   try {
      const { data, error } = await supabase.from('profiles').select('id,name,role');
      if (!error && Array.isArray(data)) {
         const fromProfiles = data
            .filter((u: any) => !isAnonymousProfileRow(u))
            .filter((u: any) => normalizeRole(u?.role) === Role.OPERATOR)
            .map((u: any) => normalizePersonnel({
               id: u.id,
               name: u.name,
               role: 'Operatore',
               phone: undefined,
            }))
            .filter(isValidPersonnel);

         if (fromProfiles.length > 0) {
            setLocal('follonica_municipal_workers', fromProfiles);
            await saveArraySetting(MUNICIPAL_WORKERS_SETTING_KEY, fromProfiles);
            return fromProfiles;
         }
      }
   } catch (e) {
      console.warn('[MUNICIPAL_WORKERS] Bootstrap from profiles failed:', e);
   }

   if (sanitizedLocalWorkers.length > 0) {
      await saveArraySetting(MUNICIPAL_WORKERS_SETTING_KEY, sanitizedLocalWorkers);
      return sanitizedLocalWorkers;
   }

   // Se esiste una configurazione locale esplicita vuota e lato server è vuoto,
   // rispettiamo lo stato locale.
   if (hasExplicitLocalWorkers) {
      setLocal('follonica_municipal_workers', []);
      return [];
   }

   setLocal('follonica_municipal_workers', []);
   return [];
};

export const saveMunicipalWorkers = async (workers: Personnel[]) => {
   const safe = workers.filter(isValidPersonnel);
   setLocal('follonica_municipal_workers', safe);
   if (!supabase) return;
   await saveArraySetting(MUNICIPAL_WORKERS_SETTING_KEY, safe);
};

export const fetchPoliceOfficers = async (): Promise<Personnel[]> => {
   const localPolice = (getLocal('follonica_police_officers', INITIAL_POLICE) as Personnel[])
      .map(normalizePersonnel)
      .filter(isValidPersonnel);
   if (!supabase) return localPolice;
   const { items, hasSetting } = await fetchArraySetting<Personnel>(
      POLICE_OFFICERS_SETTING_KEY,
      normalizePersonnel
   );
   if (hasSetting) {
      const safe = items.filter(isValidPersonnel);
      setLocal('follonica_police_officers', safe);
      return safe;
   }
   if (localPolice.length > 0) {
      await saveArraySetting(POLICE_OFFICERS_SETTING_KEY, localPolice);
   }
   return localPolice;
};

export const savePoliceOfficers = async (officers: Personnel[]) => {
   const safe = officers.filter(isValidPersonnel);
   setLocal('follonica_police_officers', safe);
   if (!supabase) return;
   await saveArraySetting(POLICE_OFFICERS_SETTING_KEY, safe);
};

// 9. SECTORS (DYNAMIC)
export const fetchSectors = async (): Promise<SectorDefinition[]> => {
   const localSectors = getLocal('follonica_sectors', INITIAL_SECTORS);
   if(!supabase) return localSectors;
   try {
      const { data, error } = await supabase.from('sectors').select('*');
      if(error) {
         console.warn('Supabase sectors unavailable, using localStorage/initial:', error);
         return localSectors;
      }
      const remoteSectors = (data || []) as SectorDefinition[];
      if(remoteSectors.length === 0) return localSectors;
      const remoteIds = new Set(remoteSectors.map((sector) => sector.id));
      const merged = [
        ...remoteSectors,
        ...localSectors.filter((sector: SectorDefinition) => !remoteIds.has(sector.id))
      ];
      setLocal('follonica_sectors', merged);
      return merged;
   } catch (e) {
      console.warn('Exception fetching sectors, using localStorage/initial:', e);
      return localSectors;
   }
};

export const saveSector = async (sector: SectorDefinition) => {
   const sectors = getLocal('follonica_sectors', INITIAL_SECTORS);
   const idx = sectors.findIndex((s:any) => s.id === sector.id);
   let updatedSectors;
   if(idx >= 0) {
      updatedSectors = [...sectors];
      updatedSectors[idx] = sector;
   } else {
      updatedSectors = [...sectors, sector];
   }
   setLocal('follonica_sectors', updatedSectors);
   
   if(!supabase) return;
   try {
      const { error } = await supabase.from('sectors').upsert(sector);
      if (error) throw error;
   } catch (e) {
      console.warn('Error saving sector to Supabase (saved to localStorage):', e);
      throw e;
   }
};

export const deleteSector = async (id: string) => {
   const sectors = getLocal('follonica_sectors', INITIAL_SECTORS);
   setLocal('follonica_sectors', sectors.filter((s:any) => s.id !== id));
   
   if(!supabase) return;
   try {
      await supabase.from('sectors').delete().eq('id', id);
   } catch (e) {
      console.warn('Error deleting sector from Supabase (deleted from localStorage):', e);
   }
};

// 10. QUALIFICATIONS (DYNAMIC)
export const fetchQualifications = async (): Promise<Qualification[]> => {
   const localQualificationsRaw = getLocal('follonica_qualifications', INITIAL_QUALIFICATIONS) as Qualification[];
   const localQualifications = sanitizeQualifications(localQualificationsRaw);
   if (localQualifications.length !== localQualificationsRaw.length) {
      setLocal('follonica_qualifications', localQualifications);
   }
   if(!supabase) return localQualifications;
   try {
      const { data, error } = await supabase.from('qualifications').select('*');
      if(error) {
         console.warn('Qualifications table not found or error:', error.message);
         return localQualifications;
      }
      const remoteQualificationsRaw = (data || []) as Qualification[];
      const remoteQualifications = sanitizeQualifications(remoteQualificationsRaw);

      if (remoteQualifications.length !== remoteQualificationsRaw.length) {
         const removedIds = remoteQualificationsRaw
            .filter((q) => !remoteQualifications.some((kept) => kept.id === q.id))
            .map((q) => q.id);
         if (removedIds.length > 0) {
            Promise.all(removedIds.map((id) => supabase.from('qualifications').delete().eq('id', id))).catch((e) => {
               console.warn('Unable to cleanup removed default qualifications on Supabase:', e);
            });
         }
      }

      if(remoteQualifications.length === 0) return localQualifications;
      const remoteIds = new Set(remoteQualifications.map((qualification) => qualification.id));
      const merged = [
        ...remoteQualifications,
        ...localQualifications.filter((qualification: Qualification) => !remoteIds.has(qualification.id))
      ];
      setLocal('follonica_qualifications', merged);
      return merged;
   } catch (e) {
      console.warn('Exception fetching qualifications:', e);
      return localQualifications;
   }
};

export const saveQualification = async (qual: Qualification) => {
   const quals = getLocal('follonica_qualifications', INITIAL_QUALIFICATIONS);
   const idx = quals.findIndex((q:any) => q.id === qual.id);
   let updatedQuals;
   if(idx >= 0) {
      updatedQuals = [...quals];
      updatedQuals[idx] = qual;
   } else {
      updatedQuals = [...quals, qual];
   }
   setLocal('follonica_qualifications', updatedQuals);

   if(!supabase) return;
   try {
      const { error } = await supabase.from('qualifications').upsert(qual);
      if (error) throw error;
   } catch (e) {
      console.warn('Exception saving qualification (saved to localStorage):', e);
      throw e;
   }
};

export const deleteQualification = async (id: string) => {
   if(!supabase) {
      const quals = getLocal('follonica_qualifications', INITIAL_QUALIFICATIONS);
      setLocal('follonica_qualifications', quals.filter((q:any) => q.id !== id));
      return;
   }
   try {
      await supabase.from('qualifications').delete().eq('id', id);
   } catch (e) {
      console.warn('Exception deleting qualification:', e);
   }
};

// 11. AUDIT LOGS (PERSISTENT)
export const fetchLogs = async (): Promise<UserLog[]> => {
    if (!supabase || userLogsTableUnavailable) {
        return readLocalLogs();
    }
    try {
        const { data, error } = await supabase.from('user_logs').select('*').order('created_at', { ascending: false });
        if (error) {
            if (isMissingUserLogsTableError(error)) {
                markUserLogsTableUnavailable();
                console.warn("Supabase table 'user_logs' not found (PGRST205). Falling back to local logs.");
                return readLocalLogs();
            }
            console.error('Error fetching logs:', error);
            return [];
        }
        return (data || []).map((l: any) => ({
            id: l.id,
            userId: l.user_id,
            action: l.action as any,
            details: l.details,
            timestamp: new Date(l.created_at)
        }));
    } catch (error) {
        if (isMissingUserLogsTableError(error)) {
            markUserLogsTableUnavailable();
            console.warn("Supabase table 'user_logs' not found (PGRST205). Falling back to local logs.");
            return readLocalLogs();
        }
        console.error('Error fetching logs:', error);
        return [];
    }
};

export const saveLog = async (log: UserLog) => {
    // ✅ Validazione: se user_id è assente, salva localmente per evitare errori FK
    if (!log.userId || !isUuid(log.userId)) {
        console.warn('[LOG] ⚠️  Invalid user_id, saving locally only:', log.action);
        writeLocalLog(log);
        return;
    }

    if (!supabase || userLogsTableUnavailable) {
        writeLocalLog(log);
        return;
    }
    try {
        const { error } = await supabase.from('user_logs').insert({
            id: log.id,
            user_id: log.userId,
            action: log.action,
            details: log.details,
            created_at: log.timestamp.toISOString()
        });
        if (error) {
            if (isMissingUserLogsTableError(error)) {
                markUserLogsTableUnavailable();
                console.warn("Supabase table 'user_logs' not found (PGRST205). Saving log locally.");
                writeLocalLog(log);
                return;
            }
            console.error('Error saving log:', error);
            // Non fall back su localStorage per errori di inserimento (potrebbe essere constraint)
            writeLocalLog(log);
        }
    } catch (error) {
        if (isMissingUserLogsTableError(error)) {
            markUserLogsTableUnavailable();
            console.warn("Supabase table 'user_logs' not found (PGRST205). Saving log locally.");
            writeLocalLog(log);
            return;
        }
        console.error('Error saving log:', error);
        // Fallback su localStorage
        writeLocalLog(log);
    }
};

// --- REALTIME SUBSCRIPTIONS ---
export const subscribeToRealtime = (
  onTaskChange: (payload: any) => void,
  onMessageChange: (newMsg: Message) => void,
  onBlockChange: (payload: any) => void,
  onProfileChange: (payload: any) => void,
  onConfigChange: (payload: any) => void 
) => {
  if (!supabase) {
     const handler = (e: any) => {
        // Handle window storage event (cross-tab)
        if (e instanceof StorageEvent) {
           if (e.key === 'follonica_tasks') onTaskChange({ eventType: 'RELOAD' });
           if (e.key === 'follonica_users') onProfileChange({ eventType: 'RELOAD' });
           if (e.key === 'follonica_roadblocks') onBlockChange({ eventType: 'RELOAD' });
           if (e.key === 'follonica_types') onConfigChange({ table: 'intervention_types' });
           if (e.key === 'follonica_sectors') onConfigChange({ table: 'sectors' });
           if (e.key === 'follonica_qualifications') onConfigChange({ table: 'qualifications' });
           if (e.key === 'follonica_messages' && e.newValue) {
              try {
                const all = JSON.parse(e.newValue);
                const last = all[all.length - 1];
                if (last) onMessageChange({ ...last, timestamp: new Date(last.timestamp) });
              } catch (error) {
                console.warn('[LOCAL STORAGE SYNC] Invalid messages payload:', error);
              }
           }
           if (e.key === 'follonica_types') onConfigChange({ eventType: 'RELOAD', table: 'intervention_types' });
           if (e.key === 'follonica_sectors') onConfigChange({ eventType: 'RELOAD', table: 'sectors' });
           if (e.key === 'follonica_qualifications') onConfigChange({ eventType: 'RELOAD', table: 'qualifications' });
        }
        // Handle custom sync event (same tab)
        if (e instanceof CustomEvent && e.type === 'local-storage-sync') {
           const key = e.detail?.key;
           if (key === 'follonica_tasks') onTaskChange({ eventType: 'RELOAD' });
           if (key === 'follonica_users') onProfileChange({ eventType: 'RELOAD' });
           if (key === 'follonica_roadblocks') onBlockChange({ eventType: 'RELOAD' });
           if (key === 'follonica_types') onConfigChange({ table: 'intervention_types' });
           if (key === 'follonica_sectors') onConfigChange({ table: 'sectors' });
           if (key === 'follonica_qualifications') onConfigChange({ table: 'qualifications' });
           if (key === 'follonica_messages') {
              const all = getLocal('follonica_messages', []);
              const last = all[all.length - 1];
              if (last) onMessageChange({ ...last, timestamp: new Date(last.timestamp) });
           }
           if (key === 'follonica_types') onConfigChange({ eventType: 'RELOAD', table: 'intervention_types' });
           if (key === 'follonica_sectors') onConfigChange({ eventType: 'RELOAD', table: 'sectors' });
           if (key === 'follonica_qualifications') onConfigChange({ eventType: 'RELOAD', table: 'qualifications' });
        }
     };
     window.addEventListener('storage', handler);
     window.addEventListener('local-storage-sync', handler as any);
     return { 
        unsubscribe: () => { 
           window.removeEventListener('storage', handler); 
           window.removeEventListener('local-storage-sync', handler as any);
        }
     };
  }

  const channelName = `main-channel-${Date.now()}-${++realtimeChannelCounter}`;
  const channel = supabase
    .channel(channelName, {
      config: {
        broadcast: { self: true }, 
        presence: { key: 'user' },
      },
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, (payload) => {
        try {
          onTaskChange(payload);
        } catch (error) {
          console.error('[REALTIME] Error handling task change:', error);
        }
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        try {
          onMessageChange({
              id: payload.new.id,
              senderId: payload.new.sender_id,
              taskId: payload.new.task_id,
              text: payload.new.text,
              channel: payload.new.channel,
              timestamp: new Date(payload.new.created_at)
          });
        } catch (error) {
          console.error('[REALTIME] Error handling message insert:', error);
        }
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, (payload) => {
        try {
          // Ricarica tutti i messaggi quando uno viene eliminato
          
        } catch (error) {
          console.error('[REALTIME] Error handling message delete:', error);
        }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'road_blocks' }, (payload) => {
        try {
          onBlockChange(payload);
        } catch (error) {
          console.error('[REALTIME] Error handling road block change:', error);
        }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, (payload) => {
        try {
          onProfileChange(payload);
        } catch (error) {
          console.error('[REALTIME] Error handling profile change:', error);
        }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'shifts' }, (payload) => {
        try {
          onConfigChange({...payload, table: 'shifts'});
        } catch (error) {
          console.error('[REALTIME] Error handling shift change:', error);
        }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'fixed_teams' }, (payload) => {
        try {
          onConfigChange({...payload, table: 'fixed_teams'});
        } catch (error) {
          console.error('[REALTIME] Error handling fixed_teams change:', error);
        }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'intervention_types' }, (payload) => {
        try {
          onConfigChange({...payload, table: 'intervention_types'});
        } catch (error) {
          console.error('[REALTIME] Error handling intervention_types change:', error);
        }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'app_settings' }, (payload) => {
        try {
          onConfigChange({...payload, table: 'app_settings'});
        } catch (error) {
          console.error('[REALTIME] Error handling app_settings change:', error);
        }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sectors' }, (payload) => {
        try {
          onConfigChange({...payload, table: 'sectors'});
        } catch (error) {
          console.error('[REALTIME] Error handling sectors change:', error);
        }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'qualifications' }, (payload) => {
        try {
          onConfigChange({...payload, table: 'qualifications'});
        } catch (error) {
          console.error('[REALTIME] Error handling qualifications change:', error);
        }
    });

 // Subscribe to the channel
  channel.subscribe((status) => {
    if (status === 'CHANNEL_ERROR') {
      console.error('[REALTIME] ❌ Error subscribing to channel');
    } else if (status === 'CLOSED') {
      
    }
  });

  return channel;
};

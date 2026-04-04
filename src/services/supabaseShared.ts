import { INITIAL_EMAIL_SETTINGS } from '../data/constants';
import {
  EmailSettings,
  FixedMaintenanceTeam,
  OperatorAbsence,
  Personnel,
  Qualification,
  User,
  VolunteerTeam
} from '../types';

export const getLocal = (key: string, def: any = []) => {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return def;
    return JSON.parse(stored);
  } catch (e) {
    console.error(`Error reading ${key} from localStorage`, e);
    return def;
  }
};

export const setLocal = (key: string, data: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('local-storage-sync', { detail: { key } }));
  } catch (e) {
    console.error(`Error writing ${key} to localStorage`, e);
  }
};

export const setLocalUsers = (users: User[]) => {
  try {
    const dedupedUsers = Array.from(
      new Map(users.map(u => [u.id, u])).values()
    );
    setLocal('follonica_users', dedupedUsers);
  } catch (e) {
    console.error('Error setting users to localStorage', e);
  }
};

export const hasExplicitLocalValue = (key: string): boolean => {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
};

export const WORKERS_EMPTY_LOCK_KEY = 'follonica_municipal_workers_lock_empty';

export const normalizePersonnel = (value: any): Personnel => ({
  id: typeof value?.id === 'string' ? value.id : '',
  name: typeof value?.name === 'string' && value.name.trim() ? value.name.trim() : 'Operatore',
  role: typeof value?.role === 'string' && value.role.trim() ? value.role.trim() : 'Operatore',
  phone: typeof value?.phone === 'string' && value.phone.trim() ? value.phone.trim() : undefined,
});

export const isValidPersonnel = (value: Personnel) => typeof value.id === 'string' && value.id.trim().length > 0;

const LEGACY_SEED_WORKER_NAMES = new Set([
  'Giuseppe Verdi',
  'Antonio Esposito',
  'Roberto Neri',
  'Franco Bianchi',
]);

export const isLegacySeedMunicipalWorkers = (workers: Personnel[]) =>
  workers.length === LEGACY_SEED_WORKER_NAMES.size &&
  workers.every((w) => LEGACY_SEED_WORKER_NAMES.has((w.name || '').trim()));

const REMOVED_DEFAULT_QUALIFICATION_NAMES = new Set([
  'operaio specializzato arredi',
  'addetto alle pulizie',
  'facchino / logistica',
]);

export const sanitizeQualifications = (items: Qualification[]): Qualification[] =>
  items.filter((q) => {
    const name = typeof q?.name === 'string' ? q.name.trim().toLowerCase() : '';
    return !REMOVED_DEFAULT_QUALIFICATION_NAMES.has(name);
  });

export const normalizeVolunteerTeam = (value: any): VolunteerTeam => {
  const normalizedMembers = Array.isArray(value?.members)
    ? value.members.map(normalizePersonnel).filter(isValidPersonnel)
    : [];
  const normalizedVehicles = Array.isArray(value?.availableVehicles)
    ? value.availableVehicles.filter((v: any) => typeof v === 'string')
    : [];
  return {
    id: typeof value?.id === 'string' ? value.id : '',
    name: typeof value?.name === 'string' && value.name.trim() ? value.name.trim() : 'Squadra',
    type: (value?.type || 'OTHER') as VolunteerTeam['type'],
    status: (value?.status || 'AVAILABLE') as VolunteerTeam['status'],
    currentTaskId: typeof value?.currentTaskId === 'string' ? value.currentTaskId : undefined,
    members: normalizedMembers,
    availableVehicles: normalizedVehicles,
    color: typeof value?.color === 'string' ? value.color : undefined,
  };
};

export const isValidVolunteerTeam = (value: VolunteerTeam) => typeof value.id === 'string' && value.id.trim().length > 0;

export const normalizeOperatorAbsence = (value: any): OperatorAbsence => ({
  id: typeof value?.id === 'string' && value.id.trim() ? value.id : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  startDate: value?.startDate ? new Date(value.startDate) : new Date(),
  endDate: value?.endDate ? new Date(value.endDate) : new Date(),
  type: value?.type === 'VACATION' || value?.type === 'OTHER' ? value.type : 'ILLNESS',
  reason: typeof value?.reason === 'string' && value.reason.trim() ? value.reason.trim() : undefined,
});

export const normalizeFixedTeam = (value: any): FixedMaintenanceTeam => ({
  id: typeof value?.id === 'string' ? value.id : '',
  name: typeof value?.name === 'string' && value.name.trim() ? value.name.trim() : 'Squadra',
  color: typeof value?.color === 'string' && value.color.trim() ? value.color : '#94a3b8',
  members: {
    operator1Id: typeof value?.members?.operator1Id === 'string' ? value.members.operator1Id : null,
    operator1Name: typeof value?.members?.operator1Name === 'string' ? value.members.operator1Name : '',
    operator1Phone: typeof value?.members?.operator1Phone === 'string' ? value.members.operator1Phone : '',
    operator1Qual: typeof value?.members?.operator1Qual === 'string' ? value.members.operator1Qual : '',
    operator2Id: typeof value?.members?.operator2Id === 'string' ? value.members.operator2Id : null,
    operator2Name: typeof value?.members?.operator2Name === 'string' ? value.members.operator2Name : '',
    operator2Phone: typeof value?.members?.operator2Phone === 'string' ? value.members.operator2Phone : '',
    operator2Qual: typeof value?.members?.operator2Qual === 'string' ? value.members.operator2Qual : '',
  },
  operator1Absences: Array.isArray(value?.operator1Absences)
    ? value.operator1Absences.map(normalizeOperatorAbsence)
    : Array.isArray(value?.operator1_absences)
      ? value.operator1_absences.map(normalizeOperatorAbsence)
      : [],
  operator2Absences: Array.isArray(value?.operator2Absences)
    ? value.operator2Absences.map(normalizeOperatorAbsence)
    : Array.isArray(value?.operator2_absences)
      ? value.operator2_absences.map(normalizeOperatorAbsence)
      : [],
});

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isUuid = (value: any): value is string => typeof value === 'string' && UUID_RE.test(value);

export const EMPTY_TEAM_MEMBERS: FixedMaintenanceTeam['members'] = {
  operator1Id: null,
  operator1Name: '',
  operator1Phone: '',
  operator1Qual: '',
  operator2Id: null,
  operator2Name: '',
  operator2Phone: '',
  operator2Qual: '',
};

export const unwrapSupabaseError = (error: any) =>
  error && typeof error === 'object' && 'error' in error ? (error as any).error : error;

export const isMissingUserLogsTableError = (error: any) => {
  const normalizedError = unwrapSupabaseError(error);
  const code = typeof normalizedError?.code === 'string' ? normalizedError.code : '';
  const message = typeof normalizedError?.message === 'string' ? normalizedError.message : '';
  return (
    code === 'PGRST205' ||
    message.includes('public.user_logs') ||
    message.includes("'user_logs'")
  );
};

export const normalizeEmailSettings = (value: any): EmailSettings => {
  const base = INITIAL_EMAIL_SETTINGS;
  const recipients = Array.isArray(value?.recipients)
    ? value.recipients.filter((r: any) => typeof r === 'string' && r.trim())
    : base.recipients;
  const defaultTemplate =
    typeof value?.defaultTemplate === 'string' && value.defaultTemplate.trim()
      ? value.defaultTemplate
      : base.defaultTemplate;
  return { recipients, defaultTemplate };
};

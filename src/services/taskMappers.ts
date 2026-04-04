import { Priority, Task, TaskOrigin, TaskStatus } from '../types';

export const SYS_ASSIGNED_TO_PREFIX = '__SYS_ASSIGNED_TO__=';
export const SYS_CREATED_BY_PREFIX = '__SYS_CREATED_BY__=';
export const SYS_RESPONSIBLE_PREFIX = '__SYS_RESPONSIBLE__=';

const isSystemNote = (note: string) =>
  note.startsWith(SYS_ASSIGNED_TO_PREFIX) ||
  note.startsWith(SYS_CREATED_BY_PREFIX) ||
  note.startsWith(SYS_RESPONSIBLE_PREFIX);

export const extractSystemNote = (notes: any, prefix: string): string | undefined => {
  if (!Array.isArray(notes)) return undefined;
  const match = notes.find((n: any) => typeof n === 'string' && n.startsWith(prefix));
  if (!match) return undefined;
  const value = match.slice(prefix.length).trim();
  return value || undefined;
};

export const stripSystemNotes = (notes: any): string[] => {
  if (!Array.isArray(notes)) return [];
  return notes.filter((n: any) => typeof n === 'string' && !isSystemNote(n));
};

export const withSystemNotes = (
  notes: any,
  meta: { assignedTo?: string; createdBy?: string; responsibleUserId?: string }
) => {
  const base = stripSystemNotes(notes);
  if (meta.assignedTo) base.push(`${SYS_ASSIGNED_TO_PREFIX}${meta.assignedTo}`);
  if (meta.createdBy) base.push(`${SYS_CREATED_BY_PREFIX}${meta.createdBy}`);
  if (meta.responsibleUserId) base.push(`${SYS_RESPONSIBLE_PREFIX}${meta.responsibleUserId}`);
  return base;
};

export const hydrateTask = (t: any): Task => ({
  ...t,
  createdAt: new Date(t.createdAt),
  policeNotification: t.police_notification ? {
    ...t.police_notification,
    sentAt: new Date(t.police_notification.sentAt),
    declaredExecutionDate: new Date(t.police_notification.declaredExecutionDate)
  } : t.policeNotification ? {
    ...t.policeNotification,
    sentAt: new Date(t.policeNotification.sentAt),
    declaredExecutionDate: new Date(t.policeNotification.declaredExecutionDate)
  } : undefined
});

export const mapTaskFromDB = (data: any): Task => {
  const rawNotes = Array.isArray(data?.notes) ? data.notes : [];
  const assignedFromNotes = extractSystemNote(rawNotes, SYS_ASSIGNED_TO_PREFIX);
  const createdFromNotes = extractSystemNote(rawNotes, SYS_CREATED_BY_PREFIX);
  const responsibleFromNotes = extractSystemNote(rawNotes, SYS_RESPONSIBLE_PREFIX);

  return {
    id: data.id,
    title: data.title,
    description: data.description || '',
    location: data.location,
    status: data.status as TaskStatus,
    priority: data.priority as Priority,
    sector: data.sector,
    origin: data.origin as TaskOrigin,
    assignedTo: data.assigned_to || assignedFromNotes,
    assignedTeamId: data.assigned_team_id || undefined,
    assignedTeamIds: data.assigned_team_ids || [],
    createdAt: new Date(data.created_at),
    createdBy: data.created_by || createdFromNotes,
    completedAt: data.completed_at ? new Date(data.completed_at) : undefined,
    responsibleUserId: data.responsible_user_id || responsibleFromNotes,
    isEmergency: data.is_emergency,
    isSecured: data.is_secured,
    isArchived: data.is_archived,
    type: data.type,
    photos: data.photos || [],
    notes: stripSystemNotes(rawNotes),
    emergencyData: data.emergency_data,
    tacticalDeployments: data.tactical_deployments || [],
    policeNotification: data.police_notification ? {
      ...data.police_notification,
      sentAt: new Date(data.police_notification.sentAt),
      declaredExecutionDate: new Date(data.police_notification.declaredExecutionDate)
    } : undefined,
    aiReport: data.ai_report || undefined
  };
};

export const mapTaskToDB = (
  task: Task,
  resolveProfileRef: (value?: string | null) => string | null
) => ({
  id: task.id,
  title: task.title,
  description: task.description,
  location: task.location,
  status: task.status,
  priority: task.priority,
  // Normalize sector to values accepted by the DB enum (fallback to 'Altro')
  sector: ((): string => {
    const allowed = ['Strade', 'Illuminazione', 'Verde Pubblico', 'Edilizia', 'Idrico', 'Altro'];
    if (!task.sector) return 'Altro';
    if (allowed.includes(task.sector)) return task.sector;
    const s = task.sector.toLowerCase();
    if (s.includes('strad')) return 'Strade';
    if (s.includes('illumin') || s.includes('lamp')) return 'Illuminazione';
    if (s.includes('verde')) return 'Verde Pubblico';
    if (s.includes('idric') || s.includes('allag')) return 'Idrico';
    if (s.includes('edil') || s.includes('scol') || s.includes('croll')) return 'Edilizia';
    return 'Altro';
  })(),
  origin: task.origin,
  assigned_to: resolveProfileRef(task.assignedTo),
  assigned_team_id: task.assignedTeamId || null,
  assigned_team_ids: task.assignedTeamIds || [],
  created_by: resolveProfileRef(task.createdBy),
  created_at: task.createdAt instanceof Date ? task.createdAt.toISOString() : task.createdAt,
  completed_at: task.completedAt instanceof Date ? task.completedAt.toISOString() : task.completedAt || null,
  responsible_user_id: resolveProfileRef(task.responsibleUserId),
  is_emergency: task.isEmergency,
  is_secured: task.isSecured || false,
  is_archived: task.isArchived || false,
  type: task.type || null,
  photos: task.photos || [],
  notes: withSystemNotes(task.notes, {
    assignedTo: task.assignedTo,
    createdBy: task.createdBy,
    responsibleUserId: task.responsibleUserId
  }),
  emergency_data: task.emergencyData || null,
  tactical_deployments: task.tacticalDeployments || [],
  police_notification: task.policeNotification || null,
  ai_report: task.aiReport || null
});

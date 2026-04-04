import { Role } from '../types';

export const normalizeRole = (role: unknown): Role => {
  const raw = typeof role === 'string' ? role.trim().toUpperCase() : '';
  if (!raw) return Role.OPERATOR;
  const compact = raw.replace(/\s+/g, ' ');
  if (/(MANAG|ADMIN|CENTRAL|CENTRALE|COORD|RESP)/.test(compact)) return Role.MANAGER;
  if (/(OPERAT|OPERATOR)/.test(compact)) return Role.OPERATOR;
  return Role.OPERATOR;
};

export const isManagerRole = (role: unknown): boolean =>
  normalizeRole(role) === Role.MANAGER;

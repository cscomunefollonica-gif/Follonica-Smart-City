import { Role, User, UserAccessScope } from '../types';
import { normalizeRole } from './role';

export const normalizeAccessScope = (
  scope: unknown,
  role?: unknown
): UserAccessScope => {
  const raw = typeof scope === 'string' ? scope.trim().toUpperCase() : '';
  if (raw === 'ORDINARY_ONLY' || raw === 'EMERGENCY_ONLY' || raw === 'BOTH') {
    return raw;
  }

  // Backward compatibility: existing users did not have an explicit scope.
  // Keep full access to avoid regressions after upgrade.
  const normalizedRole = normalizeRole(role);
  if (normalizedRole === Role.MANAGER) return 'BOTH';
  return 'BOTH';
};

export const canAccessEmergency = (scope?: UserAccessScope): boolean =>
  normalizeAccessScope(scope) !== 'ORDINARY_ONLY';

export const canAccessOrdinary = (scope?: UserAccessScope): boolean =>
  normalizeAccessScope(scope) !== 'EMERGENCY_ONLY';

export const canToggleBetweenModes = (scope?: UserAccessScope): boolean =>
  canAccessEmergency(scope) && canAccessOrdinary(scope);

export const getScopeLabel = (scope?: UserAccessScope): string => {
  const normalized = normalizeAccessScope(scope);
  if (normalized === 'EMERGENCY_ONLY') return 'Solo emergenza';
  if (normalized === 'ORDINARY_ONLY') return 'Solo ordinario';
  return 'Ordinario + emergenza';
};

export const normalizeUserAccessScope = <T extends User>(user: T): T => ({
  ...user,
  accessScope: normalizeAccessScope(user.accessScope, user.role),
});

export const filterUsersByMode = <T extends User>(
  users: T[],
  isEmergencyMode: boolean
): T[] => {
  if (isEmergencyMode) {
    return users.filter((user) =>
      canAccessEmergency(normalizeAccessScope(user.accessScope, user.role))
    );
  }
  return users.filter((user) =>
    canAccessOrdinary(normalizeAccessScope(user.accessScope, user.role))
  );
};

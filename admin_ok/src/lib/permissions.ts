import { RoleName } from '@/types';

const ROLE_HIERARCHY: Record<RoleName, number> = {
  [RoleName.SUPERADMIN]: 100,
  [RoleName.ADMIN]: 50,
  [RoleName.MANAGER]: 30,
  [RoleName.VIEWER]: 10,
};

export function getRoleLevel(role: RoleName): number {
  return ROLE_HIERARCHY[role] ?? 0;
}

export function hasMinRole(userRole: RoleName, requiredRole: RoleName): boolean {
  return getRoleLevel(userRole) >= getRoleLevel(requiredRole);
}

export function canManageAdmins(role: RoleName): boolean {
  return hasMinRole(role, RoleName.ADMIN);
}

export function canCreateAdmin(role: RoleName): boolean {
  return hasMinRole(role, RoleName.ADMIN);
}

export function canDeleteAdmin(role: RoleName): boolean {
  return hasMinRole(role, RoleName.SUPERADMIN);
}

export function canAssignRole(assignerRole: RoleName, targetRole: RoleName): boolean {
  if (assignerRole === RoleName.SUPERADMIN) return true;
  return getRoleLevel(assignerRole) > getRoleLevel(targetRole);
}

export function canModifyAdmin(modifierRole: RoleName, targetRole: RoleName): boolean {
  if (modifierRole === RoleName.SUPERADMIN) return true;
  return getRoleLevel(modifierRole) > getRoleLevel(targetRole);
}

export function canManageMenus(role: RoleName): boolean {
  return hasMinRole(role, RoleName.ADMIN);
}

export function canManageRoleMenus(role: RoleName): boolean {
  return hasMinRole(role, RoleName.SUPERADMIN);
}

export function canManageContentTypes(role: RoleName): boolean {
  return hasMinRole(role, RoleName.ADMIN);
}

export function canManageContents(role: RoleName): boolean {
  return hasMinRole(role, RoleName.MANAGER);
}

export function canViewActivityLogs(role: RoleName): boolean {
  return hasMinRole(role, RoleName.ADMIN);
}

export function canManageMedia(role: RoleName): boolean {
  return hasMinRole(role, RoleName.MANAGER);
}

export function canViewDashboard(_role: RoleName): boolean {
  return true;
}

export function canManageSecurityAlerts(role: RoleName): boolean {
  return hasMinRole(role, RoleName.ADMIN);
}

export function canManageRoles(role: RoleName): boolean {
  return hasMinRole(role, RoleName.SUPERADMIN);
}

export function canManageSettings(role: RoleName): boolean {
  return hasMinRole(role, RoleName.SUPERADMIN);
}

export function canManageSchedules(role: RoleName): boolean {
  return hasMinRole(role, RoleName.MANAGER);
}

export function canApproveContent(role: RoleName): boolean {
  return hasMinRole(role, RoleName.SUPERADMIN);
}

export function canRequestReview(role: RoleName): boolean {
  return hasMinRole(role, RoleName.MANAGER);
}

export function canManageRegistrations(role: RoleName): boolean {
  return hasMinRole(role, RoleName.SUPERADMIN);
}

export function canManageScheduler(role: RoleName): boolean {
  return hasMinRole(role, RoleName.SUPERADMIN);
}

export function canManageTrash(role: RoleName): boolean {
  return hasMinRole(role, RoleName.MANAGER);
}

export function canPermanentDelete(role: RoleName): boolean {
  return hasMinRole(role, RoleName.SUPERADMIN);
}

export function canImportExport(role: RoleName): boolean {
  return hasMinRole(role, RoleName.MANAGER);
}

export function canManageApiKeys(role: RoleName): boolean {
  return hasMinRole(role, RoleName.SUPERADMIN);
}

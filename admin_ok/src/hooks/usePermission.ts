'use client';

import { useAuthStore } from '@/stores/authStore';
import { RoleName } from '@/types';
import { hasMinRole, canManageAdmins, canDeleteAdmin, canManageMenus, canManageRoleMenus, canManageContentTypes, canManageContents, canViewActivityLogs, canManageMedia, canManageSecurityAlerts, canManageRoles, canManageSettings, canApproveContent, canRequestReview, canManageRegistrations, canManageScheduler, canManageTrash, canPermanentDelete, canImportExport, canManageApiKeys } from '@/lib/permissions';

export function usePermission() {
  const user = useAuthStore((state) => state.user);
  const role = (user?.role ?? RoleName.VIEWER) as RoleName;

  return {
    role,
    hasMinRole: (required: RoleName) => hasMinRole(role, required),
    canManageAdmins: canManageAdmins(role),
    canDeleteAdmin: canDeleteAdmin(role),
    canManageMenus: canManageMenus(role),
    canManageRoleMenus: canManageRoleMenus(role),
    canManageContentTypes: canManageContentTypes(role),
    canManageContents: canManageContents(role),
    canViewActivityLogs: canViewActivityLogs(role),
    canManageMedia: canManageMedia(role),
    canManageSecurityAlerts: canManageSecurityAlerts(role),
    canManageRoles: canManageRoles(role),
    canManageSettings: canManageSettings(role),
    canApproveContent: canApproveContent(role),
    canRequestReview: canRequestReview(role),
    canManageRegistrations: canManageRegistrations(role),
    canManageScheduler: canManageScheduler(role),
    canManageTrash: canManageTrash(role),
    canPermanentDelete: canPermanentDelete(role),
    canImportExport: canImportExport(role),
    canManageApiKeys: canManageApiKeys(role),
    isSuperAdmin: role === RoleName.SUPERADMIN,
  };
}

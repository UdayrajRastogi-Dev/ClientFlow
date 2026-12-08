"use client";

import { useAuth } from "@/providers/AuthProvider";
import {
  canDeleteCrmRecords,
  canEditCrmRecords,
  canEditOrgSettings,
  canManageTeam,
} from "@/lib/permissions";

export function usePermissions() {
  const { user } = useAuth();
  return {
    role: user?.role ?? "viewer",
    canEdit: canEditCrmRecords(user),
    canDelete: canDeleteCrmRecords(user),
    canManageTeam: canManageTeam(user),
    canEditOrgSettings: canEditOrgSettings(user),
  };
}

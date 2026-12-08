import type { User, UserRole } from "@/types";

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  manager: "Sales Manager",
  sales_rep: "Sales Rep",
  viewer: "Viewer",
};

export function canEditCrmRecords(user: User | null | undefined): boolean {
  if (!user) return false;
  return user.role !== "viewer";
}

export function canDeleteCrmRecords(user: User | null | undefined): boolean {
  if (!user) return false;
  return user.role === "admin" || user.role === "manager";
}

export function canManageTeam(user: User | null | undefined): boolean {
  if (!user) return false;
  return user.role === "admin" || user.role === "manager";
}

export function canEditOrgSettings(user: User | null | undefined): boolean {
  if (!user) return false;
  return user.role === "admin";
}

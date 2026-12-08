from rest_framework import permissions


ADMIN_ROLES = {"owner", "admin"}
MANAGER_ROLES = {"owner", "admin", "manager"}
EDITOR_ROLES = {"owner", "admin", "manager", "sales_rep"}


class IsOrganizationMember(permissions.BasePermission):
    """Ensure the authenticated user belongs to an active organization."""

    message = "You must belong to an active organization."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and getattr(user, "organization_id", None) is not None
        )

    def has_object_permission(self, request, view, obj):
        user_org_id = getattr(request.user, "organization_id", None)
        obj_org_id = getattr(obj, "organization_id", None)
        if obj_org_id is None and hasattr(obj, "id"):
            # For Organization model itself
            obj_org_id = obj.id
        return user_org_id is not None and obj_org_id == user_org_id


class CRMObjectPermission(IsOrganizationMember):
    """
    Role-based + organization-level permission for CRM records:
    - Viewer: read-only
    - Sales Rep: create and edit
    - Manager / Admin / Owner: full CRUD including delete
    """

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        role = getattr(request.user, "role", "viewer")
        if request.method in permissions.SAFE_METHODS:
            return True
        if request.method == "DELETE":
            return role in MANAGER_ROLES
        return role in EDITOR_ROLES


class CanManageTeam(IsOrganizationMember):
    """Only Owner, Admin, or Manager can invite or modify team members."""

    message = "Only workspace owners, admins, or managers can manage team members."

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        return getattr(request.user, "role", "viewer") in MANAGER_ROLES


class IsOrganizationAdminOrReadOnly(IsOrganizationMember):
    """Only Owner or Admin can modify organization-wide settings."""

    message = "Only workspace owners or admins can update organization settings."

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        return getattr(request.user, "role", "viewer") in ADMIN_ROLES

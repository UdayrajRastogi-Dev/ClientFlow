from rest_framework.exceptions import PermissionDenied


class OrganizationScopedMixin:
    """
    Filters queryset strictly to the authenticated user's organization
    and injects `organization` on creation.
    """

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if not user.is_authenticated or not getattr(user, "organization_id", None):
            return qs.none()
        return qs.filter(organization_id=user.organization_id)

    def perform_create(self, serializer):
        org = getattr(self.request.user, "organization", None)
        if org is None:
            raise PermissionDenied("User does not belong to an organization.")
        serializer.save(organization=org)

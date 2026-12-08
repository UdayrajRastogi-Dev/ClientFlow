from rest_framework import filters, viewsets
from django_filters.rest_framework import DjangoFilterBackend
from common.mixins import OrganizationScopedMixin
from common.permissions import CRMObjectPermission
from .models import Activity
from .serializers import ActivitySerializer


class ActivityViewSet(OrganizationScopedMixin, viewsets.ModelViewSet):
    serializer_class = ActivitySerializer
    permission_classes = [CRMObjectPermission]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["type", "lead", "contact", "company", "deal", "is_completed", "performed_by"]
    search_fields = ["subject", "description", "outcome"]
    ordering_fields = ["occurred_at", "created_at", "type"]

    queryset = Activity.objects.select_related(
        "performed_by", "lead", "contact", "company", "deal"
    ).all()

    def perform_create(self, serializer):
        serializer.save(
            organization=self.request.user.organization,
            performed_by=serializer.validated_data.get("performed_by") or self.request.user,
        )

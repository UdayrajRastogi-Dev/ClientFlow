from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from common.mixins import OrganizationScopedMixin
from common.permissions import CRMObjectPermission
from .models import Lead
from .serializers import LeadSerializer
from .services import convert_lead_to_contact, notify_lead_assignment


class LeadViewSet(OrganizationScopedMixin, viewsets.ModelViewSet):
    serializer_class = LeadSerializer
    permission_classes = [CRMObjectPermission]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["status", "priority", "source", "assigned_to"]
    search_fields = ["name", "email", "company", "phone", "notes"]
    ordering_fields = ["name", "created_at", "priority", "status", "follow_up_date"]

    queryset = Lead.objects.select_related("assigned_to", "created_by").all()

    def perform_create(self, serializer):
        lead = serializer.save(
            organization=self.request.user.organization,
            created_by=self.request.user,
        )
        notify_lead_assignment(lead, self.request.user)

    def perform_update(self, serializer):
        prev_assignee_id = serializer.instance.assigned_to_id
        lead = serializer.save()
        if lead.assigned_to_id != prev_assignee_id:
            notify_lead_assignment(lead, self.request.user)

    @action(detail=True, methods=["post"], url_path="convert")
    def convert(self, request, pk=None):
        lead = self.get_object()
        result = convert_lead_to_contact(lead, request.user)
        return Response(result, status=status.HTTP_200_OK)

    @action(detail=True, methods=["get"], url_path="activities")
    def activities(self, request, pk=None):
        lead = self.get_object()
        from apps.activities.serializers import ActivitySerializer

        qs = lead.activities.select_related("performed_by").order_by("-occurred_at")
        return Response(ActivitySerializer(qs, many=True).data)

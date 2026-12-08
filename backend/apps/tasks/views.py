from django.utils import timezone
from rest_framework import filters, viewsets
from django_filters.rest_framework import DjangoFilterBackend
from common.mixins import OrganizationScopedMixin
from common.permissions import CRMObjectPermission
from .models import Task
from .serializers import TaskSerializer
from .services import notify_task_assignment


class TaskViewSet(OrganizationScopedMixin, viewsets.ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [CRMObjectPermission]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = [
        "status",
        "priority",
        "assigned_to",
        "related_lead",
        "related_contact",
        "related_deal",
    ]
    search_fields = ["title", "description"]
    ordering_fields = ["due_date", "priority", "status", "created_at"]

    queryset = Task.objects.select_related(
        "assigned_to", "related_lead", "related_contact", "related_deal", "created_by"
    ).all()

    def get_queryset(self):
        qs = super().get_queryset()
        overdue = self.request.query_params.get("overdue")
        if overdue and overdue.lower() == "true":
            qs = qs.filter(due_date__lt=timezone.localdate()).exclude(
                status__in=["completed", "cancelled"]
            )
        return qs

    def perform_create(self, serializer):
        status_val = serializer.validated_data.get("status", "pending")
        completed_at = timezone.now() if status_val == "completed" else None
        task = serializer.save(
            organization=self.request.user.organization,
            created_by=self.request.user,
            completed_at=completed_at,
        )
        notify_task_assignment(task, self.request.user)

    def perform_update(self, serializer):
        prev_status = serializer.instance.status
        prev_assignee = serializer.instance.assigned_to_id
        new_status = serializer.validated_data.get("status", prev_status)

        extra = {}
        if new_status == "completed" and prev_status != "completed":
            extra["completed_at"] = timezone.now()
        elif new_status != "completed" and prev_status == "completed":
            extra["completed_at"] = None

        task = serializer.save(**extra)
        if task.assigned_to_id != prev_assignee:
            notify_task_assignment(task, self.request.user)

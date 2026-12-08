from django.db import transaction
from django.utils import timezone
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from common.mixins import OrganizationScopedMixin
from common.permissions import CRMObjectPermission
from .models import Deal
from .serializers import (
    DealChangeStageSerializer,
    DealSerializer,
    DealStageHistorySerializer,
)
from .services import (
    notify_deal_assignment,
    record_stage_transition,
    transition_deal_stage,
)


class DealViewSet(OrganizationScopedMixin, viewsets.ModelViewSet):
    serializer_class = DealSerializer
    permission_classes = [CRMObjectPermission]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["stage", "assigned_to", "company", "contact"]
    search_fields = ["title", "company__name", "contact__first_name", "contact__last_name", "notes"]
    ordering_fields = ["value", "expected_close_date", "created_at", "stage"]

    queryset = Deal.objects.select_related("company", "contact", "assigned_to", "lead").all()

    @transaction.atomic
    def perform_create(self, serializer):
        stage = serializer.validated_data.get("stage", "new")
        probability = serializer.validated_data.get(
            "probability", Deal.STAGE_DEFAULT_PROBABILITY.get(stage, 10)
        )
        closed_at = timezone.now() if stage in {"won", "lost"} else None
        deal = serializer.save(
            organization=self.request.user.organization,
            probability=probability,
            closed_at=closed_at,
            currency=serializer.validated_data.get(
                "currency", self.request.user.organization.currency or "USD"
            ),
        )
        record_stage_transition(deal, "", deal.stage, self.request.user)
        notify_deal_assignment(deal, self.request.user)

    @transaction.atomic
    def perform_update(self, serializer):
        prev_stage = serializer.instance.stage
        prev_assignee = serializer.instance.assigned_to_id
        new_stage = serializer.validated_data.get("stage", prev_stage)

        extra_kwargs = {}
        if new_stage != prev_stage:
            extra_kwargs["closed_at"] = (
                timezone.now() if new_stage in {"won", "lost"} else None
            )

        deal = serializer.save(**extra_kwargs)

        if new_stage != prev_stage:
            record_stage_transition(deal, prev_stage, new_stage, self.request.user)
        if deal.assigned_to_id != prev_assignee:
            notify_deal_assignment(deal, self.request.user)

    @action(detail=True, methods=["post", "patch"], url_path="change-stage")
    def change_stage(self, request, pk=None):
        deal = self.get_object()
        serializer = DealChangeStageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = transition_deal_stage(
            deal, serializer.validated_data["stage"], request.user
        )
        return Response(
            DealSerializer(updated, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=["get"], url_path="history")
    def history(self, request, pk=None):
        deal = self.get_object()
        qs = deal.stage_history.select_related("changed_by").all()
        return Response(DealStageHistorySerializer(qs, many=True).data)

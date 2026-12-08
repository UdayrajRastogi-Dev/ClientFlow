from decimal import Decimal
from django.db.models import Count, DecimalField, Q, Sum
from django.db.models.functions import Coalesce
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from common.permissions import ADMIN_ROLES, CanManageTeam
from common.utilities import safe_delay_task
from apps.accounts.models import User
from apps.notifications.tasks import notify_team_invitation
from .models import TeamInvitation
from .serializers import (
    TeamInvitationSerializer,
    TeamInviteSerializer,
    TeamMemberSerializer,
    TeamMemberUpdateSerializer,
)


class TeamMemberViewSet(viewsets.ModelViewSet):
    permission_classes = [CanManageTeam]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["role", "is_active"]
    search_fields = ["first_name", "last_name", "email", "job_title"]
    ordering_fields = ["first_name", "last_name", "date_joined", "role"]
    http_method_names = ["get", "post", "patch", "put", "delete", "head", "options"]

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated or not user.organization_id:
            return User.objects.none()
        return (
            User.objects.filter(organization_id=user.organization_id)
            .annotate(
                leads_count=Count("assigned_leads", distinct=True),
                deals_count=Count("assigned_deals", distinct=True),
                won_revenue=Coalesce(
                    Sum(
                        "assigned_deals__value",
                        filter=Q(assigned_deals__stage="won"),
                    ),
                    Decimal("0.00"),
                    output_field=DecimalField(max_digits=14, decimal_places=2),
                ),
            )
            .order_by("first_name", "last_name")
        )

    def get_serializer_class(self):
        if self.action in {"partial_update", "update"}:
            return TeamMemberUpdateSerializer
        if self.action == "invite":
            return TeamInviteSerializer
        return TeamMemberSerializer

    def create(self, request, *args, **kwargs):
        return self.invite(request)

    def _ensure_role_authority(self, target_role: str, target_user: User | None = None):
        actor_role = getattr(self.request.user, "role", "viewer")
        if actor_role not in ADMIN_ROLES:
            if target_role in ADMIN_ROLES:
                raise PermissionDenied("Only workspace admins or owners can assign admin/owner roles.")
            if target_user and (target_user.role in ADMIN_ROLES or target_user.is_owner):
                raise PermissionDenied("Only workspace admins or owners can modify admin/owner accounts.")

    @action(detail=False, methods=["post"], url_path="invite")
    def invite(self, request):
        serializer = TeamInviteSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        self._ensure_role_authority(serializer.validated_data["role"])
        member = serializer.save()
        invitation = getattr(serializer, "instance_invitation", None)
        if invitation:
            safe_delay_task(notify_team_invitation, invitation.id)

        output = TeamMemberSerializer(member, context={"request": request}).data
        return Response(output, status=status.HTTP_201_CREATED)

    def perform_update(self, serializer):
        target = serializer.instance
        new_role = serializer.validated_data.get("role", target.role)
        self._ensure_role_authority(new_role, target)
        if target.is_owner and new_role not in ADMIN_ROLES:
            raise ValidationError("The workspace owner role cannot be downgraded.")
        if target.id == self.request.user.id and serializer.validated_data.get("is_active") is False:
            raise ValidationError("You cannot deactivate your own account.")
        serializer.save()

    def perform_destroy(self, instance):
        if instance.id == self.request.user.id:
            raise ValidationError("You cannot remove yourself from the workspace.")
        if instance.is_owner:
            raise ValidationError("The workspace owner cannot be removed.")
        self._ensure_role_authority(instance.role, instance)
        instance.is_active = False
        instance.organization = None
        instance.save(update_fields=["is_active", "organization"])


class TeamInvitationViewSet(viewsets.ModelViewSet):
    serializer_class = TeamInvitationSerializer
    permission_classes = [CanManageTeam]
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        return TeamInvitation.objects.filter(
            organization_id=self.request.user.organization_id
        ).select_related("invited_by")

    def create(self, request, *args, **kwargs):
        serializer = TeamInviteSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        if (
            getattr(request.user, "role", "viewer") not in ADMIN_ROLES
            and serializer.validated_data["role"] in ADMIN_ROLES
        ):
            raise PermissionDenied("Only workspace admins or owners can invite admin/owner roles.")
        serializer.save()
        invitation = serializer.instance_invitation
        safe_delay_task(notify_team_invitation, invitation.id)
        return Response(
            TeamInvitationSerializer(invitation).data,
            status=status.HTTP_201_CREATED,
        )

    def perform_destroy(self, instance):
        instance.status = "revoked"
        instance.save(update_fields=["status"])

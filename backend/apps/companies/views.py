from decimal import Decimal
from django.db.models import Count, DecimalField, Sum
from django.db.models.functions import Coalesce
from rest_framework import filters, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from common.mixins import OrganizationScopedMixin
from common.permissions import CRMObjectPermission
from .models import Company
from .serializers import CompanySerializer


class CompanyViewSet(OrganizationScopedMixin, viewsets.ModelViewSet):
    serializer_class = CompanySerializer
    permission_classes = [CRMObjectPermission]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {"industry": ["exact", "icontains"]}
    search_fields = ["name", "industry", "location", "website", "email"]
    ordering_fields = ["name", "created_at", "annual_revenue"]

    queryset = Company.objects.all()

    def get_queryset(self):
        qs = super().get_queryset()
        return qs.annotate(
            contacts_count=Count("contacts", distinct=True),
            deals_count=Count("deals", distinct=True),
            total_deal_value=Coalesce(
                Sum("deals__value"),
                Decimal("0.00"),
                output_field=DecimalField(max_digits=15, decimal_places=2),
            ),
        ).order_by("-created_at")

    def perform_create(self, serializer):
        serializer.save(
            organization=self.request.user.organization,
            owner=serializer.validated_data.get("owner") or self.request.user,
        )

    @action(detail=True, methods=["get"])
    def contacts(self, request, pk=None):
        company = self.get_object()
        from apps.contacts.serializers import ContactSerializer

        qs = (
            company.contacts.select_related("company", "owner")
            .annotate(deals_count=Count("deals", distinct=True))
            .all()
        )
        return Response(ContactSerializer(qs, many=True).data)

    @action(detail=True, methods=["get"])
    def deals(self, request, pk=None):
        company = self.get_object()
        from apps.deals.serializers import DealSerializer

        qs = company.deals.select_related("company", "contact", "assigned_to").all()
        return Response(DealSerializer(qs, many=True).data)

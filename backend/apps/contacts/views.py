from django.db.models import Count
from rest_framework import filters, viewsets
from django_filters.rest_framework import DjangoFilterBackend
from common.mixins import OrganizationScopedMixin
from common.permissions import CRMObjectPermission
from .models import Contact
from .serializers import ContactSerializer


class ContactViewSet(OrganizationScopedMixin, viewsets.ModelViewSet):
    serializer_class = ContactSerializer
    permission_classes = [CRMObjectPermission]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["company", "owner"]
    search_fields = ["first_name", "last_name", "email", "job_title", "company__name"]
    ordering_fields = ["first_name", "last_name", "created_at"]

    queryset = Contact.objects.select_related("company", "owner").all()

    def get_queryset(self):
        return (
            super()
            .get_queryset()
            .annotate(deals_count=Count("deals", distinct=True))
            .order_by("-created_at")
        )

    def perform_create(self, serializer):
        serializer.save(
            organization=self.request.user.organization,
            owner=serializer.validated_data.get("owner") or self.request.user,
        )

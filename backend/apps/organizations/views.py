from rest_framework import generics, viewsets
from common.permissions import IsOrganizationAdminOrReadOnly
from .models import Organization
from .serializers import OrganizationSerializer


class OrganizationViewSet(viewsets.ModelViewSet):
    serializer_class = OrganizationSerializer
    permission_classes = [IsOrganizationAdminOrReadOnly]
    http_method_names = ["get", "patch", "put", "head", "options"]

    def get_queryset(self):
        return Organization.objects.filter(id=self.request.user.organization_id)


class CurrentOrganizationSettingsView(generics.RetrieveUpdateAPIView):
    serializer_class = OrganizationSerializer
    permission_classes = [IsOrganizationAdminOrReadOnly]

    def get_object(self):
        return self.request.user.organization

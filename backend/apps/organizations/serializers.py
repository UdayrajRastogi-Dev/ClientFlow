from rest_framework import serializers
from .models import Organization


class OrganizationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = [
            "id",
            "name",
            "logo",
            "email",
            "phone",
            "website",
            "industry",
            "address",
            "timezone",
            "currency",
            "fiscal_year_start",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

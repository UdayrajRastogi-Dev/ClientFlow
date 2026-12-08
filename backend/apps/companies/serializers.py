from rest_framework import serializers
from .models import Company


class CompanyCompactSerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = ["id", "name", "industry", "website"]


class CompanySerializer(serializers.ModelSerializer):
    contacts_count = serializers.IntegerField(read_only=True, default=0)
    deals_count = serializers.IntegerField(read_only=True, default=0)
    total_deal_value = serializers.DecimalField(
        max_digits=15, decimal_places=2, read_only=True, default=0
    )

    class Meta:
        model = Company
        fields = [
            "id",
            "name",
            "industry",
            "website",
            "location",
            "address",
            "phone",
            "email",
            "employee_count",
            "annual_revenue",
            "description",
            "owner",
            "contacts_count",
            "deals_count",
            "total_deal_value",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

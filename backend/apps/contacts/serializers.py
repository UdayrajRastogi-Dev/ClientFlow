from rest_framework import serializers
from apps.accounts.serializers import UserCompactSerializer
from apps.companies.serializers import CompanyCompactSerializer
from .models import Contact


class ContactCompactSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)

    class Meta:
        model = Contact
        fields = ["id", "first_name", "last_name", "full_name", "email"]


class ContactSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    company_name = serializers.CharField(
        source="company.name", read_only=True, default=""
    )
    company_detail = CompanyCompactSerializer(source="company", read_only=True)
    owner_detail = UserCompactSerializer(source="owner", read_only=True)
    deals_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Contact
        fields = [
            "id",
            "first_name",
            "last_name",
            "full_name",
            "email",
            "phone",
            "job_title",
            "company",
            "company_name",
            "company_detail",
            "owner",
            "owner_detail",
            "linkedin_url",
            "address",
            "description",
            "notes",
            "deals_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_company(self, company):
        if company is None:
            return None
        request = self.context.get("request")
        if request and company.organization_id != request.user.organization_id:
            raise serializers.ValidationError("Company does not belong to your organization.")
        return company

    def validate_owner(self, owner):
        if owner is None:
            return None
        request = self.context.get("request")
        if request and owner.organization_id != request.user.organization_id:
            raise serializers.ValidationError("Owner must belong to your organization.")
        return owner

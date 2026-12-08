from rest_framework import serializers
from apps.accounts.serializers import UserCompactSerializer
from apps.companies.serializers import CompanyCompactSerializer
from apps.contacts.serializers import ContactCompactSerializer
from .models import Deal, DealStageHistory


class DealStageHistorySerializer(serializers.ModelSerializer):
    changed_by_detail = UserCompactSerializer(source="changed_by", read_only=True)

    class Meta:
        model = DealStageHistory
        fields = [
            "id",
            "from_stage",
            "to_stage",
            "changed_by",
            "changed_by_detail",
            "changed_at",
        ]


class DealChangeStageSerializer(serializers.Serializer):
    stage = serializers.ChoiceField(choices=Deal.STAGE_CHOICES)


class DealSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(
        source="company.name", read_only=True, default=""
    )
    company_detail = CompanyCompactSerializer(source="company", read_only=True)
    contact_name = serializers.CharField(
        source="contact.full_name", read_only=True, default=""
    )
    contact_detail = ContactCompactSerializer(source="contact", read_only=True)
    assigned_to_detail = UserCompactSerializer(source="assigned_to", read_only=True)

    class Meta:
        model = Deal
        fields = [
            "id",
            "title",
            "value",
            "currency",
            "stage",
            "probability",
            "expected_close_date",
            "company",
            "company_name",
            "company_detail",
            "contact",
            "contact_name",
            "contact_detail",
            "lead",
            "assigned_to",
            "assigned_to_detail",
            "description",
            "notes",
            "closed_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "closed_at", "created_at", "updated_at"]

    def _validate_org_relation(self, obj, label):
        if obj is None:
            return None
        request = self.context.get("request")
        if request and obj.organization_id != request.user.organization_id:
            raise serializers.ValidationError(f"{label} does not belong to your organization.")
        return obj

    def validate_company(self, value):
        return self._validate_org_relation(value, "Company")

    def validate_contact(self, value):
        return self._validate_org_relation(value, "Contact")

    def validate_lead(self, value):
        return self._validate_org_relation(value, "Lead")

    def validate_assigned_to(self, value):
        return self._validate_org_relation(value, "Assigned user")

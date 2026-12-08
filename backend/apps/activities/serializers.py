from rest_framework import serializers
from apps.accounts.serializers import UserCompactSerializer
from .models import Activity


class ActivitySerializer(serializers.ModelSerializer):
    performed_by_detail = UserCompactSerializer(source="performed_by", read_only=True)
    entity_name = serializers.CharField(read_only=True)
    title = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = Activity
        fields = [
            "id",
            "type",
            "subject",
            "title",
            "description",
            "occurred_at",
            "duration_minutes",
            "outcome",
            "is_completed",
            "performed_by",
            "performed_by_detail",
            "lead",
            "contact",
            "company",
            "deal",
            "entity_name",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]
        extra_kwargs = {
            "subject": {"required": False},
        }

    def _validate_org(self, obj, label):
        if obj is None:
            return None
        request = self.context.get("request")
        if request and obj.organization_id != request.user.organization_id:
            raise serializers.ValidationError(f"{label} does not belong to your organization.")
        return obj

    def validate_lead(self, v):
        return self._validate_org(v, "Lead")

    def validate_contact(self, v):
        return self._validate_org(v, "Contact")

    def validate_company(self, v):
        return self._validate_org(v, "Company")

    def validate_deal(self, v):
        return self._validate_org(v, "Deal")

    def validate(self, attrs):
        title = attrs.pop("title", None)
        if not attrs.get("subject") and title:
            attrs["subject"] = title
        if not self.instance and not attrs.get("subject"):
            raise serializers.ValidationError({"subject": "Subject is required."})
        return attrs

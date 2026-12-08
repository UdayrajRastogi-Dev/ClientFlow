from rest_framework import serializers
from apps.accounts.serializers import UserCompactSerializer
from .models import Task


class TaskSerializer(serializers.ModelSerializer):
    assigned_to_detail = UserCompactSerializer(source="assigned_to", read_only=True)
    related_label = serializers.CharField(read_only=True)
    is_overdue = serializers.BooleanField(read_only=True)

    class Meta:
        model = Task
        fields = [
            "id",
            "title",
            "description",
            "due_date",
            "priority",
            "status",
            "assigned_to",
            "assigned_to_detail",
            "related_lead",
            "related_contact",
            "related_deal",
            "related_label",
            "is_overdue",
            "completed_at",
            "created_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "completed_at", "created_by", "created_at", "updated_at"]

    def _validate_org(self, obj, label):
        if obj is None:
            return None
        request = self.context.get("request")
        if request and obj.organization_id != request.user.organization_id:
            raise serializers.ValidationError(f"{label} does not belong to your organization.")
        return obj

    def validate_assigned_to(self, value):
        return self._validate_org(value, "Assigned user")

    def validate_related_lead(self, value):
        return self._validate_org(value, "Lead")

    def validate_related_contact(self, value):
        return self._validate_org(value, "Contact")

    def validate_related_deal(self, value):
        return self._validate_org(value, "Deal")

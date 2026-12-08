from rest_framework import serializers
from apps.accounts.serializers import UserCompactSerializer
from .models import Lead


class LeadSerializer(serializers.ModelSerializer):
    assigned_to_detail = UserCompactSerializer(source="assigned_to", read_only=True)

    class Meta:
        model = Lead
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "company",
            "job_title",
            "source",
            "status",
            "priority",
            "assigned_to",
            "assigned_to_detail",
            "follow_up_date",
            "description",
            "notes",
            "created_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_by", "created_at", "updated_at"]

    def validate_assigned_to(self, assignee):
        if assignee is None:
            return None
        request = self.context.get("request")
        if request and assignee.organization_id != request.user.organization_id:
            raise serializers.ValidationError("Assigned user must belong to your organization.")
        return assignee

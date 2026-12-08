from django.db import transaction
from rest_framework import serializers
from apps.accounts.models import NotificationPreferences, User
from .models import TeamInvitation


class TeamMemberSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    leads_count = serializers.IntegerField(read_only=True, default=0)
    deals_count = serializers.IntegerField(read_only=True, default=0)
    won_revenue = serializers.DecimalField(
        max_digits=14, decimal_places=2, read_only=True, default=0
    )

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "role",
            "is_owner",
            "job_title",
            "phone",
            "avatar",
            "is_active",
            "date_joined",
            "leads_count",
            "deals_count",
            "won_revenue",
        ]
        read_only_fields = ["id", "email", "first_name", "last_name", "is_owner", "date_joined"]


class TeamMemberUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["role", "job_title", "is_active"]

    def validate_role(self, value):
        valid_roles = {c[0] for c in User.ROLE_CHOICES}
        if value not in valid_roles:
            raise serializers.ValidationError("Invalid role specified.")
        return value


class TeamInviteSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    role = serializers.ChoiceField(choices=User.ROLE_CHOICES, default="sales_rep")
    job_title = serializers.CharField(max_length=120, required=False, allow_blank=True)

    def validate_email(self, value):
        email = value.lower().strip()
        existing = User.objects.filter(email__iexact=email).first()
        request = self.context["request"]
        if existing and existing.organization_id == request.user.organization_id:
            raise serializers.ValidationError("This user is already a member of your organization.")
        if existing and existing.organization_id is not None:
            raise serializers.ValidationError("This email is already registered with another organization.")
        return email

    @transaction.atomic
    def create(self, validated_data):
        request = self.context["request"]
        org = request.user.organization
        email = validated_data["email"]
        job_title = validated_data.get("job_title", "")

        invitation = TeamInvitation.objects.create(
            organization=org,
            email=email,
            first_name=validated_data["first_name"],
            last_name=validated_data["last_name"],
            role=validated_data["role"],
            job_title=job_title,
            token=TeamInvitation.generate_token(),
            invited_by=request.user,
            status="pending",
        )

        member, created = User.objects.get_or_create(
            email=email,
            defaults={
                "first_name": validated_data["first_name"],
                "last_name": validated_data["last_name"],
                "organization": org,
                "role": validated_data["role"],
                "job_title": job_title,
                "is_active": True,
            },
        )
        if not created:
            member.organization = org
            member.role = validated_data["role"]
            member.job_title = job_title
            member.is_active = True
            member.save(update_fields=["organization", "role", "job_title", "is_active"])
        NotificationPreferences.objects.get_or_create(user=member)

        self.instance_invitation = invitation
        return member


class TeamInvitationSerializer(serializers.ModelSerializer):
    invited_by_email = serializers.EmailField(
        source="invited_by.email", read_only=True, default=""
    )

    class Meta:
        model = TeamInvitation
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "role",
            "job_title",
            "status",
            "invited_by",
            "invited_by_email",
            "created_at",
        ]
        read_only_fields = ["id", "status", "invited_by", "created_at"]

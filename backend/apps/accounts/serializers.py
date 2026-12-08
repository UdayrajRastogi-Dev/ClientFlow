from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken
from apps.organizations.models import Organization
from .models import NotificationPreferences, PasswordResetToken, User


class UserCompactSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "avatar",
        ]


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    organization_name = serializers.CharField(
        source="organization.name", read_only=True, default=""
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
            "organization",
            "organization_name",
            "is_active",
            "date_joined",
        ]
        read_only_fields = ["id", "role", "is_owner", "organization", "is_active", "date_joined"]


class RegisterSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    organization_name = serializers.CharField(max_length=255)
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True, required=False)

    def validate_email(self, value):
        email = value.lower().strip()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return email

    def validate(self, attrs):
        confirm = attrs.get("confirm_password")
        if confirm is not None and attrs["password"] != confirm:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        validate_password(attrs["password"])
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        validated_data.pop("confirm_password", None)
        org_name = validated_data.pop("organization_name").strip()
        password = validated_data.pop("password")

        org = Organization.objects.create(name=org_name, email=validated_data["email"])
        user = User.objects.create_user(
            password=password,
            organization=org,
            role="admin",
            is_owner=True,
            **validated_data,
        )
        NotificationPreferences.objects.create(user=user)
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs.get("email", "").lower().strip()
        password = attrs.get("password", "")
        user = authenticate(
            request=self.context.get("request"),
            username=email,
            password=password,
        )
        if not user:
            raise serializers.ValidationError("Invalid email or password.")
        if not user.is_active:
            raise serializers.ValidationError("This user account has been deactivated.")

        refresh = RefreshToken.for_user(user)
        return {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": UserSerializer(user, context=self.context).data,
        }


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ResetPasswordSerializer(serializers.Serializer):
    token = serializers.CharField()
    uid = serializers.CharField(required=False, allow_blank=True)
    new_password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True, required=False)

    def validate(self, attrs):
        confirm = attrs.get("confirm_password")
        if confirm is not None and attrs["new_password"] != confirm:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})

        token_obj = PasswordResetToken.objects.select_related("user").filter(
            token=attrs["token"]
        ).first()
        if not token_obj or not token_obj.is_valid():
            raise serializers.ValidationError({"token": "Invalid or expired reset token."})

        validate_password(attrs["new_password"], token_obj.user)
        attrs["token_obj"] = token_obj
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True, required=False)

    def validate(self, attrs):
        user = self.context["request"].user
        if not user.check_password(attrs["current_password"]):
            raise serializers.ValidationError(
                {"current_password": "Current password is incorrect."}
            )
        confirm = attrs.get("confirm_password")
        if confirm is not None and attrs["new_password"] != confirm:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        validate_password(attrs["new_password"], user)
        return attrs


class NotificationPreferencesSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationPreferences
        fields = [
            "email_new_lead",
            "email_deal_stage",
            "email_task_due",
            "email_weekly_digest",
            "in_app_mentions",
            "in_app_assignments",
        ]

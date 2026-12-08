import io
import tempfile
from PIL import Image
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase
from apps.accounts.models import PasswordResetToken, User


class AuthenticationAndTeamTests(APITestCase):
    def setUp(self):
        self.register_url = "/api/v1/auth/register/"
        self.login_url = "/api/v1/auth/login/"
        self.refresh_url = "/api/v1/auth/token/refresh/"
        self.logout_url = "/api/v1/auth/logout/"
        self.me_url = "/api/v1/auth/me/"

    def _register_org_admin(self, email="admin@acme.com", org_name="Acme Corp"):
        return self.client.post(
            self.register_url,
            {
                "first_name": "Alice",
                "last_name": "Admin",
                "email": email,
                "organization_name": org_name,
                "password": "StrongPassword123!",
                "confirm_password": "StrongPassword123!",
            },
            format="json",
        )

    def test_register_login_refresh_rotation_and_logout(self):
        res = self._register_org_admin()
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)
        self.assertEqual(res.data["user"]["role"], "admin")
        self.assertEqual(res.data["user"]["organization_name"], "Acme Corp")

        # Login
        login_res = self.client.post(
            self.login_url,
            {"email": "admin@acme.com", "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        access = login_res.data["access"]
        refresh = login_res.data["refresh"]

        # Access /auth/me/
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        me_res = self.client.get(self.me_url)
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data["email"], "admin@acme.com")

        # Refresh token rotates and blacklists old token
        refresh_res = self.client.post(
            self.refresh_url, {"refresh": refresh}, format="json"
        )
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        new_refresh = refresh_res.data["refresh"]
        self.assertNotEqual(refresh, new_refresh)

        reused_res = self.client.post(
            self.refresh_url, {"refresh": refresh}, format="json"
        )
        self.assertEqual(reused_res.status_code, status.HTTP_401_UNAUTHORIZED)

        # Logout blacklists new refresh token
        logout_res = self.client.post(
            self.logout_url, {"refresh": new_refresh}, format="json"
        )
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

        after_logout_res = self.client.post(
            self.refresh_url, {"refresh": new_refresh}, format="json"
        )
        self.assertEqual(after_logout_res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_invalid_login_and_unauthenticated_access_rejected(self):
        self._register_org_admin()
        bad_login = self.client.post(
            self.login_url,
            {"email": "admin@acme.com", "password": "WrongPassword!"},
            format="json",
        )
        self.assertEqual(bad_login.status_code, status.HTTP_400_BAD_REQUEST)

        unauth_me = self.client.get(self.me_url)
        self.assertEqual(unauth_me.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_password_reset_and_change_password(self):
        self._register_org_admin()
        forgot_res = self.client.post(
            "/api/v1/auth/forgot-password/",
            {"email": "admin@acme.com"},
            format="json",
        )
        self.assertEqual(forgot_res.status_code, status.HTTP_200_OK)
        token_obj = PasswordResetToken.objects.get(user__email="admin@acme.com")

        reset_res = self.client.post(
            "/api/v1/auth/reset-password/",
            {
                "token": token_obj.token,
                "new_password": "NewPassword987!",
                "confirm_password": "NewPassword987!",
            },
            format="json",
        )
        self.assertEqual(reset_res.status_code, status.HTTP_200_OK)

        login_res = self.client.post(
            self.login_url,
            {"email": "admin@acme.com", "password": "NewPassword987!"},
            format="json",
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}"
        )
        chg_res = self.client.post(
            "/api/v1/auth/change-password/",
            {
                "current_password": "NewPassword987!",
                "new_password": "FinalPassword456!",
                "confirm_password": "FinalPassword456!",
            },
            format="json",
        )
        self.assertEqual(chg_res.status_code, status.HTTP_200_OK)

    def test_profile_update_and_avatar_upload(self):
        res = self._register_org_admin()
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

        img_io = io.BytesIO()
        Image.new("RGB", (64, 64), color="navy").save(img_io, format="PNG")
        img_io.seek(0)
        avatar = SimpleUploadedFile(
            "avatar.png", img_io.read(), content_type="image/png"
        )

        with tempfile.TemporaryDirectory() as tmp_media:
            with override_settings(MEDIA_ROOT=tmp_media):
                patch_res = self.client.patch(
                    self.me_url,
                    {"job_title": "VP of Sales", "avatar": avatar},
                    format="multipart",
                )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data["job_title"], "VP of Sales")
        self.assertTrue(patch_res.data["avatar"])

    def test_team_invite_and_role_based_permissions(self):
        res = self._register_org_admin()
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

        invite_res = self.client.post(
            "/api/v1/team/invite/",
            {
                "first_name": "Sam",
                "last_name": "Viewer",
                "email": "viewer@acme.com",
                "role": "viewer",
                "job_title": "Analyst",
            },
            format="json",
        )
        self.assertEqual(invite_res.status_code, status.HTTP_201_CREATED)

        viewer = User.objects.get(email="viewer@acme.com")
        viewer.set_password("ViewerPass123!")
        viewer.save()

        # Login as viewer
        v_login = self.client.post(
            self.login_url,
            {"email": "viewer@acme.com", "password": "ViewerPass123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {v_login.data['access']}"
        )

        # Viewer cannot modify organization settings or invite team members
        org_patch = self.client.patch(
            "/api/v1/settings/organization/",
            {"name": "Hacked Org"},
            format="json",
        )
        self.assertEqual(org_patch.status_code, status.HTTP_403_FORBIDDEN)

        invite_attempt = self.client.post(
            "/api/v1/team/invite/",
            {
                "first_name": "Bob",
                "last_name": "Rep",
                "email": "rep@acme.com",
                "role": "sales_rep",
            },
            format="json",
        )
        self.assertEqual(invite_attempt.status_code, status.HTTP_403_FORBIDDEN)

        # Viewer cannot create CRM records
        lead_attempt = self.client.post(
            "/api/v1/leads/",
            {"name": "Blocked Lead", "email": "lead@test.com"},
            format="json",
        )
        self.assertEqual(lead_attempt.status_code, status.HTTP_403_FORBIDDEN)

    def test_manager_cannot_escalate_to_admin_and_invalid_jwt_rejected(self):
        reg_res = self._register_org_admin()
        admin_id = reg_res.data["user"]["id"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_res.data['access']}")

        self.client.post(
            "/api/v1/team/invite/",
            {
                "first_name": "Max",
                "last_name": "Manager",
                "email": "manager@acme.com",
                "role": "manager",
            },
            format="json",
        )
        mgr = User.objects.get(email="manager@acme.com")
        mgr.set_password("ManagerPass123!")
        mgr.save()

        mgr_login = self.client.post(
            self.login_url,
            {"email": "manager@acme.com", "password": "ManagerPass123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {mgr_login.data['access']}"
        )

        # Manager cannot invite an admin
        esc_invite = self.client.post(
            "/api/v1/team/invite/",
            {
                "first_name": "Fake",
                "last_name": "Admin",
                "email": "fakeadmin@acme.com",
                "role": "admin",
            },
            format="json",
        )
        self.assertEqual(esc_invite.status_code, status.HTTP_403_FORBIDDEN)

        # Manager cannot modify existing admin/owner
        esc_patch = self.client.patch(
            f"/api/v1/team/{admin_id}/",
            {"role": "viewer"},
            format="json",
        )
        self.assertEqual(esc_patch.status_code, status.HTTP_403_FORBIDDEN)

        # Invalid JWT token is rejected with 401
        self.client.credentials(HTTP_AUTHORIZATION="Bearer invalid.jwt.token")
        bad_auth = self.client.get(self.me_url)
        self.assertEqual(bad_auth.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_invalid_avatar_file_upload_rejected(self):
        res = self._register_org_admin()
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        bad_file = SimpleUploadedFile(
            "exploit.png", b"not-a-real-image-payload", content_type="image/png"
        )
        patch_res = self.client.patch(
            self.me_url, {"avatar": bad_file}, format="multipart"
        )
        self.assertEqual(patch_res.status_code, status.HTTP_400_BAD_REQUEST)

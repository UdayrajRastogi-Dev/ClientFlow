from rest_framework import status
from rest_framework.test import APITestCase
from apps.accounts.models import User
from apps.contacts.models import Contact
from apps.leads.models import Lead
from apps.notifications.models import Notification
from apps.organizations.models import Organization


class LeadManagementAndIsolationTests(APITestCase):
    def setUp(self):
        self.org_a = Organization.objects.create(name="Org Alpha")
        self.org_b = Organization.objects.create(name="Org Beta")

        self.admin_a = User.objects.create_user(
            email="admin@alpha.com",
            password="Password123!",
            first_name="Alpha",
            last_name="Admin",
            organization=self.org_a,
            role="admin",
        )
        self.rep_a = User.objects.create_user(
            email="rep@alpha.com",
            password="Password123!",
            first_name="Alpha",
            last_name="Rep",
            organization=self.org_a,
            role="sales_rep",
        )
        self.admin_b = User.objects.create_user(
            email="admin@beta.com",
            password="Password123!",
            first_name="Beta",
            last_name="Admin",
            organization=self.org_b,
            role="admin",
        )

        res = self.client.post(
            "/api/v1/auth/login/",
            {"email": "admin@alpha.com", "password": "Password123!"},
            format="json",
        )
        self.token_a = res.data["access"]

        res_b = self.client.post(
            "/api/v1/auth/login/",
            {"email": "admin@beta.com", "password": "Password123!"},
            format="json",
        )
        self.token_b = res_b.data["access"]

    def test_lead_crud_assignment_notification_and_conversion(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token_a}")

        # Create lead assigned to rep_a
        create_res = self.client.post(
            "/api/v1/leads/",
            {
                "name": "Jordan Taylor",
                "email": "jordan@northstar.io",
                "phone": "+1 555 222 3333",
                "company": "Northstar Corp",
                "source": "linkedin",
                "status": "qualified",
                "priority": "high",
                "assigned_to": self.rep_a.id,
                "notes": "Interested in annual plan",
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        lead_id = create_res.data["id"]

        # Notification created for rep_a
        self.assertTrue(
            Notification.objects.filter(
                recipient=self.rep_a, title="New Lead Assigned"
            ).exists()
        )

        # Search & filter
        list_res = self.client.get("/api/v1/leads/?search=Northstar&priority=high")
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(list_res.data["count"], 1)

        # Convert lead to Contact + Company
        conv_res = self.client.post(f"/api/v1/leads/{lead_id}/convert/")
        self.assertEqual(conv_res.status_code, status.HTTP_200_OK)
        self.assertIsNotNone(conv_res.data["contact_id"])
        self.assertIsNotNone(conv_res.data["company_id"])

        lead_obj = Lead.objects.get(id=lead_id)
        self.assertEqual(lead_obj.status, "converted")
        self.assertTrue(
            Contact.objects.filter(
                organization=self.org_a, email="jordan@northstar.io"
            ).exists()
        )

    def test_organization_isolation_prevents_cross_tenant_access(self):
        lead_a = Lead.objects.create(
            organization=self.org_a,
            name="Confidential Lead",
            email="secret@alpha.com",
        )

        # Org B user tries to list and retrieve Org A's lead
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token_b}")
        list_res = self.client.get("/api/v1/leads/")
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(list_res.data["count"], 0)

        detail_res = self.client.get(f"/api/v1/leads/{lead_a.id}/")
        self.assertEqual(detail_res.status_code, status.HTTP_404_NOT_FOUND)

        delete_res = self.client.delete(f"/api/v1/leads/{lead_a.id}/")
        self.assertEqual(delete_res.status_code, status.HTTP_404_NOT_FOUND)

    def test_sales_rep_cannot_delete_lead(self):
        lead_a = Lead.objects.create(
            organization=self.org_a,
            name="Protected Lead",
            email="lead@alpha.com",
        )
        rep_login = self.client.post(
            "/api/v1/auth/login/",
            {"email": "rep@alpha.com", "password": "Password123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {rep_login.data['access']}"
        )
        del_res = self.client.delete(f"/api/v1/leads/{lead_a.id}/")
        self.assertEqual(del_res.status_code, status.HTTP_403_FORBIDDEN)

    def test_lead_conversion_reuses_existing_contact_without_duplicate(self):
        Contact.objects.create(
            organization=self.org_a,
            first_name="Existing",
            last_name="Person",
            email="existing@acme.io",
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token_a}")
        create_res = self.client.post(
            "/api/v1/leads/",
            {
                "name": "Existing Person",
                "email": "existing@acme.io",
                "company": "Acme Partners",
            },
            format="json",
        )
        lead_id = create_res.data["id"]
        conv_res = self.client.post(f"/api/v1/leads/{lead_id}/convert/")
        self.assertEqual(conv_res.status_code, status.HTTP_200_OK)
        self.assertEqual(
            Contact.objects.filter(
                organization=self.org_a, email__iexact="existing@acme.io"
            ).count(),
            1,
        )

from rest_framework import status
from rest_framework.test import APITestCase
from apps.accounts.models import User
from apps.companies.models import Company
from apps.deals.models import DealStageHistory
from apps.organizations.models import Organization


class DealsCompaniesContactsTests(APITestCase):
    def setUp(self):
        self.org_a = Organization.objects.create(name="Alpha Inc")
        self.org_b = Organization.objects.create(name="Beta Inc")

        self.user_a = User.objects.create_user(
            email="owner@alpha.io",
            password="Password123!",
            first_name="Alpha",
            last_name="Owner",
            organization=self.org_a,
            role="admin",
        )
        res = self.client.post(
            "/api/v1/auth/login/",
            {"email": "owner@alpha.io", "password": "Password123!"},
            format="json",
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_company_contact_deal_and_stage_history(self):
        comp_res = self.client.post(
            "/api/v1/companies/",
            {
                "name": "Horizon Cloud",
                "industry": "SaaS",
                "website": "https://horizon.example.com",
                "location": "Austin, TX",
            },
            format="json",
        )
        self.assertEqual(comp_res.status_code, status.HTTP_201_CREATED)
        company_id = comp_res.data["id"]

        contact_res = self.client.post(
            "/api/v1/contacts/",
            {
                "first_name": "Elena",
                "last_name": "Rostova",
                "email": "elena@horizon.example.com",
                "job_title": "CTO",
                "company": company_id,
            },
            format="json",
        )
        self.assertEqual(contact_res.status_code, status.HTTP_201_CREATED)
        contact_id = contact_res.data["id"]

        deal_res = self.client.post(
            "/api/v1/deals/",
            {
                "title": "Horizon Enterprise License",
                "value": 50000,
                "stage": "new",
                "company": company_id,
                "contact": contact_id,
                "assigned_to": self.user_a.id,
            },
            format="json",
        )
        self.assertEqual(deal_res.status_code, status.HTTP_201_CREATED)
        deal_id = deal_res.data["id"]

        # Transition stage via change-stage endpoint
        stage_res = self.client.post(
            f"/api/v1/deals/{deal_id}/change-stage/",
            {"stage": "proposal"},
            format="json",
        )
        self.assertEqual(stage_res.status_code, status.HTTP_200_OK)
        self.assertEqual(stage_res.data["stage"], "proposal")

        # Transition to won via PATCH (used by frontend Kanban drag-and-drop)
        won_res = self.client.patch(
            f"/api/v1/deals/{deal_id}/",
            {"stage": "won"},
            format="json",
        )
        self.assertEqual(won_res.status_code, status.HTTP_200_OK)
        self.assertIsNotNone(won_res.data["closed_at"])

        history_count = DealStageHistory.objects.filter(deal_id=deal_id).count()
        self.assertEqual(history_count, 3)  # creation + proposal + won

        # Company annotations reflect contact and deal value
        comp_detail = self.client.get(f"/api/v1/companies/{company_id}/")
        self.assertEqual(comp_detail.data["contacts_count"], 1)
        self.assertEqual(float(comp_detail.data["total_deal_value"]), 50000.0)

    def test_cross_organization_company_assignment_rejected(self):
        foreign_company = Company.objects.create(
            organization=self.org_b, name="Foreign Co"
        )
        res = self.client.post(
            "/api/v1/contacts/",
            {
                "first_name": "Bad",
                "last_name": "Link",
                "email": "bad@link.com",
                "company": foreign_company.id,
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

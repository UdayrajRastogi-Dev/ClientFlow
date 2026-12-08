from datetime import timedelta
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from apps.accounts.models import User
from apps.companies.models import Company
from apps.contacts.models import Contact
from apps.deals.models import Deal
from apps.leads.models import Lead
from apps.notifications.models import Notification
from apps.notifications.tasks import dispatch_task_deadline_reminders
from apps.organizations.models import Organization


class TasksNotificationsAnalyticsTests(APITestCase):
    def setUp(self):
        self.org = Organization.objects.create(name="Metrics Corp")
        self.user = User.objects.create_user(
            email="exec@metrics.io",
            password="Password123!",
            first_name="Maya",
            last_name="Lin",
            organization=self.org,
            role="admin",
        )
        login_res = self.client.post(
            "/api/v1/auth/login/",
            {"email": "exec@metrics.io", "password": "Password123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}"
        )

    def test_tasks_overdue_filter_and_notifications_task(self):
        yesterday = (timezone.localdate() - timedelta(days=1)).isoformat()
        tomorrow = (timezone.localdate() + timedelta(days=1)).isoformat()

        t1 = self.client.post(
            "/api/v1/tasks/",
            {
                "title": "Follow up overdue",
                "due_date": yesterday,
                "priority": "urgent",
                "status": "pending",
                "assigned_to": self.user.id,
            },
            format="json",
        )
        self.assertEqual(t1.status_code, status.HTTP_201_CREATED)
        self.assertTrue(t1.data["is_overdue"])

        t2 = self.client.post(
            "/api/v1/tasks/",
            {
                "title": "Prepare demo",
                "due_date": tomorrow,
                "priority": "medium",
                "status": "pending",
                "assigned_to": self.user.id,
            },
            format="json",
        )
        self.assertEqual(t2.status_code, status.HTTP_201_CREATED)

        overdue_res = self.client.get("/api/v1/tasks/?overdue=true")
        self.assertEqual(overdue_res.status_code, status.HTTP_200_OK)
        self.assertEqual(overdue_res.data["count"], 1)

        # Celery reminder task creates notifications for due/overdue tasks
        created_count = dispatch_task_deadline_reminders()
        self.assertEqual(created_count, 2)

        notif_res = self.client.get("/api/v1/notifications/")
        self.assertEqual(notif_res.data["count"], 2)

        first_id = notif_res.data["results"][0]["id"]
        mark_res = self.client.post(f"/api/v1/notifications/{first_id}/read/")
        self.assertEqual(mark_res.status_code, status.HTTP_200_OK)

        mark_all_res = self.client.post("/api/v1/notifications/read-all/")
        self.assertEqual(mark_all_res.status_code, status.HTTP_200_OK)
        self.assertEqual(
            Notification.objects.filter(recipient=self.user, is_read=False).count(),
            0,
        )

    def test_analytics_calculations_and_global_search(self):
        comp = Company.objects.create(organization=self.org, name="Apex FinTech")
        Contact.objects.create(
            organization=self.org,
            first_name="Liam",
            last_name="Patel",
            email="liam@apex.io",
            company=comp,
        )
        Lead.objects.create(
            organization=self.org,
            name="Apex Lead",
            email="lead@apex.io",
            status="converted",
            assigned_to=self.user,
        )
        Lead.objects.create(
            organization=self.org,
            name="Open Lead",
            email="open@apex.io",
            status="new",
            assigned_to=self.user,
        )
        Deal.objects.create(
            organization=self.org,
            title="Apex Annual Deal",
            value=75000,
            stage="won",
            company=comp,
            assigned_to=self.user,
        )
        Deal.objects.create(
            organization=self.org,
            title="Apex Expansion",
            value=25000,
            stage="proposal",
            company=comp,
            assigned_to=self.user,
        )

        dash_res = self.client.get("/api/v1/dashboard/overview/?period=30d")
        self.assertEqual(dash_res.status_code, status.HTTP_200_OK)
        self.assertEqual(dash_res.data["total_leads"], 2)
        self.assertEqual(dash_res.data["total_contacts"], 1)
        self.assertEqual(dash_res.data["active_deals"], 1)
        self.assertEqual(dash_res.data["total_revenue"], 75000.0)
        self.assertEqual(dash_res.data["conversion_rate"], 50.0)

        rep_res = self.client.get("/api/v1/reports/analytics/?range=30d")
        self.assertEqual(rep_res.status_code, status.HTTP_200_OK)
        self.assertEqual(rep_res.data["summary"]["total_revenue"], 75000.0)
        self.assertEqual(rep_res.data["summary"]["won_deals_count"], 1)

        search_res = self.client.get("/api/v1/search/?q=Apex")
        self.assertEqual(search_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(search_res.data["companies"]), 1)
        self.assertEqual(len(search_res.data["deals"]), 2)

    def test_openapi_schema_and_docs_endpoints(self):
        schema_res = self.client.get("/api/schema/")
        self.assertEqual(schema_res.status_code, status.HTTP_200_OK)
        docs_res = self.client.get("/api/docs/")
        self.assertEqual(docs_res.status_code, status.HTTP_200_OK)
        redoc_res = self.client.get("/api/redoc/")
        self.assertEqual(redoc_res.status_code, status.HTTP_200_OK)

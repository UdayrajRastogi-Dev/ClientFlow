from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from apps.accounts.views import NotificationPreferencesView
from apps.analytics.views import (
    DashboardOverviewView,
    GlobalSearchView,
    ReportsAnalyticsView,
)
from apps.organizations.views import CurrentOrganizationSettingsView


@extend_schema(responses={200: OpenApiTypes.OBJECT}, tags=["Health"])
@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    return Response({"status": "ok", "service": "clientflow-api"})


api_v1_patterns = [
    path("health/", health_check, name="health-check"),
    path("auth/", include("apps.accounts.urls")),
    path("organizations/", include("apps.organizations.urls")),
    path("leads/", include("apps.leads.urls")),
    path("contacts/", include("apps.contacts.urls")),
    path("companies/", include("apps.companies.urls")),
    path("deals/", include("apps.deals.urls")),
    path("tasks/", include("apps.tasks.urls")),
    path("activities/", include("apps.activities.urls")),
    path("notifications/", include("apps.notifications.urls")),
    path("analytics/", include("apps.analytics.urls")),
    path("dashboard/overview/", DashboardOverviewView.as_view(), name="dashboard-overview"),
    path("reports/analytics/", ReportsAnalyticsView.as_view(), name="reports-analytics"),
    path("search/", GlobalSearchView.as_view(), name="global-search"),
    path(
        "settings/organization/",
        CurrentOrganizationSettingsView.as_view(),
        name="settings-organization",
    ),
    path(
        "settings/notifications/",
        NotificationPreferencesView.as_view(),
        name="settings-notifications",
    ),
    path("", include("apps.teams.urls")),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/", include(api_v1_patterns)),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
    path(
        "api/redoc/",
        SpectacularRedocView.as_view(url_name="schema"),
        name="redoc",
    ),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

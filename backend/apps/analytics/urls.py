from django.urls import path
from .views import (
    DashboardOverviewView,
    DealAnalyticsView,
    LeadAnalyticsView,
    ReportsAnalyticsView,
    RevenueAnalyticsView,
    TeamPerformanceAnalyticsView,
)

urlpatterns = [
    path("dashboard/", DashboardOverviewView.as_view(), name="analytics-dashboard"),
    path("revenue/", RevenueAnalyticsView.as_view(), name="analytics-revenue"),
    path("leads/", LeadAnalyticsView.as_view(), name="analytics-leads"),
    path("deals/", DealAnalyticsView.as_view(), name="analytics-deals"),
    path(
        "team-performance/",
        TeamPerformanceAnalyticsView.as_view(),
        name="analytics-team-performance",
    ),
    path("reports/", ReportsAnalyticsView.as_view(), name="analytics-reports"),
]

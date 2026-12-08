from django.db.models import Q
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from common.permissions import IsOrganizationMember
from apps.companies.models import Company
from apps.contacts.models import Contact
from apps.deals.models import Deal
from apps.leads.models import Lead
from .services import build_dashboard_overview, build_reports_analytics


class DashboardOverviewView(APIView):
    permission_classes = [IsOrganizationMember]

    @extend_schema(
        parameters=[
            OpenApiParameter("period", OpenApiTypes.STR, description="7d, 30d, 90d, or 12m")
        ],
        responses={200: OpenApiTypes.OBJECT},
        tags=["Analytics"],
    )
    def get(self, request):
        period = request.query_params.get("period", "30d")
        data = build_dashboard_overview(
            organization_id=request.user.organization_id,
            period=period,
            request=request,
        )
        return Response(data, status=status.HTTP_200_OK)


class ReportsAnalyticsView(APIView):
    permission_classes = [IsOrganizationMember]

    @extend_schema(
        parameters=[
            OpenApiParameter("range", OpenApiTypes.STR, description="7d, 30d, 90d, 12m, or custom"),
            OpenApiParameter("start_date", OpenApiTypes.DATE),
            OpenApiParameter("end_date", OpenApiTypes.DATE),
        ],
        responses={200: OpenApiTypes.OBJECT},
        tags=["Analytics"],
    )
    def get(self, request):
        range_key = request.query_params.get("range", "30d")
        start_date = request.query_params.get("start_date")
        end_date = request.query_params.get("end_date")
        data = build_reports_analytics(
            organization_id=request.user.organization_id,
            range_key=range_key,
            start_str=start_date,
            end_str=end_date,
        )
        return Response(data, status=status.HTTP_200_OK)


class RevenueAnalyticsView(APIView):
    permission_classes = [IsOrganizationMember]

    @extend_schema(responses={200: OpenApiTypes.OBJECT}, tags=["Analytics"])
    def get(self, request):
        range_key = request.query_params.get("range", "30d")
        data = build_reports_analytics(
            organization_id=request.user.organization_id,
            range_key=range_key,
            start_str=request.query_params.get("start_date"),
            end_str=request.query_params.get("end_date"),
        )
        return Response(
            {
                "summary": data["summary"],
                "revenue_analytics": data["revenue_analytics"],
            },
            status=status.HTTP_200_OK,
        )


class LeadAnalyticsView(APIView):
    permission_classes = [IsOrganizationMember]

    @extend_schema(responses={200: OpenApiTypes.OBJECT}, tags=["Analytics"])
    def get(self, request):
        range_key = request.query_params.get("range", "30d")
        data = build_reports_analytics(
            organization_id=request.user.organization_id,
            range_key=range_key,
            start_str=request.query_params.get("start_date"),
            end_str=request.query_params.get("end_date"),
        )
        return Response(
            {
                "lead_conversion_rate": data["summary"]["lead_conversion_rate"],
                "lead_conversion": data["lead_conversion"],
            },
            status=status.HTTP_200_OK,
        )


class DealAnalyticsView(APIView):
    permission_classes = [IsOrganizationMember]

    @extend_schema(responses={200: OpenApiTypes.OBJECT}, tags=["Analytics"])
    def get(self, request):
        range_key = request.query_params.get("range", "30d")
        data = build_reports_analytics(
            organization_id=request.user.organization_id,
            range_key=range_key,
            start_str=request.query_params.get("start_date"),
            end_str=request.query_params.get("end_date"),
        )
        return Response(
            {
                "sales_performance": data["sales_performance"],
                "deal_stage_distribution": data["deal_stage_distribution"],
            },
            status=status.HTTP_200_OK,
        )


class TeamPerformanceAnalyticsView(APIView):
    permission_classes = [IsOrganizationMember]

    @extend_schema(responses={200: OpenApiTypes.OBJECT}, tags=["Analytics"])
    def get(self, request):
        range_key = request.query_params.get("range", "30d")
        data = build_reports_analytics(
            organization_id=request.user.organization_id,
            range_key=range_key,
            start_str=request.query_params.get("start_date"),
            end_str=request.query_params.get("end_date"),
        )
        return Response(
            {"team_performance": data["team_performance"]},
            status=status.HTTP_200_OK,
        )


class GlobalSearchView(APIView):
    permission_classes = [IsOrganizationMember]

    @extend_schema(
        parameters=[OpenApiParameter("q", OpenApiTypes.STR, required=True)],
        responses={200: OpenApiTypes.OBJECT},
        tags=["Search"],
    )
    def get(self, request):
        q = (request.query_params.get("q") or "").strip()
        if len(q) < 1:
            return Response(
                {"leads": [], "contacts": [], "companies": [], "deals": []},
                status=status.HTTP_200_OK,
            )

        org_id = request.user.organization_id

        leads = list(
            Lead.objects.filter(organization_id=org_id)
            .filter(
                Q(name__icontains=q) | Q(email__icontains=q) | Q(company__icontains=q)
            )
            .values("id", "name", "email", "company", "status")[:5]
        )

        contact_objs = (
            Contact.objects.filter(organization_id=org_id)
            .select_related("company")
            .filter(
                Q(first_name__icontains=q)
                | Q(last_name__icontains=q)
                | Q(email__icontains=q)
            )[:5]
        )
        contacts = [
            {
                "id": c.id,
                "first_name": c.first_name,
                "last_name": c.last_name,
                "full_name": c.full_name,
                "email": c.email,
                "company_name": c.company.name if c.company else "",
            }
            for c in contact_objs
        ]

        companies = list(
            Company.objects.filter(organization_id=org_id)
            .filter(Q(name__icontains=q) | Q(industry__icontains=q))
            .values("id", "name", "industry", "location")[:5]
        )

        deal_objs = (
            Deal.objects.filter(organization_id=org_id)
            .select_related("company")
            .filter(Q(title__icontains=q) | Q(company__name__icontains=q))[:5]
        )
        deals = [
            {
                "id": d.id,
                "title": d.title,
                "value": float(d.value),
                "stage": d.stage,
                "company_name": d.company.name if d.company else "",
            }
            for d in deal_objs
        ]

        return Response(
            {
                "leads": leads,
                "contacts": contacts,
                "companies": companies,
                "deals": deals,
            },
            status=status.HTTP_200_OK,
        )

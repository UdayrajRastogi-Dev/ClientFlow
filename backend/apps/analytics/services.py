from datetime import datetime, time, timedelta
from decimal import Decimal
from django.db.models import Avg, Count, DecimalField, F, Q, Sum
from django.db.models.functions import Coalesce, TruncDay, TruncMonth
from django.utils import timezone
from apps.accounts.models import User
from apps.activities.models import Activity
from apps.activities.serializers import ActivitySerializer
from apps.companies.models import Company
from apps.contacts.models import Contact
from apps.deals.models import Deal
from apps.deals.serializers import DealSerializer
from apps.leads.models import Lead
from apps.tasks.models import Task
from apps.tasks.serializers import TaskSerializer


def resolve_date_range(range_key: str, start_str: str | None = None, end_str: str | None = None):
    now = timezone.now()
    if range_key == "custom" and start_str and end_str:
        try:
            start_dt = timezone.make_aware(
                datetime.combine(datetime.fromisoformat(start_str).date(), time.min)
            )
            end_dt = timezone.make_aware(
                datetime.combine(datetime.fromisoformat(end_str).date(), time.max)
            )
            return start_dt, end_dt, (end_dt - start_dt).days <= 60
        except ValueError:
            pass

    days_map = {
        "7d": 7,
        "30d": 30,
        "90d": 90,
        "12m": 365,
    }
    days = days_map.get(range_key, 30)
    start_dt = now - timedelta(days=days)
    use_daily = days <= 30
    return start_dt, now, use_daily


def _calc_growth(current_val: float, prev_val: float) -> float:
    if prev_val == 0:
        return 100.0 if current_val > 0 else 0.0
    return round(((current_val - prev_val) / prev_val) * 100.0, 1)


def build_dashboard_overview(organization_id: int, period: str = "30d", request=None):
    start_dt, end_dt, use_daily = resolve_date_range(period)
    span = end_dt - start_dt
    prev_start = start_dt - span

    leads_qs = Lead.objects.filter(organization_id=organization_id)
    contacts_qs = Contact.objects.filter(organization_id=organization_id)
    companies_qs = Company.objects.filter(organization_id=organization_id)
    deals_qs = Deal.objects.filter(organization_id=organization_id)

    total_leads = leads_qs.count()
    new_leads = leads_qs.filter(created_at__gte=start_dt, created_at__lte=end_dt).count()
    prev_leads = leads_qs.filter(created_at__gte=prev_start, created_at__lt=start_dt).count()

    total_contacts = contacts_qs.count()
    curr_contacts = contacts_qs.filter(created_at__gte=start_dt, created_at__lte=end_dt).count()
    prev_contacts = contacts_qs.filter(created_at__gte=prev_start, created_at__lt=start_dt).count()

    total_companies = companies_qs.count()

    active_deals = deals_qs.exclude(stage__in=["won", "lost"]).count()
    curr_deals = deals_qs.filter(created_at__gte=start_dt, created_at__lte=end_dt).count()
    prev_deals = deals_qs.filter(created_at__gte=prev_start, created_at__lt=start_dt).count()

    won_deals_qs = deals_qs.filter(stage="won")
    lost_deals_count = deals_qs.filter(stage="lost").count()
    won_deals_count = won_deals_qs.count()

    total_revenue = float(
        won_deals_qs.aggregate(
            total=Coalesce(Sum("value"), Decimal("0.00"), output_field=DecimalField())
        )["total"]
    )
    curr_revenue = float(
        won_deals_qs.filter(created_at__gte=start_dt, created_at__lte=end_dt).aggregate(
            total=Coalesce(Sum("value"), Decimal("0.00"), output_field=DecimalField())
        )["total"]
    )
    prev_revenue = float(
        won_deals_qs.filter(created_at__gte=prev_start, created_at__lt=start_dt).aggregate(
            total=Coalesce(Sum("value"), Decimal("0.00"), output_field=DecimalField())
        )["total"]
    )

    expected_revenue = float(
        deals_qs.exclude(stage__in=["won", "lost"]).aggregate(
            total=Coalesce(Sum("value"), Decimal("0.00"), output_field=DecimalField())
        )["total"]
    )

    converted_leads = leads_qs.filter(status="converted").count()
    conversion_rate = round((converted_leads / total_leads) * 100.0, 1) if total_leads else 0.0

    curr_conv = leads_qs.filter(
        status="converted", created_at__gte=start_dt, created_at__lte=end_dt
    ).count()
    prev_conv = leads_qs.filter(
        status="converted", created_at__gte=prev_start, created_at__lt=start_dt
    ).count()
    curr_rate = (curr_conv / new_leads) * 100.0 if new_leads else 0.0
    prev_rate = (prev_conv / prev_leads) * 100.0 if prev_leads else 0.0

    trunc_fn = TruncDay("created_at") if use_daily else TruncMonth("created_at")
    fmt = "%b %d" if use_daily else "%b %Y"

    rev_rows = (
        won_deals_qs.filter(created_at__gte=start_dt, created_at__lte=end_dt)
        .annotate(bucket=trunc_fn)
        .values("bucket")
        .annotate(revenue=Coalesce(Sum("value"), Decimal("0.00"), output_field=DecimalField()))
        .order_by("bucket")
    )
    revenue_series = [
        {"period": r["bucket"].strftime(fmt), "revenue": float(r["revenue"])}
        for r in rev_rows
        if r["bucket"] is not None
    ]

    lead_rows = (
        leads_qs.filter(created_at__gte=start_dt, created_at__lte=end_dt)
        .annotate(bucket=trunc_fn)
        .values("bucket")
        .annotate(
            leads=Count("id"),
            qualified=Count("id", filter=Q(status__in=["qualified", "converted"])),
        )
        .order_by("bucket")
    )
    lead_acquisition_series = [
        {
            "period": r["bucket"].strftime(fmt),
            "leads": r["leads"],
            "qualified": r["qualified"],
        }
        for r in lead_rows
        if r["bucket"] is not None
    ]

    stage_rows = (
        deals_qs.values("stage")
        .annotate(
            count=Count("id"),
            value=Coalesce(Sum("value"), Decimal("0.00"), output_field=DecimalField()),
        )
    )
    stage_map = {r["stage"]: r for r in stage_rows}
    pipeline_overview = [
        {
            "stage": stage_key,
            "label": stage_label,
            "count": stage_map.get(stage_key, {}).get("count", 0),
            "value": float(stage_map.get(stage_key, {}).get("value", 0)),
        }
        for stage_key, stage_label in Deal.STAGE_CHOICES
    ]

    recent_activities = Activity.objects.filter(
        organization_id=organization_id
    ).select_related("performed_by", "lead", "contact", "company", "deal")[:8]

    upcoming_tasks = (
        Task.objects.filter(organization_id=organization_id)
        .exclude(status__in=["completed", "cancelled"])
        .select_related("assigned_to", "related_lead", "related_contact", "related_deal")
        .order_by("due_date")[:8]
    )

    recent_deals = deals_qs.select_related("company", "contact", "assigned_to")[:6]

    ctx = {"request": request} if request else {}
    return {
        "total_leads": total_leads,
        "new_leads": new_leads,
        "leads_growth": _calc_growth(new_leads, prev_leads),
        "total_contacts": total_contacts,
        "contacts_growth": _calc_growth(curr_contacts, prev_contacts),
        "total_companies": total_companies,
        "active_deals": active_deals,
        "won_deals": won_deals_count,
        "lost_deals": lost_deals_count,
        "deals_growth": _calc_growth(curr_deals, prev_deals),
        "total_revenue": total_revenue,
        "expected_revenue": expected_revenue,
        "revenue_growth": _calc_growth(curr_revenue, prev_revenue),
        "conversion_rate": conversion_rate,
        "conversion_growth": round(curr_rate - prev_rate, 1),
        "revenue_series": revenue_series,
        "lead_acquisition_series": lead_acquisition_series,
        "pipeline_overview": pipeline_overview,
        "recent_activities": ActivitySerializer(recent_activities, many=True, context=ctx).data,
        "upcoming_tasks": TaskSerializer(upcoming_tasks, many=True, context=ctx).data,
        "recent_deals": DealSerializer(recent_deals, many=True, context=ctx).data,
    }


def build_reports_analytics(
    organization_id: int,
    range_key: str = "30d",
    start_str: str | None = None,
    end_str: str | None = None,
):
    start_dt, end_dt, use_daily = resolve_date_range(range_key, start_str, end_str)
    trunc_fn = TruncDay("created_at") if use_daily else TruncMonth("created_at")
    fmt = "%b %d" if use_daily else "%b %Y"

    deals_qs = Deal.objects.filter(
        organization_id=organization_id,
        created_at__gte=start_dt,
        created_at__lte=end_dt,
    )
    leads_qs = Lead.objects.filter(
        organization_id=organization_id,
        created_at__gte=start_dt,
        created_at__lte=end_dt,
    )

    won_deals = deals_qs.filter(stage="won")
    lost_deals_count = deals_qs.filter(stage="lost").count()
    won_count = won_deals.count()

    agg = won_deals.aggregate(
        total=Coalesce(Sum("value"), Decimal("0.00"), output_field=DecimalField()),
        avg=Coalesce(Avg("value"), Decimal("0.00"), output_field=DecimalField()),
    )
    total_revenue = float(agg["total"])
    avg_deal_size = float(agg["avg"])

    total_leads = leads_qs.count()
    converted_leads = leads_qs.filter(status="converted").count()
    lead_conversion_rate = round((converted_leads / total_leads) * 100.0, 1) if total_leads else 0.0

    closed_total = won_count + lost_deals_count
    win_rate = round((won_count / closed_total) * 100.0, 1) if closed_total else 0.0

    # Average sales cycle days for closed-won deals
    cycle_deals = won_deals.filter(closed_at__isnull=False).annotate(
        duration=F("closed_at") - F("created_at")
    )
    cycle_days = [max(0, d.duration.days) for d in cycle_deals]
    sales_cycle_days = round(sum(cycle_days) / len(cycle_days)) if cycle_days else 0

    rev_rows = (
        deals_qs.annotate(bucket=trunc_fn)
        .values("bucket")
        .annotate(
            revenue=Coalesce(
                Sum("value", filter=Q(stage="won")),
                Decimal("0.00"),
                output_field=DecimalField(),
            ),
            forecast=Coalesce(
                Sum("value", filter=~Q(stage="lost")),
                Decimal("0.00"),
                output_field=DecimalField(),
            ),
        )
        .order_by("bucket")
    )
    revenue_analytics = [
        {
            "period": r["bucket"].strftime(fmt),
            "revenue": float(r["revenue"]),
            "forecast": float(r["forecast"]),
        }
        for r in rev_rows
        if r["bucket"] is not None
    ]

    lead_rows = (
        leads_qs.annotate(bucket=trunc_fn)
        .values("bucket")
        .annotate(
            total_leads=Count("id"),
            converted_leads=Count("id", filter=Q(status="converted")),
        )
        .order_by("bucket")
    )
    lead_conversion = []
    for r in lead_rows:
        if r["bucket"] is None:
            continue
        tot = r["total_leads"]
        conv = r["converted_leads"]
        lead_conversion.append(
            {
                "period": r["bucket"].strftime(fmt),
                "total_leads": tot,
                "converted_leads": conv,
                "conversion_rate": round((conv / tot) * 100.0, 1) if tot else 0.0,
            }
        )

    sales_rows = (
        deals_qs.annotate(bucket=trunc_fn)
        .values("bucket")
        .annotate(
            won=Count("id", filter=Q(stage="won")),
            lost=Count("id", filter=Q(stage="lost")),
            open=Count("id", filter=~Q(stage__in=["won", "lost"])),
        )
        .order_by("bucket")
    )
    sales_performance = [
        {
            "period": r["bucket"].strftime(fmt),
            "won": r["won"],
            "lost": r["lost"],
            "open": r["open"],
        }
        for r in sales_rows
        if r["bucket"] is not None
    ]

    stage_rows = (
        deals_qs.values("stage")
        .annotate(
            count=Count("id"),
            value=Coalesce(Sum("value"), Decimal("0.00"), output_field=DecimalField()),
        )
    )
    stage_map = {r["stage"]: r for r in stage_rows}
    deal_stage_distribution = [
        {
            "stage": stage_key,
            "count": stage_map.get(stage_key, {}).get("count", 0),
            "value": float(stage_map.get(stage_key, {}).get("value", 0)),
        }
        for stage_key, _ in Deal.STAGE_CHOICES
    ]

    members = (
        User.objects.filter(organization_id=organization_id, is_active=True)
        .annotate(
            leads_assigned=Count(
                "assigned_leads",
                filter=Q(
                    assigned_leads__created_at__gte=start_dt,
                    assigned_leads__created_at__lte=end_dt,
                ),
                distinct=True,
            ),
            leads_converted=Count(
                "assigned_leads",
                filter=Q(
                    assigned_leads__status="converted",
                    assigned_leads__created_at__gte=start_dt,
                    assigned_leads__created_at__lte=end_dt,
                ),
                distinct=True,
            ),
            deals_won=Count(
                "assigned_deals",
                filter=Q(
                    assigned_deals__stage="won",
                    assigned_deals__created_at__gte=start_dt,
                    assigned_deals__created_at__lte=end_dt,
                ),
                distinct=True,
            ),
            revenue_generated=Coalesce(
                Sum(
                    "assigned_deals__value",
                    filter=Q(
                        assigned_deals__stage="won",
                        assigned_deals__created_at__gte=start_dt,
                        assigned_deals__created_at__lte=end_dt,
                    ),
                ),
                Decimal("0.00"),
                output_field=DecimalField(),
            ),
        )
        .order_by("-revenue_generated", "first_name")
    )

    team_performance = [
        {
            "user_id": m.id,
            "name": m.full_name or m.email,
            "role": m.role,
            "leads_assigned": m.leads_assigned,
            "deals_won": m.deals_won,
            "revenue_generated": float(m.revenue_generated),
            "conversion_rate": (
                round((m.leads_converted / m.leads_assigned) * 100.0, 1)
                if m.leads_assigned
                else 0.0
            ),
        }
        for m in members
    ]

    return {
        "summary": {
            "total_revenue": total_revenue,
            "won_deals_count": won_count,
            "avg_deal_size": round(avg_deal_size, 2),
            "lead_conversion_rate": lead_conversion_rate,
            "win_rate": win_rate,
            "sales_cycle_days": sales_cycle_days,
        },
        "revenue_analytics": revenue_analytics,
        "lead_conversion": lead_conversion,
        "sales_performance": sales_performance,
        "deal_stage_distribution": deal_stage_distribution,
        "team_performance": team_performance,
    }

import Link from "next/link";
import {
  Contact2,
  DollarSign,
  Kanban,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  cn,
  formatCurrency,
  formatNumber,
  formatPercent,
} from "@/lib/utils";
import type { DashboardMetrics } from "@/types";

export function KpiGrid({ data }: { data: DashboardMetrics }) {
  const kpis = [
    {
      label: "Total Leads",
      value: formatNumber(data.total_leads),
      growth: data.leads_growth,
      icon: UserPlus,
      href: "/leads",
    },
    {
      label: "Total Contacts",
      value: formatNumber(data.total_contacts),
      growth: data.contacts_growth,
      icon: Contact2,
      href: "/contacts",
    },
    {
      label: "Active Deals",
      value: formatNumber(data.active_deals),
      growth: data.deals_growth,
      icon: Kanban,
      href: "/pipeline",
    },
    {
      label: "Total Revenue",
      value: formatCurrency(data.total_revenue),
      growth: data.revenue_growth,
      icon: DollarSign,
      href: "/reports",
    },
    {
      label: "Conversion Rate",
      value: formatPercent(data.conversion_rate),
      growth: data.conversion_growth,
      icon: TrendingUp,
      href: "/reports",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        const hasGrowth = typeof kpi.growth === "number";
        const positive = (kpi.growth ?? 0) >= 0;
        return (
          <Link key={kpi.label} href={kpi.href} className="group block">
            <Card className="transition-colors hover:border-primary/40">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    {kpi.label}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-semibold tracking-tight text-foreground">
                    {kpi.value}
                  </span>
                  {hasGrowth && (
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[11px] font-medium",
                        positive
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                      )}
                    >
                      {positive ? "+" : ""}
                      {kpi.growth?.toFixed(1)}%
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}

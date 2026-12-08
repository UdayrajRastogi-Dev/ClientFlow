"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { reportsService } from "@/services/reports.service";
import {
  exportToCsv,
  formatCurrency,
  formatNumber,
  formatPercent,
} from "@/lib/utils";
import { ROLE_LABELS } from "@/lib/permissions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DealStagePieChart,
  LeadConversionChart,
  RevenueAnalyticsChart,
  SalesPerformanceChart,
} from "@/components/charts/ReportCharts";

type RangeOption = "7d" | "30d" | "90d" | "12m" | "custom";

export default function ReportsPage() {
  const [range, setRange] = React.useState<RangeOption>("30d");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");

  const queryParams = React.useMemo(
    () => ({
      range,
      start_date: range === "custom" && startDate ? startDate : undefined,
      end_date: range === "custom" && endDate ? endDate : undefined,
    }),
    [range, startDate, endDate]
  );

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["reports", "analytics", queryParams],
    queryFn: () => reportsService.getAnalytics(queryParams),
    enabled: range !== "custom" || Boolean(startDate && endDate),
  });

  const handleExportCsv = () => {
    if (!data?.team_performance?.length) return;
    exportToCsv(
      `clientflow-team-report-${range}.csv`,
      data.team_performance.map((row) => ({
        Member: row.name,
        Role: ROLE_LABELS[row.role] ?? row.role,
        Leads_Assigned: row.leads_assigned,
        Deals_Won: row.deals_won,
        Revenue_Generated: row.revenue_generated,
        Conversion_Rate_Pct: row.conversion_rate,
      }))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Date Range Filter */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Reports & Analytics
          </h2>
          <p className="text-xs text-muted-foreground">
            Revenue velocity, conversion funnels, pipeline health, and rep leaderboards
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={range}
            onValueChange={(val) => setRange(val as RangeOption)}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Date Range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="12m">Last 12 months</SelectItem>
              <SelectItem value="custom">Custom range</SelectItem>
            </SelectContent>
          </Select>

          {range === "custom" && (
            <>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-36"
              />
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-36"
              />
            </>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={!data?.team_performance?.length}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Skeleton className="h-80 rounded-xl" />
            <Skeleton className="h-80 rounded-xl" />
          </div>
        </div>
      ) : isError ? (
        <ErrorState
          error={error}
          title="Unable to load reports"
          onRetry={() => void refetch()}
        />
      ) : !data ? (
        <Card className="p-8 text-center text-xs text-muted-foreground">
          Select both a start date and end date to load custom analytics.
        </Card>
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] text-muted-foreground">Total Revenue</p>
                <p className="mt-1.5 text-lg font-semibold text-foreground">
                  {formatCurrency(data.summary.total_revenue)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] text-muted-foreground">Won Deals</p>
                <p className="mt-1.5 text-lg font-semibold text-foreground">
                  {formatNumber(data.summary.won_deals_count)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] text-muted-foreground">Avg Deal Size</p>
                <p className="mt-1.5 text-lg font-semibold text-foreground">
                  {formatCurrency(data.summary.avg_deal_size)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] text-muted-foreground">
                  Lead Conversion
                </p>
                <p className="mt-1.5 text-lg font-semibold text-foreground">
                  {formatPercent(data.summary.lead_conversion_rate)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] text-muted-foreground">Win Rate</p>
                <p className="mt-1.5 text-lg font-semibold text-foreground">
                  {formatPercent(data.summary.win_rate)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] text-muted-foreground">
                  Avg Sales Cycle
                </p>
                <p className="mt-1.5 text-lg font-semibold text-foreground">
                  {data.summary.sales_cycle_days} days
                </p>
              </CardContent>
            </Card>
          </div>

          {/* 4 Charts Grid */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Revenue Analytics</CardTitle>
                <CardDescription>
                  Closed-won revenue compared against pipeline forecast
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RevenueAnalyticsChart data={data.revenue_analytics} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Lead Conversion Analytics</CardTitle>
                <CardDescription>
                  Lead volume, conversions, and conversion percentage
                </CardDescription>
              </CardHeader>
              <CardContent>
                <LeadConversionChart data={data.lead_conversion} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Sales Performance</CardTitle>
                <CardDescription>
                  Won, open, and lost opportunity trends over time
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SalesPerformanceChart data={data.sales_performance} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Deal Stage Distribution</CardTitle>
                <CardDescription>
                  Share of pipeline value across stages
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DealStagePieChart data={data.deal_stage_distribution} />
              </CardContent>
            </Card>
          </div>

          {/* Team Performance Table */}
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle>Team Performance</CardTitle>
              <CardDescription>
                Individual revenue contribution and lead conversion efficiency
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {data.team_performance?.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Team Member</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Leads Assigned</TableHead>
                      <TableHead>Deals Won</TableHead>
                      <TableHead>Conversion Rate</TableHead>
                      <TableHead className="text-right">
                        Revenue Generated
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.team_performance.map((rep) => (
                      <TableRow key={rep.user_id}>
                        <TableCell className="font-medium text-foreground">
                          {rep.name}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {ROLE_LABELS[rep.role] ?? rep.role}
                        </TableCell>
                        <TableCell>{formatNumber(rep.leads_assigned)}</TableCell>
                        <TableCell>{formatNumber(rep.deals_won)}</TableCell>
                        <TableCell>
                          {formatPercent(rep.conversion_rate)}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-foreground">
                          {formatCurrency(rep.revenue_generated)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="p-8 text-center text-xs text-muted-foreground">
                  No team performance metrics recorded for this range.
                </p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

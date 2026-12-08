"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { dashboardService } from "@/services/dashboard.service";
import { tasksService } from "@/services/tasks.service";
import { getApiErrorMessage } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  LeadAcquisitionChart,
  RevenueGrowthChart,
} from "@/components/charts/DashboardCharts";
import { KpiGrid } from "@/components/dashboard/KpiGrid";
import { PipelineOverviewCard } from "@/components/dashboard/PipelineOverviewCard";
import { UpcomingTasksCard } from "@/components/dashboard/UpcomingTasksCard";
import { RecentActivitiesCard } from "@/components/dashboard/RecentActivitiesCard";
import { RecentDealsCard } from "@/components/dashboard/RecentDealsCard";

export default function DashboardOverviewPage() {
  const [period, setPeriod] = React.useState("30d");
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["dashboard", "overview", period],
    queryFn: () => dashboardService.getOverview({ period }),
  });

  const toggleTaskMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string | number;
      status: "pending" | "completed";
    }) => tasksService.toggleStatus(id, status),
    onSuccess: () => {
      toast.success("Task status updated.");
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-9 w-36" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        error={error}
        title="Unable to load dashboard analytics"
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Executive Overview
          </h2>
          <p className="text-xs text-muted-foreground">
            Real-time pipeline health, acquisition velocity, and team execution
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Timeframe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="12m">Last 12 months</SelectItem>
            </SelectContent>
          </Select>
          <Button asChild variant="outline" size="sm">
            <Link href="/reports">Full Reports</Link>
          </Button>
        </div>
      </div>

      <KpiGrid data={data} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle>Revenue Growth</CardTitle>
              <CardDescription>Closed-won revenue trajectory</CardDescription>
            </div>
            <Link
              href="/reports"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Details <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            <RevenueGrowthChart data={data.revenue_series} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle>Lead Acquisition</CardTitle>
              <CardDescription>
                New leads vs. qualified pipeline entrants
              </CardDescription>
            </div>
            <Link
              href="/leads"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              View Leads <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            <LeadAcquisitionChart data={data.lead_acquisition_series} />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <PipelineOverviewCard stages={data.pipeline_overview} />
        <UpcomingTasksCard
          tasks={data.upcoming_tasks}
          onToggleTask={(id, status) =>
            toggleTaskMutation.mutate({ id, status })
          }
        />
        <RecentActivitiesCard activities={data.recent_activities} />
      </div>

      <RecentDealsCard deals={data.recent_deals} />
    </div>
  );
}

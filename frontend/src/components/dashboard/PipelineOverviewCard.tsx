import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DealStageBadge } from "@/components/ui/status-badges";
import { formatCurrency } from "@/lib/utils";
import type { DashboardMetrics } from "@/types";

export function PipelineOverviewCard({
  stages,
}: {
  stages: DashboardMetrics["pipeline_overview"];
}) {
  const maxStageValue = Math.max(1, ...(stages?.map((s) => s.value) ?? [1]));

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle>Sales Pipeline Overview</CardTitle>
          <CardDescription>Deal volume across stages</CardDescription>
        </div>
        <Link
          href="/pipeline"
          className="text-xs font-medium text-primary hover:underline"
        >
          Open Board
        </Link>
      </CardHeader>
      <CardContent className="space-y-3.5">
        {stages?.length ? (
          stages.map((stage) => {
            const widthPct = Math.max(
              6,
              Math.round((stage.value / maxStageValue) * 100)
            );
            return (
              <div key={stage.stage} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <DealStageBadge stage={stage.stage} />
                    <span className="text-muted-foreground">
                      {stage.count} deals
                    </span>
                  </div>
                  <span className="font-semibold text-foreground">
                    {formatCurrency(stage.value)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })
        ) : (
          <p className="py-8 text-center text-xs text-muted-foreground">
            No active pipeline deals yet.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

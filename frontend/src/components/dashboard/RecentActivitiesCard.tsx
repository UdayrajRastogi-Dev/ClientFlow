import Link from "next/link";
import { Activity as ActivityIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ActivityTypeBadge } from "@/components/ui/status-badges";
import { formatRelativeTime } from "@/lib/utils";
import type { Activity } from "@/types";

export function RecentActivitiesCard({
  activities,
}: {
  activities: Activity[];
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle>Recent Activities</CardTitle>
          <CardDescription>Latest customer touchpoints</CardDescription>
        </div>
        <Link
          href="/activities"
          className="text-xs font-medium text-primary hover:underline"
        >
          View All
        </Link>
      </CardHeader>
      <CardContent className="space-y-3">
        {activities?.length ? (
          activities.slice(0, 6).map((act) => (
            <div
              key={act.id}
              className="flex items-start justify-between gap-2 border-b border-border/60 pb-2.5 last:border-0 last:pb-0"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <ActivityTypeBadge type={act.type} />
                  <span className="truncate text-xs font-medium text-foreground">
                    {act.subject}
                  </span>
                </div>
                <p className="truncate text-[11px] text-muted-foreground">
                  {act.entity_name ? `${act.entity_name} · ` : ""}
                  {formatRelativeTime(act.occurred_at)}
                </p>
              </div>
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <ActivityIcon className="h-6 w-6 text-muted-foreground/60" />
            <p className="mt-2 text-xs text-muted-foreground">
              No recent customer activities logged.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DealStageBadge } from "@/components/ui/status-badges";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Deal } from "@/types";

export function RecentDealsCard({ deals }: { deals: Deal[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle>Recent Deals</CardTitle>
          <CardDescription>
            Latest opportunities moving through your pipeline
          </CardDescription>
        </div>
        <Link
          href="/pipeline"
          className="text-xs font-medium text-primary hover:underline"
        >
          Manage Pipeline
        </Link>
      </CardHeader>
      <CardContent>
        {deals?.length ? (
          <div className="divide-y divide-border">
            {deals.map((deal) => (
              <div
                key={deal.id}
                className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <Link
                    href={`/pipeline?deal=${deal.id}`}
                    className="block truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
                  >
                    {deal.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {deal.company_name || deal.company_detail?.name || "No company"}
                    {deal.expected_close_date
                      ? ` · Expected close ${formatDate(deal.expected_close_date)}`
                      : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <DealStageBadge stage={deal.stage} />
                  <span className="min-w-20 text-right text-sm font-semibold text-foreground">
                    {formatCurrency(deal.value)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-xs text-muted-foreground">
            No deals recorded yet.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

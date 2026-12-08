"use client";

import Link from "next/link";
import { CheckSquare } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { PriorityBadge } from "@/components/ui/status-badges";
import { cn, formatDate, isOverdue } from "@/lib/utils";
import type { Task } from "@/types";

interface UpcomingTasksCardProps {
  tasks: Task[];
  onToggleTask: (id: string | number, status: "pending" | "completed") => void;
}

export function UpcomingTasksCard({
  tasks,
  onToggleTask,
}: UpcomingTasksCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle>Upcoming Tasks</CardTitle>
          <CardDescription>Prioritized action items</CardDescription>
        </div>
        <Link
          href="/tasks"
          className="text-xs font-medium text-primary hover:underline"
        >
          View All
        </Link>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {tasks?.length ? (
          tasks.slice(0, 6).map((task) => {
            const overdue = isOverdue(
              task.due_date,
              task.status === "completed"
            );
            return (
              <div
                key={task.id}
                className="flex items-start gap-2.5 rounded-lg border border-border/70 p-2.5 transition-colors hover:bg-muted/40"
              >
                <Checkbox
                  checked={task.status === "completed"}
                  onCheckedChange={(checked) =>
                    onToggleTask(task.id, checked ? "completed" : "pending")
                  }
                  className="mt-0.5"
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "truncate text-xs font-medium",
                      task.status === "completed" &&
                        "line-through text-muted-foreground"
                    )}
                  >
                    {task.title}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-[11px]">
                    <span
                      className={
                        overdue
                          ? "font-medium text-red-600"
                          : "text-muted-foreground"
                      }
                    >
                      {overdue ? "Overdue · " : ""}
                      {formatDate(task.due_date)}
                    </span>
                    <PriorityBadge priority={task.priority} />
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CheckSquare className="h-6 w-6 text-muted-foreground/60" />
            <p className="mt-2 text-xs text-muted-foreground">
              No upcoming tasks scheduled.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

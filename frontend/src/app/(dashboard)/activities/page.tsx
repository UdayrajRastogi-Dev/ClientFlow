"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity as ActivityIcon,
  Calendar,
  Clock,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { activitiesService } from "@/services/activities.service";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuth } from "@/providers/AuthProvider";
import { canDeleteCrmRecords, canEditCrmRecords } from "@/lib/permissions";
import { getApiErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import type { Activity, ActivityType } from "@/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { ActivityTypeBadge } from "@/components/ui/status-badges";
import { ActivityFormModal } from "@/components/activities/ActivityFormModal";

const TYPE_FILTERS: Array<{ key: "all" | ActivityType; label: string }> = [
  { key: "all", label: "All Activities" },
  { key: "call", label: "Calls" },
  { key: "meeting", label: "Meetings" },
  { key: "email", label: "Emails" },
  { key: "note", label: "Notes" },
  { key: "follow_up", label: "Follow-ups" },
];

function ActivityIconMark({ type }: { type: ActivityType }) {
  switch (type) {
    case "call":
      return <Phone className="h-4 w-4 text-sky-600" />;
    case "meeting":
      return <Users className="h-4 w-4 text-indigo-600" />;
    case "email":
      return <Mail className="h-4 w-4 text-emerald-600" />;
    case "follow_up":
      return <Calendar className="h-4 w-4 text-amber-600" />;
    default:
      return <MessageSquare className="h-4 w-4 text-slate-600" />;
  }
}

export default function ActivitiesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [typeFilter, setTypeFilter] = React.useState<"all" | ActivityType>("all");
  const [page, setPage] = React.useState(1);
  const pageSize = 12;

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingActivity, setEditingActivity] = React.useState<Activity | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = React.useState<Activity | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      "activities",
      { page, pageSize, search: debouncedSearch, type: typeFilter },
    ],
    queryFn: () =>
      activitiesService.list({
        page,
        page_size: pageSize,
        search: debouncedSearch || undefined,
        type: typeFilter !== "all" ? typeFilter : undefined,
        ordering: "-occurred_at",
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string | number) => activitiesService.remove(id),
    onSuccess: () => {
      toast.success("Activity deleted.");
      void queryClient.invalidateQueries({ queryKey: ["activities"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const canEdit = canEditCrmRecords(user);
  const canDelete = canDeleteCrmRecords(user);
  const activities = data?.results ?? [];
  const totalCount = data?.count ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Activities
          </h2>
          <p className="text-xs text-muted-foreground">
            Complete audit trail of calls, meetings, emails, notes, and follow-ups
          </p>
        </div>
        {canEdit && (
          <Button
            onClick={() => {
              setEditingActivity(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Log Activity
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {TYPE_FILTERS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTypeFilter(t.key);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  typeFilter === t.key
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="relative w-full lg:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search activities..."
              className="pl-9"
            />
          </div>
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </Card>
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : activities.length === 0 ? (
        <EmptyState
          icon={ActivityIcon}
          title="No activities logged"
          description="Keep your CRM history accurate by logging customer calls, meetings, emails, and notes."
          action={
            canEdit && (
              <Button
                onClick={() => {
                  setEditingActivity(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Log Activity
              </Button>
            )
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-border">
            {activities.map((act) => {
              const actor = act.performed_by_detail
                ? act.performed_by_detail.full_name ||
                  `${act.performed_by_detail.first_name} ${act.performed_by_detail.last_name}`
                : "Team member";

              return (
                <div
                  key={act.id}
                  className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-start"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background">
                      <ActivityIconMark type={act.type} />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <ActivityTypeBadge type={act.type} />
                        <h3 className="text-sm font-semibold text-foreground">
                          {act.subject}
                        </h3>
                      </div>
                      {act.description && (
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {act.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground pt-0.5">
                        <span>{formatDateTime(act.occurred_at)}</span>
                        <span>·</span>
                        <span>By {actor}</span>
                        {act.entity_name && (
                          <>
                            <span>·</span>
                            <span className="font-medium text-foreground">
                              {act.entity_name}
                            </span>
                          </>
                        )}
                        {act.duration_minutes && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {act.duration_minutes}m
                            </span>
                          </>
                        )}
                        {act.outcome && (
                          <>
                            <span>·</span>
                            <span className="text-foreground">
                              Outcome: {act.outcome}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 self-end sm:self-start">
                    {canEdit && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditingActivity(act);
                          setFormOpen(true);
                        }}
                        aria-label="Edit activity"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-red-600 hover:text-red-600"
                        onClick={() => setDeleteTarget(act)}
                        aria-label="Delete activity"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <PaginationControls
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            onPageChange={setPage}
          />
        </Card>
      )}

      <ActivityFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        activity={editingActivity}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Activity"
        description={`Are you sure you want to delete "${deleteTarget?.subject}"?`}
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}

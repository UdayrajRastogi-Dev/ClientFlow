"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Mail,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { leadsService } from "@/services/leads.service";
import { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";
import { canDeleteCrmRecords, canEditCrmRecords } from "@/lib/permissions";
import { formatDate, formatDateTime } from "@/lib/utils";
import type { LeadStatus } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  ActivityTypeBadge,
  LeadSourceBadge,
  LeadStatusBadge,
  PriorityBadge,
} from "@/components/ui/status-badges";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LeadFormModal } from "@/components/leads/LeadFormModal";
import { ActivityFormModal } from "@/components/activities/ActivityFormModal";

export default function LeadDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const id = params.id;

  const [editOpen, setEditOpen] = React.useState(false);
  const [activityOpen, setActivityOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  const {
    data: lead,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["lead", id],
    queryFn: () => leadsService.getById(id),
  });

  const { data: activities = [] } = useQuery({
    queryKey: ["lead", id, "activities"],
    queryFn: () => leadsService.getActivities(id),
    enabled: Boolean(lead),
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: LeadStatus) => leadsService.update(id, { status }),
    onSuccess: () => {
      toast.success("Lead status updated.");
      void queryClient.invalidateQueries({ queryKey: ["lead", id] });
      void queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const convertMutation = useMutation({
    mutationFn: () => leadsService.convert(id),
    onSuccess: (res) => {
      toast.success(res.detail || "Lead converted to Contact.");
      void queryClient.invalidateQueries({ queryKey: ["lead", id] });
      void queryClient.invalidateQueries({ queryKey: ["leads"] });
      void queryClient.invalidateQueries({ queryKey: ["contacts"] });
      if (res.contact_id) {
        router.push(`/contacts/${res.contact_id}`);
      }
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: () => leadsService.remove(id),
    onSuccess: () => {
      toast.success("Lead deleted.");
      void queryClient.invalidateQueries({ queryKey: ["leads"] });
      router.push("/leads");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-44" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !lead) {
    return (
      <ErrorState
        error={error}
        title="Unable to load lead details"
        onRetry={() => void refetch()}
      />
    );
  }

  const canEdit = canEditCrmRecords(user);
  const canDelete = canDeleteCrmRecords(user);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="icon">
            <Link href="/leads" aria-label="Back to leads">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                {lead.name}
              </h2>
              <LeadStatusBadge status={lead.status} />
              <PriorityBadge priority={lead.priority} />
            </div>
            <p className="text-xs text-muted-foreground">
              Created {formatDate(lead.created_at)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && lead.status !== "converted" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => convertMutation.mutate()}
              disabled={convertMutation.isPending}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Convert to Contact
            </Button>
          )}
          {canEdit && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditOpen(true)}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
          )}
          {canDelete && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left Metadata Card */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Lead Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <span className="text-muted-foreground">Stage / Status</span>
              <Select
                value={lead.status}
                disabled={!canEdit || updateStatusMutation.isPending}
                onValueChange={(val) =>
                  updateStatusMutation.mutate(val as LeadStatus)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="contacted">Contacted</SelectItem>
                  <SelectItem value="qualified">Qualified</SelectItem>
                  <SelectItem value="unqualified">Unqualified</SelectItem>
                  <SelectItem value="converted">Converted</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2.5 border-t border-border pt-3">
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <a
                  href={`mailto:${lead.email}`}
                  className="text-foreground hover:text-primary hover:underline"
                >
                  {lead.email}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{lead.phone || "No phone provided"}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <span>{lead.company || "No company specified"}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <UserCheck className="h-4 w-4 text-muted-foreground" />
                <span>
                  Owner:{" "}
                  {lead.assigned_to_detail
                    ? lead.assigned_to_detail.full_name ||
                      `${lead.assigned_to_detail.first_name} ${lead.assigned_to_detail.last_name}`
                    : "Unassigned"}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>
                  Follow-up: {formatDate(lead.follow_up_date)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-muted-foreground">Lead Source</span>
                <LeadSourceBadge source={lead.source} />
              </div>
            </div>

            <div className="border-t border-border pt-3">
              <p className="mb-1.5 font-medium text-foreground">Notes</p>
              <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed">
                {lead.notes || "No notes recorded for this lead."}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Activity Timeline */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Activity & Communication History</CardTitle>
            {canEdit && (
              <Button size="sm" onClick={() => setActivityOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Log Activity
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {activities.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                No calls, emails, meetings, or notes logged for this lead yet.
              </div>
            ) : (
              <div className="space-y-4">
                {activities.map((act) => (
                  <div
                    key={act.id}
                    className="rounded-lg border border-border p-3.5 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ActivityTypeBadge type={act.type} />
                        <span className="text-sm font-medium text-foreground">
                          {act.subject}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(act.occurred_at)}
                      </span>
                    </div>
                    {act.description && (
                      <p className="text-xs text-muted-foreground">
                        {act.description}
                      </p>
                    )}
                    {act.outcome && (
                      <p className="text-[11px] font-medium text-foreground">
                        Outcome: {act.outcome}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <LeadFormModal open={editOpen} onOpenChange={setEditOpen} lead={lead} />

      <ActivityFormModal
        open={activityOpen}
        onOpenChange={setActivityOpen}
        defaultLeadId={String(lead.id)}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Lead"
        description={`Are you sure you want to delete "${lead.name}"? This cannot be undone.`}
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}

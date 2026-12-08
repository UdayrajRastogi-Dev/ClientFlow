"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { contactsService } from "@/services/contacts.service";
import { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";
import { canDeleteCrmRecords, canEditCrmRecords } from "@/lib/permissions";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  getInitials,
} from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  ActivityTypeBadge,
  DealStageBadge,
} from "@/components/ui/status-badges";
import { ContactFormModal } from "@/components/contacts/ContactFormModal";
import { ActivityFormModal } from "@/components/activities/ActivityFormModal";

export default function ContactDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const id = params.id;

  const [editOpen, setEditOpen] = React.useState(false);
  const [activityOpen, setActivityOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  const {
    data: contact,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["contact", id],
    queryFn: () => contactsService.getById(id),
  });

  const { data: deals = [] } = useQuery({
    queryKey: ["contact", id, "deals"],
    queryFn: () => contactsService.getDeals(id),
    enabled: Boolean(contact),
  });

  const { data: activities = [] } = useQuery({
    queryKey: ["contact", id, "activities"],
    queryFn: () => contactsService.getActivities(id),
    enabled: Boolean(contact),
  });

  const deleteMutation = useMutation({
    mutationFn: () => contactsService.remove(id),
    onSuccess: () => {
      toast.success("Contact deleted.");
      void queryClient.invalidateQueries({ queryKey: ["contacts"] });
      router.push("/contacts");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !contact) {
    return (
      <ErrorState
        error={error}
        title="Unable to load contact profile"
        onRetry={() => void refetch()}
      />
    );
  }

  const fullName =
    contact.full_name || `${contact.first_name} ${contact.last_name}`.trim();
  const companyLabel = contact.company_name || contact.company_detail?.name;
  const companyId = contact.company || contact.company_detail?.id;
  const canEdit = canEditCrmRecords(user);
  const canDelete = canDeleteCrmRecords(user);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="icon">
            <Link href="/contacts" aria-label="Back to contacts">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <Avatar className="h-11 w-11">
            <AvatarFallback className="text-sm">
              {getInitials(fullName)}
            </AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {fullName}
            </h2>
            <p className="text-xs text-muted-foreground">
              {contact.job_title || "Contact"}
              {companyLabel ? ` at ${companyLabel}` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditOpen(true)}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Profile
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
        {/* Profile & Company Info */}
        <div className="space-y-5 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Contact Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <a
                  href={`mailto:${contact.email}`}
                  className="text-foreground hover:text-primary hover:underline"
                >
                  {contact.email}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{contact.phone || "No phone number"}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{contact.address || "No location specified"}</span>
              </div>
              {contact.linkedin_url && (
                <div className="flex items-center gap-2.5">
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                  <a
                    href={contact.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline"
                  >
                    LinkedIn Profile
                  </a>
                </div>
              )}
              <div className="border-t border-border pt-3">
                <p className="mb-1 font-medium text-foreground">Notes</p>
                <p className="whitespace-pre-wrap text-muted-foreground">
                  {contact.notes || "No notes recorded."}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Associated Company</CardTitle>
            </CardHeader>
            <CardContent className="text-xs">
              {companyLabel && companyId ? (
                <Link
                  href={`/companies/${companyId}`}
                  className="flex items-center justify-between rounded-lg border border-border p-3 transition-colors hover:bg-muted/60"
                >
                  <div className="flex items-center gap-2.5">
                    <Building2 className="h-4 w-4 text-primary" />
                    <div>
                      <p className="font-semibold text-foreground">
                        {companyLabel}
                      </p>
                      <p className="text-muted-foreground">
                        {contact.company_detail?.industry || "View account"}
                      </p>
                    </div>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                </Link>
              ) : (
                <p className="text-muted-foreground">
                  Not linked to a company yet.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Deals & Communication History */}
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Associated Deals ({deals.length})</CardTitle>
              <Button asChild variant="outline" size="sm">
                <Link href="/pipeline">Open Pipeline</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {deals.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No deals associated with this contact.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {deals.map((deal) => (
                    <div
                      key={deal.id}
                      className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {deal.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Close date: {formatDate(deal.expected_close_date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <DealStageBadge stage={deal.stage} />
                        <span className="text-sm font-semibold text-foreground">
                          {formatCurrency(deal.value)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Communication History</CardTitle>
              {canEdit && (
                <Button size="sm" onClick={() => setActivityOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Log Activity
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {activities.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No communication logs recorded for this contact.
                </p>
              ) : (
                <div className="space-y-3">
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
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ContactFormModal
        open={editOpen}
        onOpenChange={setEditOpen}
        contact={contact}
      />

      <ActivityFormModal
        open={activityOpen}
        onOpenChange={setActivityOpen}
        defaultContactId={String(contact.id)}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Contact"
        description={`Are you sure you want to delete "${fullName}"?`}
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}

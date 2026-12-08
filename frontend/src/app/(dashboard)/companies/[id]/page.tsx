"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { companiesService } from "@/services/companies.service";
import { getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";
import { canDeleteCrmRecords, canEditCrmRecords } from "@/lib/permissions";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DealStageBadge } from "@/components/ui/status-badges";
import { CompanyFormModal } from "@/components/companies/CompanyFormModal";
import { ContactFormModal } from "@/components/contacts/ContactFormModal";
import { DealFormModal } from "@/components/deals/DealFormModal";

export default function CompanyDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const id = params.id;

  const [editOpen, setEditOpen] = React.useState(false);
  const [contactOpen, setContactOpen] = React.useState(false);
  const [dealOpen, setDealOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  const {
    data: company,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["company", id],
    queryFn: () => companiesService.getById(id),
  });

  const { data: contacts = [] } = useQuery({
    queryKey: ["company", id, "contacts"],
    queryFn: () => companiesService.getContacts(id),
    enabled: Boolean(company),
  });

  const { data: deals = [] } = useQuery({
    queryKey: ["company", id, "deals"],
    queryFn: () => companiesService.getDeals(id),
    enabled: Boolean(company),
  });

  const deleteMutation = useMutation({
    mutationFn: () => companiesService.remove(id),
    onSuccess: () => {
      toast.success("Company deleted.");
      void queryClient.invalidateQueries({ queryKey: ["companies"] });
      router.push("/companies");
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

  if (isError || !company) {
    return (
      <ErrorState
        error={error}
        title="Unable to load company details"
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
            <Link href="/companies" aria-label="Back to companies">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {company.name}
            </h2>
            <p className="text-xs text-muted-foreground">
              {company.industry || "Organization"}
              {company.location ? ` · ${company.location}` : ""}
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
              Edit Company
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
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Account Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center gap-2.5">
              <Globe className="h-4 w-4 text-muted-foreground" />
              {company.website ? (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  {company.website}
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <span className="text-muted-foreground">No website</span>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span>{company.location || "No location"}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span>{company.email || "No email"}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span>{company.phone || "No phone"}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span>
                {company.employee_count
                  ? `${formatNumber(company.employee_count)} employees`
                  : "Team size unknown"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-border pt-3">
              <div>
                <p className="text-muted-foreground">Annual Revenue</p>
                <p className="mt-0.5 text-sm font-semibold text-foreground">
                  {company.annual_revenue
                    ? formatCurrency(company.annual_revenue)
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Pipeline Value</p>
                <p className="mt-0.5 text-sm font-semibold text-foreground">
                  {formatCurrency(
                    deals.reduce((acc, d) => acc + Number(d.value || 0), 0)
                  )}
                </p>
              </div>
            </div>

            <div className="border-t border-border pt-3">
              <p className="mb-1 font-medium text-foreground">Description</p>
              <p className="whitespace-pre-wrap text-muted-foreground">
                {company.description || "No company notes provided."}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardContent className="pt-5">
            <Tabs defaultValue="contacts">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <TabsList>
                  <TabsTrigger value="contacts">
                    Contacts ({contacts.length})
                  </TabsTrigger>
                  <TabsTrigger value="deals">
                    Deals ({deals.length})
                  </TabsTrigger>
                </TabsList>

                {canEdit && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setContactOpen(true)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Contact
                    </Button>
                    <Button size="sm" onClick={() => setDealOpen(true)}>
                      <Plus className="h-3.5 w-3.5" />
                      Add Deal
                    </Button>
                  </div>
                )}
              </div>

              <TabsContent value="contacts">
                {contacts.length === 0 ? (
                  <p className="py-10 text-center text-xs text-muted-foreground">
                    No contacts associated with this company yet.
                  </p>
                ) : (
                  <div className="divide-y divide-border">
                    {contacts.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between py-3"
                      >
                        <div>
                          <Link
                            href={`/contacts/${c.id}`}
                            className="text-sm font-medium text-foreground hover:text-primary hover:underline"
                          >
                            {c.full_name || `${c.first_name} ${c.last_name}`}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {c.job_title || "Contact"} · {c.email}
                          </p>
                        </div>
                        <Button asChild size="sm" variant="ghost">
                          <Link href={`/contacts/${c.id}`}>View</Link>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="deals">
                {deals.length === 0 ? (
                  <p className="py-10 text-center text-xs text-muted-foreground">
                    No deals associated with this company yet.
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
                            Expected close: {formatDate(deal.expected_close_date)}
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
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <CompanyFormModal
        open={editOpen}
        onOpenChange={setEditOpen}
        company={company}
      />

      <ContactFormModal
        open={contactOpen}
        onOpenChange={setContactOpen}
        defaultCompanyId={String(company.id)}
      />

      <DealFormModal
        open={dealOpen}
        onOpenChange={setDealOpen}
        defaultCompanyId={String(company.id)}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Company"
        description={`Are you sure you want to delete "${company.name}"?`}
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}

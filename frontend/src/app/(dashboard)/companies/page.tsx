"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Eye,
  Globe,
  MapPin,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { companiesService } from "@/services/companies.service";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuth } from "@/providers/AuthProvider";
import { canDeleteCrmRecords, canEditCrmRecords } from "@/lib/permissions";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { Company } from "@/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PaginationControls } from "@/components/ui/pagination-controls";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CompanyFormModal } from "@/components/companies/CompanyFormModal";

export default function CompaniesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [industryFilter, setIndustryFilter] = React.useState("");
  const debouncedIndustry = useDebounce(industryFilter, 300);
  const [page, setPage] = React.useState(1);
  const pageSize = 10;

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingCompany, setEditingCompany] = React.useState<Company | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = React.useState<Company | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      "companies",
      {
        page,
        pageSize,
        search: debouncedSearch,
        industry: debouncedIndustry,
      },
    ],
    queryFn: () =>
      companiesService.list({
        page,
        page_size: pageSize,
        search: debouncedSearch || undefined,
        industry: debouncedIndustry || undefined,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string | number) => companiesService.remove(id),
    onSuccess: () => {
      toast.success("Company deleted.");
      void queryClient.invalidateQueries({ queryKey: ["companies"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const canEdit = canEditCrmRecords(user);
  const canDelete = canDeleteCrmRecords(user);
  const companies = data?.results ?? [];
  const totalCount = data?.count ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Companies
          </h2>
          <p className="text-xs text-muted-foreground">
            Account hierarchy, industries, contacts, and active revenue opportunities
          </p>
        </div>
        {canEdit && (
          <Button
            onClick={() => {
              setEditingCompany(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Company
          </Button>
        )}
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search companies by name or location..."
              className="pl-9"
            />
          </div>
          <Input
            value={industryFilter}
            onChange={(e) => {
              setIndustryFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by industry (e.g. SaaS, Fintech)..."
          />
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </Card>
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : companies.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No companies found"
          description="Add your first organization account or refine your search."
          action={
            canEdit && (
              <Button
                onClick={() => {
                  setEditingCompany(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Company
              </Button>
            )
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Company</TableHead>
                  <TableHead>Industry</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Contacts</TableHead>
                  <TableHead>Pipeline Value</TableHead>
                  <TableHead className="w-12 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {companies.map((company) => (
                  <TableRow key={company.id}>
                    <TableCell>
                      <Link
                        href={`/companies/${company.id}`}
                        className="font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {company.name}
                      </Link>
                      {company.website && (
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
                        >
                          <Globe className="h-3 w-3" />
                          {company.website.replace(/^https?:\/\//, "")}
                        </a>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {company.industry || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {company.location || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-foreground">
                      {formatNumber(company.contacts_count ?? 0)}
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-foreground">
                      {formatCurrency(company.total_deal_value ?? 0)}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/companies/${company.id}`}>
                              <Eye className="h-3.5 w-3.5" />
                              View Account
                            </Link>
                          </DropdownMenuItem>
                          {canEdit && (
                            <DropdownMenuItem
                              onClick={() => {
                                setEditingCompany(company);
                                setFormOpen(true);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </DropdownMenuItem>
                          )}
                          {canDelete && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeleteTarget(company)}
                                className="text-red-600 focus:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="divide-y divide-border md:hidden">
            {companies.map((company) => (
              <div key={company.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/companies/${company.id}`}
                      className="text-sm font-semibold text-foreground"
                    >
                      {company.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {company.industry || "General"}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-foreground">
                    {formatCurrency(company.total_deal_value ?? 0)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {company.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {company.location}
                    </span>
                  )}
                  {company.website && (
                    <span className="inline-flex items-center gap-1">
                      <Globe className="h-3 w-3" />{" "}
                      {company.website.replace(/^https?:\/\//, "")}
                    </span>
                  )}
                </div>
                <div className="flex justify-end gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/companies/${company.id}`}>View</Link>
                  </Button>
                  {canEdit && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingCompany(company);
                        setFormOpen(true);
                      }}
                    >
                      Edit
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <PaginationControls
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            onPageChange={setPage}
          />
        </Card>
      )}

      <CompanyFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        company={editingCompany}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Company"
        description={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}

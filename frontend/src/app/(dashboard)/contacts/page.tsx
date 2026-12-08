"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Contact2,
  Eye,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { contactsService } from "@/services/contacts.service";
import { companiesService } from "@/services/companies.service";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuth } from "@/providers/AuthProvider";
import { canDeleteCrmRecords, canEditCrmRecords } from "@/lib/permissions";
import { getApiErrorMessage } from "@/lib/api";
import { formatDate, getInitials } from "@/lib/utils";
import type { Contact } from "@/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { ContactFormModal } from "@/components/contacts/ContactFormModal";

export default function ContactsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [companyFilter, setCompanyFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const pageSize = 10;

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingContact, setEditingContact] = React.useState<Contact | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Contact | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      "contacts",
      { page, pageSize, search: debouncedSearch, company: companyFilter },
    ],
    queryFn: () =>
      contactsService.list({
        page,
        page_size: pageSize,
        search: debouncedSearch || undefined,
        company: companyFilter !== "all" ? companyFilter : undefined,
      }),
  });

  const { data: companiesData } = useQuery({
    queryKey: ["companies", "all"],
    queryFn: () => companiesService.list({ page_size: 100 }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string | number) => contactsService.remove(id),
    onSuccess: () => {
      toast.success("Contact deleted.");
      void queryClient.invalidateQueries({ queryKey: ["contacts"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const canEdit = canEditCrmRecords(user);
  const canDelete = canDeleteCrmRecords(user);
  const contacts = data?.results ?? [];
  const totalCount = data?.count ?? 0;
  const companies = companiesData?.results ?? [];

  const getFullName = (c: Contact) =>
    c.full_name || `${c.first_name} ${c.last_name}`.trim();

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Contacts
          </h2>
          <p className="text-xs text-muted-foreground">
            Directory of decision makers, stakeholders, and customer champions
          </p>
        </div>
        {canEdit && (
          <Button
            onClick={() => {
              setEditingContact(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Contact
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
              placeholder="Search contacts by name, email, or title..."
              className="pl-9"
            />
          </div>

          <Select
            value={companyFilter}
            onValueChange={(v) => {
              setCompanyFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Companies" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Companies</SelectItem>
              {companies.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
      ) : contacts.length === 0 ? (
        <EmptyState
          icon={Contact2}
          title="No contacts found"
          description="Add your first customer contact or adjust your filters."
          action={
            canEdit && (
              <Button
                onClick={() => {
                  setEditingContact(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Contact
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
                  <TableHead>Contact</TableHead>
                  <TableHead>Job Title</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Added</TableHead>
                  <TableHead className="w-12 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contacts.map((contact) => {
                  const name = getFullName(contact);
                  const companyLabel =
                    contact.company_name || contact.company_detail?.name;
                  const companyId = contact.company || contact.company_detail?.id;
                  return (
                    <TableRow key={contact.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>{getInitials(name)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <Link
                              href={`/contacts/${contact.id}`}
                              className="font-medium text-foreground hover:text-primary hover:underline"
                            >
                              {name}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {contact.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {contact.job_title || "—"}
                      </TableCell>
                      <TableCell className="text-xs">
                        {companyLabel && companyId ? (
                          <Link
                            href={`/companies/${companyId}`}
                            className="inline-flex items-center gap-1.5 text-foreground hover:text-primary hover:underline"
                          >
                            <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                            {companyLabel}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {contact.phone || "—"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDate(contact.created_at)}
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
                              <Link href={`/contacts/${contact.id}`}>
                                <Eye className="h-3.5 w-3.5" />
                                View Profile
                              </Link>
                            </DropdownMenuItem>
                            {canEdit && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setEditingContact(contact);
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
                                  onClick={() => setDeleteTarget(contact)}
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
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Card Layout */}
          <div className="divide-y divide-border md:hidden">
            {contacts.map((contact) => {
              const name = getFullName(contact);
              return (
                <div key={contact.id} className="p-4 space-y-2">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback>{getInitials(name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/contacts/${contact.id}`}
                        className="block truncate text-sm font-semibold text-foreground"
                      >
                        {name}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        {contact.job_title || "No title"}
                        {contact.company_name ? ` · ${contact.company_name}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3 w-3" /> {contact.email}
                    </span>
                    {contact.phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3" /> {contact.phone}
                      </span>
                    )}
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/contacts/${contact.id}`}>Profile</Link>
                    </Button>
                    {canEdit && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingContact(contact);
                          setFormOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600"
                        onClick={() => setDeleteTarget(contact)}
                      >
                        Delete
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

      <ContactFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        contact={editingContact}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Contact"
        description={`Are you sure you want to remove "${deleteTarget ? getFullName(deleteTarget) : ""}"?`}
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}

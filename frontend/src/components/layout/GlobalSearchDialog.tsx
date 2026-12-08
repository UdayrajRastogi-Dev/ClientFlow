"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  Contact2,
  Kanban,
  Loader2,
  Search,
  UserPlus,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/useDebounce";
import { searchService } from "@/services/search.service";
import { formatCurrency } from "@/lib/utils";

interface GlobalSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GlobalSearchDialog({
  open,
  onOpenChange,
}: GlobalSearchDialogProps) {
  const [query, setQuery] = React.useState("");
  const debouncedQuery = useDebounce(query.trim(), 250);
  const router = useRouter();

  const { data, isFetching, isError } = useQuery({
    queryKey: ["global-search", debouncedQuery],
    queryFn: () => searchService.query(debouncedQuery),
    enabled: open && debouncedQuery.length >= 2,
  });

  const navigate = (href: string) => {
    onOpenChange(false);
    setQuery("");
    router.push(href);
  };

  const hasResults =
    data &&
    (data.leads.length > 0 ||
      data.contacts.length > 0 ||
      data.companies.length > 0 ||
      data.deals.length > 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Global Search</DialogTitle>
        </DialogHeader>
        <div className="flex items-center border-b border-border px-4 py-3">
          <Search className="mr-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search leads, contacts, companies, or deals..."
            className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            autoFocus
          />
          {isFetching && (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {debouncedQuery.length < 2 ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              Type at least 2 characters to search across ClientFlow.
            </div>
          ) : isFetching ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              Searching records...
            </div>
          ) : isError ? (
            <div className="py-10 text-center text-xs text-red-600">
              Could not complete search. Check API connection.
            </div>
          ) : !hasResults ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              No matching records found for &ldquo;{debouncedQuery}&rdquo;.
            </div>
          ) : (
            <div className="space-y-3 p-1">
              {data.leads.length > 0 && (
                <div>
                  <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Leads
                  </p>
                  {data.leads.map((lead) => (
                    <button
                      key={`lead-${lead.id}`}
                      type="button"
                      onClick={() => navigate(`/leads/${lead.id}`)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-muted cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <UserPlus className="h-3.5 w-3.5 text-indigo-600" />
                        <span className="font-medium text-foreground">
                          {lead.name}
                        </span>
                        <span className="text-muted-foreground">
                          {lead.company || lead.email}
                        </span>
                      </span>
                      <span className="capitalize text-muted-foreground">
                        {lead.status}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {data.contacts.length > 0 && (
                <div>
                  <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Contacts
                  </p>
                  {data.contacts.map((contact) => (
                    <button
                      key={`contact-${contact.id}`}
                      type="button"
                      onClick={() => navigate(`/contacts/${contact.id}`)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-muted cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Contact2 className="h-3.5 w-3.5 text-sky-600" />
                        <span className="font-medium text-foreground">
                          {contact.full_name ||
                            `${contact.first_name} ${contact.last_name}`}
                        </span>
                        <span className="text-muted-foreground">
                          {contact.email}
                        </span>
                      </span>
                      <span className="text-muted-foreground">
                        {contact.company_name || "Contact"}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {data.companies.length > 0 && (
                <div>
                  <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Companies
                  </p>
                  {data.companies.map((company) => (
                    <button
                      key={`company-${company.id}`}
                      type="button"
                      onClick={() => navigate(`/companies/${company.id}`)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-muted cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Building2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="font-medium text-foreground">
                          {company.name}
                        </span>
                        <span className="text-muted-foreground">
                          {company.industry || ""}
                        </span>
                      </span>
                      <span className="text-muted-foreground">
                        {company.location || ""}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {data.deals.length > 0 && (
                <div>
                  <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Deals
                  </p>
                  {data.deals.map((deal) => (
                    <button
                      key={`deal-${deal.id}`}
                      type="button"
                      onClick={() => navigate(`/pipeline?deal=${deal.id}`)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-muted cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Kanban className="h-3.5 w-3.5 text-amber-600" />
                        <span className="font-medium text-foreground">
                          {deal.title}
                        </span>
                        <span className="text-muted-foreground">
                          {deal.company_name || ""}
                        </span>
                      </span>
                      <span className="font-medium text-foreground">
                        {formatCurrency(deal.value)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

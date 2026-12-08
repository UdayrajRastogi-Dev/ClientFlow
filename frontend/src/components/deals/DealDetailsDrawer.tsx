"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  Calendar,
  Contact2,
  DollarSign,
  Pencil,
  Trash2,
  UserCheck,
} from "lucide-react";
import type { Deal, DealStage } from "@/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { DealStageBadge } from "@/components/ui/status-badges";

export const PIPELINE_STAGES: Array<{
  key: DealStage;
  label: string;
  dotColor: string;
}> = [
  { key: "new", label: "New", dotColor: "bg-slate-400" },
  { key: "qualified", label: "Qualified", dotColor: "bg-sky-500" },
  { key: "proposal", label: "Proposal", dotColor: "bg-indigo-500" },
  { key: "negotiation", label: "Negotiation", dotColor: "bg-amber-500" },
  { key: "won", label: "Won", dotColor: "bg-emerald-500" },
  { key: "lost", label: "Lost", dotColor: "bg-red-500" },
];

interface DealDetailsDrawerProps {
  deal: Deal | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canEdit: boolean;
  canDelete: boolean;
  onStageChange: (dealId: string | number, stage: DealStage) => void;
  onEdit: (deal: Deal) => void;
  onDelete: (deal: Deal) => void;
}

export function DealDetailsDrawer({
  deal,
  open,
  onOpenChange,
  canEdit,
  canDelete,
  onStageChange,
  onEdit,
  onDelete,
}: DealDetailsDrawerProps) {
  if (!deal) return null;

  const companyName = deal.company_name || deal.company_detail?.name;
  const companyId = deal.company || deal.company_detail?.id;
  const contactName =
    deal.contact_name ||
    (deal.contact_detail
      ? deal.contact_detail.full_name ||
        `${deal.contact_detail.first_name} ${deal.contact_detail.last_name}`
      : null);
  const contactId = deal.contact || deal.contact_detail?.id;
  const ownerName = deal.assigned_to_detail
    ? deal.assigned_to_detail.full_name ||
      `${deal.assigned_to_detail.first_name} ${deal.assigned_to_detail.last_name}`
    : "Unassigned";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto sm:max-w-lg">
        <SheetHeader className="pr-8">
          <div className="flex items-center gap-2">
            <DealStageBadge stage={deal.stage} />
            {typeof deal.probability === "number" && (
              <span className="text-xs text-muted-foreground">
                {deal.probability}% probability
              </span>
            )}
          </div>
          <SheetTitle className="text-lg">{deal.title}</SheetTitle>
          <SheetDescription>
            Created {formatDate(deal.created_at)}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Deal Value Highlight */}
          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 p-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <DollarSign className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Deal Value
                </p>
                <p className="text-xl font-semibold text-foreground">
                  {formatCurrency(deal.value)}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Expected Close
              </p>
              <p className="text-xs font-medium text-foreground">
                {formatDate(deal.expected_close_date)}
              </p>
            </div>
          </div>

          {/* Interactive Stage Switcher */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-foreground">
              Pipeline Stage
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {PIPELINE_STAGES.map((st) => {
                const active = deal.stage === st.key;
                return (
                  <button
                    key={st.key}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => onStageChange(deal.id, st.key)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60",
                      active
                        ? "border-primary bg-accent text-accent-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <span className={cn("h-2 w-2 rounded-full", st.dotColor)} />
                    <span className="truncate">{st.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Associations */}
          <div className="space-y-3 rounded-xl border border-border p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <Building2 className="h-4 w-4" /> Company
              </span>
              {companyName && companyId ? (
                <Link
                  href={`/companies/${companyId}`}
                  className="font-medium text-primary hover:underline"
                >
                  {companyName}
                </Link>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </div>

            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <Contact2 className="h-4 w-4" /> Primary Contact
              </span>
              {contactName && contactId ? (
                <Link
                  href={`/contacts/${contactId}`}
                  className="font-medium text-primary hover:underline"
                >
                  {contactName}
                </Link>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </div>

            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <UserCheck className="h-4 w-4" /> Sales Rep
              </span>
              <span className="font-medium text-foreground">{ownerName}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-4 w-4" /> Closing Date
              </span>
              <span className="font-medium text-foreground">
                {formatDate(deal.expected_close_date)}
              </span>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-foreground">Deal Notes</p>
            <div className="rounded-xl border border-border bg-muted/20 p-3.5 text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
              {deal.notes || "No notes added for this opportunity yet."}
            </div>
          </div>

          {/* Actions */}
          {(canEdit || canDelete) && (
            <div className="flex items-center gap-2 border-t border-border pt-4">
              {canEdit && (
                <Button
                  className="flex-1"
                  variant="outline"
                  onClick={() => onEdit(deal)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Deal
                </Button>
              )}
              {canDelete && (
                <Button
                  variant="destructive"
                  onClick={() => onDelete(deal)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              )}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

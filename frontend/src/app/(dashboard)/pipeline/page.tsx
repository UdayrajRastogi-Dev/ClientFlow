"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Calendar,
  GripVertical,
  Kanban,
  LayoutList,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { dealsService } from "@/services/deals.service";
import { teamService } from "@/services/team.service";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuth } from "@/providers/AuthProvider";
import { canDeleteCrmRecords, canEditCrmRecords } from "@/lib/permissions";
import { getApiErrorMessage } from "@/lib/api";
import { cn, formatCurrency, formatDate, getInitials } from "@/lib/utils";
import type { Deal, DealStage, PaginatedResponse } from "@/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DealStageBadge } from "@/components/ui/status-badges";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DealFormModal } from "@/components/deals/DealFormModal";
import {
  DealDetailsDrawer,
  PIPELINE_STAGES,
} from "@/components/deals/DealDetailsDrawer";

function PipelineContent() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const dealParamId = searchParams.get("deal");

  const [viewMode, setViewMode] = React.useState<"kanban" | "list">("kanban");
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [ownerFilter, setOwnerFilter] = React.useState("all");

  const [draggedDealId, setDraggedDealId] = React.useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = React.useState<DealStage | null>(
    null
  );

  const [formOpen, setFormOpen] = React.useState(false);
  const [defaultStage, setDefaultStage] = React.useState<DealStage>("new");
  const [editingDeal, setEditingDeal] = React.useState<Deal | null>(null);
  const [selectedDeal, setSelectedDeal] = React.useState<Deal | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Deal | null>(null);

  const queryKey = [
    "deals",
    "pipeline",
    { search: debouncedSearch, assigned_to: ownerFilter },
  ];

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey,
    queryFn: () =>
      dealsService.list({
        page_size: 200,
        search: debouncedSearch || undefined,
        assigned_to: ownerFilter !== "all" ? ownerFilter : undefined,
      }),
  });

  const { data: teamData } = useQuery({
    queryKey: ["team", "all"],
    queryFn: () => teamService.list({ page_size: 100 }),
  });

  const stageMutation = useMutation({
    mutationFn: ({ id, stage }: { id: string | number; stage: DealStage }) =>
      dealsService.updateStage(id, stage),
    onMutate: async ({ id, stage }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<PaginatedResponse<Deal>>(queryKey);
      if (previous) {
        queryClient.setQueryData<PaginatedResponse<Deal>>(queryKey, {
          ...previous,
          results: previous.results.map((d) =>
            String(d.id) === String(id) ? { ...d, stage } : d
          ),
        });
      }
      if (selectedDeal && String(selectedDeal.id) === String(id)) {
        setSelectedDeal({ ...selectedDeal, stage });
      }
      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous);
      }
      toast.error(getApiErrorMessage(err));
    },
    onSuccess: (_data, vars) => {
      toast.success(`Deal moved to ${vars.stage}.`);
      void queryClient.invalidateQueries({ queryKey: ["deals"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string | number) => dealsService.remove(id),
    onSuccess: () => {
      toast.success("Deal deleted.");
      void queryClient.invalidateQueries({ queryKey: ["deals"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setDeleteTarget(null);
      setSelectedDeal(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const canEdit = canEditCrmRecords(user);
  const canDelete = canDeleteCrmRecords(user);
  const deals = data?.results ?? [];
  const team = teamData?.results ?? [];

  const activeDeal =
    selectedDeal ??
    (dealParamId
      ? deals.find((d) => String(d.id) === dealParamId) ?? null
      : null);

  const totalPipelineValue = deals
    .filter((d) => d.stage !== "lost")
    .reduce((acc, d) => acc + Number(d.value || 0), 0);

  const handleDrop = (stage: DealStage) => {
    setDragOverStage(null);
    if (!draggedDealId || !canEdit) return;
    const deal = deals.find((d) => String(d.id) === draggedDealId);
    setDraggedDealId(null);
    if (!deal || deal.stage === stage) return;
    stageMutation.mutate({ id: deal.id, stage });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Deals & Sales Pipeline
          </h2>
          <p className="text-xs text-muted-foreground">
            {deals.length} opportunities · Active pipeline value{" "}
            <span className="font-semibold text-foreground">
              {formatCurrency(totalPipelineValue)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer",
                viewMode === "kanban"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Kanban className="h-3.5 w-3.5" />
              Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer",
                viewMode === "list"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutList className="h-3.5 w-3.5" />
              List
            </button>
          </div>

          {canEdit && (
            <Button
              onClick={() => {
                setEditingDeal(null);
                setDefaultStage("new");
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              New Deal
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search deals by title or company..."
              className="pl-9"
            />
          </div>

          <Select value={ownerFilter} onValueChange={setOwnerFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Sales Reps" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sales Reps</SelectItem>
              {team.map((m) => (
                <SelectItem key={m.id} value={String(m.id)}>
                  {m.full_name || `${m.first_name} ${m.last_name}`.trim() || m.email}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-96 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : viewMode === "kanban" ? (
        /* Kanban Board */
        <div className="flex gap-4 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((stage) => {
            const stageDeals = deals.filter((d) => d.stage === stage.key);
            const stageTotal = stageDeals.reduce(
              (sum, d) => sum + Number(d.value || 0),
              0
            );
            const isOver = dragOverStage === stage.key;

            return (
              <div
                key={stage.key}
                onDragOver={(e) => {
                  if (!canEdit) return;
                  e.preventDefault();
                  setDragOverStage(stage.key);
                }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDrop(stage.key);
                }}
                className={cn(
                  "flex w-72 shrink-0 flex-col rounded-xl border border-border bg-muted/40 p-3 transition-colors",
                  isOver && "border-primary bg-accent/40"
                )}
              >
                {/* Column Header */}
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn("h-2.5 w-2.5 rounded-full", stage.dotColor)}
                    />
                    <span className="text-xs font-semibold text-foreground">
                      {stage.label}
                    </span>
                    <span className="rounded-full bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground border border-border">
                      {stageDeals.length}
                    </span>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDeal(null);
                        setDefaultStage(stage.key);
                        setFormOpen(true);
                      }}
                      className="rounded p-1 text-muted-foreground hover:bg-card hover:text-foreground cursor-pointer"
                      title={`Add deal to ${stage.label}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <p className="mb-3 px-1 text-xs font-semibold text-muted-foreground">
                  {formatCurrency(stageTotal)}
                </p>

                {/* Cards */}
                <div className="flex-1 space-y-2.5 min-h-[240px]">
                  {stageDeals.length === 0 ? (
                    <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-border text-[11px] text-muted-foreground">
                      Drop deal here
                    </div>
                  ) : (
                    stageDeals.map((deal) => {
                      const ownerName = deal.assigned_to_detail
                        ? deal.assigned_to_detail.full_name ||
                          `${deal.assigned_to_detail.first_name} ${deal.assigned_to_detail.last_name}`
                        : "Unassigned";
                      const companyLabel =
                        deal.company_name || deal.company_detail?.name;

                      return (
                        <div
                          key={deal.id}
                          draggable={canEdit}
                          onDragStart={() =>
                            setDraggedDealId(String(deal.id))
                          }
                          onDragEnd={() => {
                            setDraggedDealId(null);
                            setDragOverStage(null);
                          }}
                          onClick={() => setSelectedDeal(deal)}
                          className={cn(
                            "group cursor-pointer rounded-lg border border-border bg-card p-3 shadow-xs transition-all hover:border-primary/40",
                            draggedDealId === String(deal.id) && "opacity-50"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-1.5 min-w-0">
                              {canEdit && (
                                <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground/50 group-hover:text-muted-foreground" />
                              )}
                              <p className="line-clamp-2 text-xs font-semibold text-foreground">
                                {deal.title}
                              </p>
                            </div>
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                asChild
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                                  aria-label="Deal actions"
                                >
                                  <MoreHorizontal className="h-3.5 w-3.5" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <DropdownMenuLabel>Move Stage</DropdownMenuLabel>
                                {PIPELINE_STAGES.filter(
                                  (s) => s.key !== deal.stage
                                ).map((s) => (
                                  <DropdownMenuItem
                                    key={s.key}
                                    disabled={!canEdit}
                                    onClick={() =>
                                      stageMutation.mutate({
                                        id: deal.id,
                                        stage: s.key,
                                      })
                                    }
                                  >
                                    Move to {s.label}
                                  </DropdownMenuItem>
                                ))}
                                {canEdit && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setEditingDeal(deal);
                                        setFormOpen(true);
                                      }}
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                      Edit Deal
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {canDelete && (
                                  <DropdownMenuItem
                                    onClick={() => setDeleteTarget(deal)}
                                    className="text-red-600 focus:text-red-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Delete
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>

                          {companyLabel && (
                            <p className="mt-1.5 flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                              <Building2 className="h-3 w-3 shrink-0" />
                              {companyLabel}
                            </p>
                          )}

                          <div className="mt-3 flex items-center justify-between">
                            <span className="text-sm font-semibold text-foreground">
                              {formatCurrency(deal.value)}
                            </span>
                            {deal.expected_close_date && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                <Calendar className="h-3 w-3" />
                                {formatDate(deal.expected_close_date, "MMM d")}
                              </span>
                            )}
                          </div>

                          <div className="mt-2.5 flex items-center justify-between border-t border-border/60 pt-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Avatar className="h-5 w-5">
                                <AvatarFallback className="text-[9px]">
                                  {getInitials(ownerName)}
                                </AvatarFallback>
                              </Avatar>
                              <span className="truncate text-[11px] text-muted-foreground">
                                {ownerName}
                              </span>
                            </div>
                            {typeof deal.probability === "number" && (
                              <span className="text-[10px] font-medium text-muted-foreground">
                                {deal.probability}%
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : deals.length === 0 ? (
        <EmptyState
          icon={Kanban}
          title="No deals found"
          description="Create your first deal to start tracking opportunities."
        />
      ) : (
        /* List View */
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Deal</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Close Date</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deals.map((deal) => (
                <TableRow
                  key={deal.id}
                  className="cursor-pointer"
                  onClick={() => setSelectedDeal(deal)}
                >
                  <TableCell className="font-medium text-foreground">
                    {deal.title}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {deal.company_name || deal.company_detail?.name || "—"}
                  </TableCell>
                  <TableCell>
                    <DealStageBadge stage={deal.stage} />
                  </TableCell>
                  <TableCell className="font-semibold text-foreground">
                    {formatCurrency(deal.value)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(deal.expected_close_date)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {deal.assigned_to_detail
                      ? deal.assigned_to_detail.full_name ||
                        `${deal.assigned_to_detail.first_name} ${deal.assigned_to_detail.last_name}`
                      : "Unassigned"}
                  </TableCell>
                  <TableCell
                    className="text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {canEdit && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingDeal(deal);
                          setFormOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <DealDetailsDrawer
        deal={activeDeal}
        open={Boolean(activeDeal)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDeal(null);
            if (dealParamId) {
              router.replace("/pipeline");
            }
          }
        }}
        canEdit={canEdit}
        canDelete={canDelete}
        onStageChange={(id, stage) => stageMutation.mutate({ id, stage })}
        onEdit={(deal) => {
          setEditingDeal(deal);
          setFormOpen(true);
        }}
        onDelete={(deal) => setDeleteTarget(deal)}
      />

      <DealFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        deal={editingDeal}
        defaultStage={defaultStage}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Deal"
        description={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}

export default function PipelinePage() {
  return (
    <React.Suspense
      fallback={<Skeleton className="h-96 w-full rounded-xl" />}
    >
      <PipelineContent />
    </React.Suspense>
  );
}

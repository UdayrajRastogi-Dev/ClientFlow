"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Loader2,
  Mail,
  MoreHorizontal,
  Search,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { teamInviteSchema, type TeamInviteFormValues } from "@/schemas";
import { teamService } from "@/services/team.service";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuth } from "@/providers/AuthProvider";
import { canManageTeam, ROLE_LABELS } from "@/lib/permissions";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency, formatNumber, getInitials } from "@/lib/utils";
import type { User, UserRole } from "@/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DealStageBadge,
  LeadStatusBadge,
  RoleBadge,
} from "@/components/ui/status-badges";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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

export default function TeamPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [roleFilter, setRoleFilter] = React.useState("all");

  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [selectedMember, setSelectedMember] = React.useState<User | null>(null);
  const [roleEditTarget, setRoleEditTarget] = React.useState<User | null>(null);
  const [newRole, setNewRole] = React.useState<UserRole>("sales_rep");
  const [deleteTarget, setDeleteTarget] = React.useState<User | null>(null);

  const canManage = canManageTeam(currentUser);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["team", { search: debouncedSearch, role: roleFilter }],
    queryFn: () =>
      teamService.list({
        page_size: 100,
        search: debouncedSearch || undefined,
        role: roleFilter !== "all" ? roleFilter : undefined,
      }),
  });

  const { data: assignedLeads = [], isLoading: loadingLeads } = useQuery({
    queryKey: ["team", selectedMember?.id, "leads"],
    queryFn: () => teamService.getAssignedLeads(selectedMember!.id),
    enabled: Boolean(selectedMember),
  });

  const { data: assignedDeals = [], isLoading: loadingDeals } = useQuery({
    queryKey: ["team", selectedMember?.id, "deals"],
    queryFn: () => teamService.getAssignedDeals(selectedMember!.id),
    enabled: Boolean(selectedMember),
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TeamInviteFormValues>({
    resolver: zodResolver(teamInviteSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      role: "sales_rep",
      job_title: "",
    },
  });

  const inviteMutation = useMutation({
    mutationFn: (values: TeamInviteFormValues) => teamService.invite(values),
    onSuccess: () => {
      toast.success("Team member invited successfully.");
      void queryClient.invalidateQueries({ queryKey: ["team"] });
      reset();
      setInviteOpen(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string | number; role: UserRole }) =>
      teamService.updateRole(id, { role }),
    onSuccess: () => {
      toast.success("Member role updated.");
      void queryClient.invalidateQueries({ queryKey: ["team"] });
      setRoleEditTarget(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string | number) => teamService.remove(id),
    onSuccess: () => {
      toast.success("Team member removed.");
      void queryClient.invalidateQueries({ queryKey: ["team"] });
      setDeleteTarget(null);
      setSelectedMember(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const members = data?.results ?? [];
  const getMemberName = (m: User) =>
    m.full_name || `${m.first_name} ${m.last_name}`.trim() || m.email;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Team Members
          </h2>
          <p className="text-xs text-muted-foreground">
            Manage workspace roles, permissions, assigned pipelines, and performance
          </p>
        </div>
        {canManage && (
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Invite Member
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team members..."
              className="pl-9"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="manager">Sales Manager</SelectItem>
              <SelectItem value="sales_rep">Sales Rep</SelectItem>
              <SelectItem value="viewer">Viewer</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-4 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </Card>
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : members.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No team members found"
          description="Invite colleagues to collaborate on leads, deals, and tasks."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Leads</TableHead>
                  <TableHead>Deals</TableHead>
                  <TableHead>Won Revenue</TableHead>
                  <TableHead className="w-12 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => {
                  const name = getMemberName(member);
                  return (
                    <TableRow
                      key={member.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedMember(member)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            {member.avatar && (
                              <AvatarImage src={member.avatar} alt={name} />
                            )}
                            <AvatarFallback>{getInitials(name)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-foreground">{name}</p>
                            <p className="text-xs text-muted-foreground">
                              {member.job_title ? `${member.job_title} · ` : ""}
                              {member.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={member.role} />
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={member.is_active ? "success" : "secondary"}
                        >
                          {member.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {formatNumber(member.leads_count ?? 0)}
                      </TableCell>
                      <TableCell className="text-xs">
                        {formatNumber(member.deals_count ?? 0)}
                      </TableCell>
                      <TableCell className="text-xs font-semibold">
                        {formatCurrency(member.won_revenue ?? 0)}
                      </TableCell>
                      <TableCell
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => setSelectedMember(member)}
                            >
                              View Profile & Pipeline
                            </DropdownMenuItem>
                            {canManage && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setRoleEditTarget(member);
                                  setNewRole(member.role);
                                }}
                              >
                                <Shield className="h-3.5 w-3.5" />
                                Change Role
                              </DropdownMenuItem>
                            )}
                            {canManage &&
                              String(member.id) !== String(currentUser?.id) && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => setDeleteTarget(member)}
                                    className="text-red-600 focus:text-red-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Remove Member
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

          <div className="divide-y divide-border md:hidden">
            {members.map((member) => {
              const name = getMemberName(member);
              return (
                <div
                  key={member.id}
                  onClick={() => setSelectedMember(member)}
                  className="p-4 space-y-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback>{getInitials(name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {member.email}
                        </p>
                      </div>
                    </div>
                    <RoleBadge role={member.role} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {formatNumber(member.leads_count ?? 0)} leads ·{" "}
                      {formatNumber(member.deals_count ?? 0)} deals
                    </span>
                    <span className="font-semibold text-foreground">
                      {formatCurrency(member.won_revenue ?? 0)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Member Profile & Performance Drawer */}
      <Sheet
        open={Boolean(selectedMember)}
        onOpenChange={(open) => !open && setSelectedMember(null)}
      >
        <SheetContent className="overflow-y-auto sm:max-w-lg">
          {selectedMember && (
            <>
              <SheetHeader className="pr-8">
                <div className="flex items-center gap-3">
                  <Avatar className="h-11 w-11">
                    <AvatarFallback>
                      {getInitials(getMemberName(selectedMember))}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <SheetTitle>{getMemberName(selectedMember)}</SheetTitle>
                    <SheetDescription className="flex items-center gap-2 mt-1">
                      <RoleBadge role={selectedMember.role} />
                      <span>{selectedMember.job_title || "Team Member"}</span>
                    </SheetDescription>
                  </div>
                </div>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Mail className="h-3.5 w-3.5" />
                  <span>{selectedMember.email}</span>
                </div>

                {/* Performance Summary */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-[11px] text-muted-foreground">Leads</p>
                    <p className="mt-1 text-base font-semibold text-foreground">
                      {formatNumber(
                        selectedMember.leads_count ?? assignedLeads.length
                      )}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-[11px] text-muted-foreground">Deals</p>
                    <p className="mt-1 text-base font-semibold text-foreground">
                      {formatNumber(
                        selectedMember.deals_count ?? assignedDeals.length
                      )}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-[11px] text-muted-foreground">
                      Won Revenue
                    </p>
                    <p className="mt-1 text-base font-semibold text-foreground">
                      {formatCurrency(selectedMember.won_revenue ?? 0)}
                    </p>
                  </div>
                </div>

                {/* Assigned Leads */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Assigned Leads
                  </h4>
                  {loadingLeads ? (
                    <Skeleton className="h-20 w-full" />
                  ) : assignedLeads.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No leads currently assigned.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {assignedLeads.slice(0, 5).map((lead) => (
                        <div
                          key={lead.id}
                          className="flex items-center justify-between rounded-lg border border-border p-2.5 text-xs"
                        >
                          <div>
                            <p className="font-medium text-foreground">
                              {lead.name}
                            </p>
                            <p className="text-muted-foreground">
                              {lead.company || lead.email}
                            </p>
                          </div>
                          <LeadStatusBadge status={lead.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Assigned Deals */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Assigned Deals
                  </h4>
                  {loadingDeals ? (
                    <Skeleton className="h-20 w-full" />
                  ) : assignedDeals.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No deals currently assigned.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {assignedDeals.slice(0, 5).map((deal) => (
                        <div
                          key={deal.id}
                          className="flex items-center justify-between rounded-lg border border-border p-2.5 text-xs"
                        >
                          <div>
                            <p className="font-medium text-foreground">
                              {deal.title}
                            </p>
                            <p className="text-muted-foreground">
                              {formatCurrency(deal.value)}
                            </p>
                          </div>
                          <DealStageBadge stage={deal.stage} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Invite Member Modal */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription>
              Send a workspace invitation with role-based permissions.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={handleSubmit((values) => inviteMutation.mutate(values))}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="inv-first">First Name *</Label>
                <Input id="inv-first" {...register("first_name")} />
                {errors.first_name && (
                  <p className="text-xs text-red-600">
                    {errors.first_name.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-last">Last Name *</Label>
                <Input id="inv-last" {...register("last_name")} />
                {errors.last_name && (
                  <p className="text-xs text-red-600">
                    {errors.last_name.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inv-email">Work Email *</Label>
              <Input
                id="inv-email"
                type="email"
                placeholder="alex@company.com"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Controller
                  control={control}
                  name="role"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="manager">Sales Manager</SelectItem>
                        <SelectItem value="sales_rep">Sales Rep</SelectItem>
                        <SelectItem value="viewer">Viewer</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-title">Job Title</Label>
                <Input
                  id="inv-title"
                  placeholder="Account Executive"
                  {...register("job_title")}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setInviteOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={inviteMutation.isPending}>
                {inviteMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Send Invite
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Role Modal */}
      <Dialog
        open={Boolean(roleEditTarget)}
        onOpenChange={(open) => !open && setRoleEditTarget(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Update Role & Permissions</DialogTitle>
            <DialogDescription>
              Change access level for{" "}
              {roleEditTarget ? getMemberName(roleEditTarget) : ""}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Label>Workspace Role</Label>
            <Select
              value={newRole}
              onValueChange={(v) => setNewRole(v as UserRole)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">
                  {ROLE_LABELS.admin} (Full control)
                </SelectItem>
                <SelectItem value="manager">
                  {ROLE_LABELS.manager} (Manage team & records)
                </SelectItem>
                <SelectItem value="sales_rep">
                  {ROLE_LABELS.sales_rep} (Create & edit CRM records)
                </SelectItem>
                <SelectItem value="viewer">
                  {ROLE_LABELS.viewer} (Read-only access)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRoleEditTarget(null)}
            >
              Cancel
            </Button>
            <Button
              disabled={updateRoleMutation.isPending}
              onClick={() => {
                if (roleEditTarget) {
                  updateRoleMutation.mutate({
                    id: roleEditTarget.id,
                    role: newRole,
                  });
                }
              }}
            >
              {updateRoleMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Save Role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Remove Team Member"
        description={`Are you sure you want to remove "${deleteTarget ? getMemberName(deleteTarget) : ""}" from the workspace?`}
        confirmLabel="Remove Member"
        loading={removeMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) removeMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}

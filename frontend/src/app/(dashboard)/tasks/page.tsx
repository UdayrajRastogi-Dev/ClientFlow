"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import {
  AlertCircle,
  Calendar as CalendarIcon,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ListTodo,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { tasksService } from "@/services/tasks.service";
import { teamService } from "@/services/team.service";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuth } from "@/providers/AuthProvider";
import { canDeleteCrmRecords, canEditCrmRecords } from "@/lib/permissions";
import { getApiErrorMessage } from "@/lib/api";
import { cn, formatDate, isOverdue } from "@/lib/utils";
import type { Task } from "@/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PriorityBadge } from "@/components/ui/status-badges";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TaskFormModal } from "@/components/tasks/TaskFormModal";

export default function TasksPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = React.useState<"list" | "calendar">("list");
  const [calendarMonth, setCalendarMonth] = React.useState(new Date());
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [priorityFilter, setPriorityFilter] = React.useState("all");
  const [assigneeFilter, setAssigneeFilter] = React.useState("all");

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [defaultDueDate, setDefaultDueDate] = React.useState<string | undefined>(
    undefined
  );
  const [deleteTarget, setDeleteTarget] = React.useState<Task | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      "tasks",
      {
        search: debouncedSearch,
        status: statusFilter,
        priority: priorityFilter,
        assigned_to: assigneeFilter,
      },
    ],
    queryFn: () =>
      tasksService.list({
        page_size: 200,
        search: debouncedSearch || undefined,
        status:
          statusFilter !== "all" && statusFilter !== "overdue"
            ? statusFilter
            : undefined,
        overdue: statusFilter === "overdue" ? "true" : undefined,
        priority: priorityFilter !== "all" ? priorityFilter : undefined,
        assigned_to: assigneeFilter !== "all" ? assigneeFilter : undefined,
      }),
  });

  const { data: teamData } = useQuery({
    queryKey: ["team", "all"],
    queryFn: () => teamService.list({ page_size: 100 }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string | number;
      status: "pending" | "completed";
    }) => tasksService.toggleStatus(id, status),
    onSuccess: () => {
      toast.success("Task updated.");
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string | number) => tasksService.remove(id),
    onSuccess: () => {
      toast.success("Task deleted.");
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const canEdit = canEditCrmRecords(user);
  const canDelete = canDeleteCrmRecords(user);
  const rawTasks = data?.results ?? [];
  const tasks =
    statusFilter === "overdue"
      ? rawTasks.filter((t) => isOverdue(t.due_date, t.status === "completed"))
      : rawTasks;
  const team = teamData?.results ?? [];

  const overdueCount = rawTasks.filter((t) =>
    isOverdue(t.due_date, t.status === "completed")
  ).length;

  const calendarDays = React.useMemo(() => {
    const start = startOfWeek(startOfMonth(calendarMonth), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(calendarMonth), { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [calendarMonth]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Tasks
            </h2>
            {overdueCount > 0 && (
              <Badge variant="destructive">{overdueCount} Overdue</Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Manage follow-ups, deliverables, and team deadlines
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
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
              <ListTodo className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer",
                viewMode === "calendar"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              Calendar
            </button>
          </div>

          {canEdit && (
            <Button
              onClick={() => {
                setEditingTask(null);
                setDefaultDueDate(undefined);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              New Task
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="pl-9"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tasks</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="overdue">Overdue Only</SelectItem>
            </SelectContent>
          </Select>

          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Priorities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
            </SelectContent>
          </Select>

          <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Assignees" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Assignees</SelectItem>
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
        <Card className="p-4 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </Card>
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : viewMode === "list" ? (
        tasks.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title="No tasks match your filters"
            description="Create a task or adjust your status and priority filters."
            action={
              canEdit && (
                <Button
                  onClick={() => {
                    setEditingTask(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Create Task
                </Button>
              )
            }
          />
        ) : (
          <Card className="divide-y divide-border overflow-hidden">
            {tasks.map((task) => {
              const completed = task.status === "completed";
              const overdue = isOverdue(task.due_date, completed);
              const assignee = task.assigned_to_detail
                ? task.assigned_to_detail.full_name ||
                  `${task.assigned_to_detail.first_name} ${task.assigned_to_detail.last_name}`
                : "Unassigned";

              return (
                <div
                  key={task.id}
                  className={cn(
                    "flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center",
                    overdue && "bg-red-50/30 dark:bg-red-950/10"
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Checkbox
                      checked={completed}
                      disabled={!canEdit}
                      onCheckedChange={(checked) =>
                        toggleMutation.mutate({
                          id: task.id,
                          status: checked ? "completed" : "pending",
                        })
                      }
                      className="mt-1"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={cn(
                            "text-sm font-medium text-foreground",
                            completed && "line-through text-muted-foreground"
                          )}
                        >
                          {task.title}
                        </p>
                        <PriorityBadge priority={task.priority} />
                        {overdue && (
                          <Badge variant="destructive" className="gap-1">
                            <AlertCircle className="h-3 w-3" />
                            Overdue
                          </Badge>
                        )}
                      </div>
                      {task.description && (
                        <p className="line-clamp-1 text-xs text-muted-foreground">
                          {task.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span>Due: {formatDate(task.due_date)}</span>
                        <span>·</span>
                        <span>Owner: {assignee}</span>
                        {task.related_label && (
                          <>
                            <span>·</span>
                            <span>{task.related_label}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 self-end sm:self-center">
                    {canEdit && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditingTask(task);
                          setFormOpen(true);
                        }}
                        aria-label="Edit task"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-red-600 hover:text-red-600"
                        onClick={() => setDeleteTarget(task)}
                        aria-label="Delete task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </Card>
        )
      ) : (
        /* Calendar View */
        <Card className="p-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">
              {format(calendarMonth, "MMMM yyyy")}
            </h3>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCalendarMonth(new Date())}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCalendarMonth((m) => subMonths(m, 1))}
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCalendarMonth((m) => addMonths(m, 1))}
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-t border-l border-border text-center text-[11px] font-semibold text-muted-foreground">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div
                key={day}
                className="border-r border-b border-border bg-muted/40 py-2"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 border-l border-border">
            {calendarDays.map((day) => {
              const dayTasks = tasks.filter((t) => {
                try {
                  return isSameDay(parseISO(t.due_date), day);
                } catch {
                  return false;
                }
              });
              const inMonth = isSameMonth(day, calendarMonth);
              const isToday = isSameDay(day, new Date());

              return (
                <div
                  key={day.toISOString()}
                  onClick={() => {
                    if (!canEdit) return;
                    setEditingTask(null);
                    setDefaultDueDate(format(day, "yyyy-MM-dd"));
                    setFormOpen(true);
                  }}
                  className={cn(
                    "min-h-24 border-r border-b border-border p-1.5 text-left transition-colors",
                    !inMonth && "bg-muted/20 text-muted-foreground",
                    canEdit && "cursor-pointer hover:bg-muted/40"
                  )}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span
                      className={cn(
                        "inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-medium",
                        isToday && "bg-primary text-primary-foreground"
                      )}
                    >
                      {format(day, "d")}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {dayTasks.slice(0, 3).map((task) => {
                      const overdue = isOverdue(
                        task.due_date,
                        task.status === "completed"
                      );
                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingTask(task);
                            setFormOpen(true);
                          }}
                          className={cn(
                            "block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-medium cursor-pointer",
                            task.status === "completed"
                              ? "bg-muted text-muted-foreground line-through"
                              : overdue
                              ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                              : "bg-accent text-accent-foreground"
                          )}
                        >
                          {task.title}
                        </button>
                      );
                    })}
                    {dayTasks.length > 3 && (
                      <p className="px-1 text-[10px] text-muted-foreground">
                        +{dayTasks.length - 3} more
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <TaskFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        task={editingTask}
        defaultDueDate={defaultDueDate}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Task"
        description={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}

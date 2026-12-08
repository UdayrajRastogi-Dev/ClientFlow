"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { taskSchema, type TaskFormValues } from "@/schemas";
import { tasksService } from "@/services/tasks.service";
import { teamService } from "@/services/team.service";
import { getApiErrorMessage } from "@/lib/api";
import type { Task } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface TaskFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: Task | null;
  defaultDueDate?: string;
}

export function TaskFormModal({
  open,
  onOpenChange,
  task,
  defaultDueDate,
}: TaskFormModalProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(task);

  const { data: teamData } = useQuery({
    queryKey: ["team", "all"],
    queryFn: () => teamService.list({ page_size: 100 }),
    enabled: open,
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      due_date: defaultDueDate ?? new Date().toISOString().slice(0, 10),
      priority: "medium",
      status: "pending",
      assigned_to: "",
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        title: task?.title ?? "",
        description: task?.description ?? "",
        due_date: task?.due_date
          ? task.due_date.slice(0, 10)
          : defaultDueDate ?? new Date().toISOString().slice(0, 10),
        priority: task?.priority ?? "medium",
        status: task?.status ?? "pending",
        assigned_to: task?.assigned_to ? String(task.assigned_to) : "",
      });
    }
  }, [open, task, defaultDueDate, reset]);

  const mutation = useMutation({
    mutationFn: async (values: TaskFormValues) => {
      const payload = {
        ...values,
        assigned_to: values.assigned_to || null,
      };
      if (task) {
        return tasksService.update(task.id, payload);
      }
      return tasksService.create(payload);
    },
    onSuccess: () => {
      toast.success(
        isEditing ? "Task updated successfully." : "Task created successfully."
      );
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  const team = teamData?.results ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Task" : "Create Task"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update task deadline, priority, or status."
              : "Schedule a follow-up or action item for your team."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Task Title *</Label>
            <Input
              id="task-title"
              placeholder="Send revised enterprise proposal"
              {...register("title")}
            />
            {errors.title && (
              <p className="text-xs text-red-600">{errors.title.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="task-due">Due Date *</Label>
              <Input id="task-due" type="date" {...register("due_date")} />
              {errors.due_date && (
                <p className="text-xs text-red-600">{errors.due_date.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Assigned To</Label>
            <Controller
              control={control}
              name="assigned_to"
              render={({ field }) => (
                <Select
                  value={field.value || "unassigned"}
                  onValueChange={(val) =>
                    field.onChange(val === "unassigned" ? "" : val)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {team.map((m) => (
                      <SelectItem key={m.id} value={String(m.id)}>
                        {m.full_name ||
                          `${m.first_name} ${m.last_name}`.trim() ||
                          m.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-desc">Description</Label>
            <Textarea
              id="task-desc"
              placeholder="Include relevant details or links..."
              {...register("description")}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? "Save Changes" : "Create Task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

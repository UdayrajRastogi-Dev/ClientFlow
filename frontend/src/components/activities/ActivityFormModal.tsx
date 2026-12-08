"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { activitySchema, type ActivityFormValues } from "@/schemas";
import { activitiesService } from "@/services/activities.service";
import { getApiErrorMessage } from "@/lib/api";
import type { Activity } from "@/types";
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

interface ActivityFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activity?: Activity | null;
  defaultLeadId?: string;
  defaultContactId?: string;
  defaultCompanyId?: string;
  defaultDealId?: string;
}

export function ActivityFormModal({
  open,
  onOpenChange,
  activity,
  defaultLeadId,
  defaultContactId,
  defaultCompanyId,
  defaultDealId,
}: ActivityFormModalProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(activity);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ActivityFormValues>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      type: "call",
      subject: "",
      description: "",
      occurred_at: new Date().toISOString().slice(0, 16),
      duration_minutes: "",
      outcome: "",
      lead: defaultLeadId ?? "",
      contact: defaultContactId ?? "",
      company: defaultCompanyId ?? "",
      deal: defaultDealId ?? "",
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        type: activity?.type ?? "call",
        subject: activity?.subject ?? "",
        description: activity?.description ?? "",
        occurred_at: activity?.occurred_at
          ? activity.occurred_at.slice(0, 16)
          : new Date().toISOString().slice(0, 16),
        duration_minutes: activity?.duration_minutes
          ? String(activity.duration_minutes)
          : "",
        outcome: activity?.outcome ?? "",
        lead: activity?.lead ? String(activity.lead) : defaultLeadId ?? "",
        contact: activity?.contact
          ? String(activity.contact)
          : defaultContactId ?? "",
        company: activity?.company
          ? String(activity.company)
          : defaultCompanyId ?? "",
        deal: activity?.deal ? String(activity.deal) : defaultDealId ?? "",
      });
    }
  }, [
    open,
    activity,
    defaultLeadId,
    defaultContactId,
    defaultCompanyId,
    defaultDealId,
    reset,
  ]);

  const mutation = useMutation({
    mutationFn: async (values: ActivityFormValues) => {
      const payload = {
        ...values,
        duration_minutes: values.duration_minutes
          ? Number(values.duration_minutes)
          : null,
        lead: values.lead || null,
        contact: values.contact || null,
        company: values.company || null,
        deal: values.deal || null,
      };
      if (activity) {
        return activitiesService.update(activity.id, payload);
      }
      return activitiesService.create(payload);
    },
    onSuccess: () => {
      toast.success(isEditing ? "Activity updated." : "Activity logged.");
      void queryClient.invalidateQueries({ queryKey: ["activities"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["lead"] });
      void queryClient.invalidateQueries({ queryKey: ["contact"] });
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Activity" : "Log Customer Activity"}
          </DialogTitle>
          <DialogDescription>
            Record calls, meetings, emails, notes, or follow-ups.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Activity Type</Label>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="call">Call</SelectItem>
                      <SelectItem value="meeting">Meeting</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="note">Note</SelectItem>
                      <SelectItem value="follow_up">Follow-up</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="activity-at">Date & Time *</Label>
              <Input
                id="activity-at"
                type="datetime-local"
                {...register("occurred_at")}
              />
              {errors.occurred_at && (
                <p className="text-xs text-red-600">
                  {errors.occurred_at.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="activity-subject">Subject *</Label>
            <Input
              id="activity-subject"
              placeholder="Discovery call with VP Engineering"
              {...register("subject")}
            />
            {errors.subject && (
              <p className="text-xs text-red-600">{errors.subject.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="activity-duration">Duration (mins)</Label>
              <Input
                id="activity-duration"
                type="number"
                placeholder="30"
                {...register("duration_minutes")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="activity-outcome">Outcome</Label>
              <Input
                id="activity-outcome"
                placeholder="Qualified for technical demo"
                {...register("outcome")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="activity-desc">Notes & Summary</Label>
            <Textarea
              id="activity-desc"
              placeholder="Key takeaways, action items..."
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
              {isEditing ? "Save Changes" : "Log Activity"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

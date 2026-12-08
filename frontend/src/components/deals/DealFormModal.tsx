"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { dealSchema, type DealFormValues } from "@/schemas";
import { dealsService } from "@/services/deals.service";
import { companiesService } from "@/services/companies.service";
import { contactsService } from "@/services/contacts.service";
import { teamService } from "@/services/team.service";
import { getApiErrorMessage } from "@/lib/api";
import type { Deal, DealStage } from "@/types";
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

interface DealFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deal?: Deal | null;
  defaultStage?: DealStage;
  defaultCompanyId?: string;
}

export function DealFormModal({
  open,
  onOpenChange,
  deal,
  defaultStage = "new",
  defaultCompanyId,
}: DealFormModalProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(deal);

  const { data: companiesData } = useQuery({
    queryKey: ["companies", "all"],
    queryFn: () => companiesService.list({ page_size: 100 }),
    enabled: open,
  });

  const { data: contactsData } = useQuery({
    queryKey: ["contacts", "all"],
    queryFn: () => contactsService.list({ page_size: 100 }),
    enabled: open,
  });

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
  } = useForm<DealFormValues>({
    resolver: zodResolver(dealSchema),
    defaultValues: {
      title: "",
      value: "",
      stage: defaultStage,
      probability: "25",
      expected_close_date: "",
      company: defaultCompanyId ?? "",
      contact: "",
      assigned_to: "",
      notes: "",
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        title: deal?.title ?? "",
        value: deal?.value !== undefined ? String(deal.value) : "",
        stage: deal?.stage ?? defaultStage,
        probability:
          deal?.probability !== undefined ? String(deal.probability) : "25",
        expected_close_date: deal?.expected_close_date
          ? deal.expected_close_date.slice(0, 10)
          : "",
        company: deal?.company ? String(deal.company) : defaultCompanyId ?? "",
        contact: deal?.contact ? String(deal.contact) : "",
        assigned_to: deal?.assigned_to ? String(deal.assigned_to) : "",
        notes: deal?.notes ?? "",
      });
    }
  }, [open, deal, defaultStage, defaultCompanyId, reset]);

  const mutation = useMutation({
    mutationFn: async (values: DealFormValues) => {
      const payload = {
        title: values.title,
        value: Number(values.value),
        stage: values.stage,
        probability: values.probability ? Number(values.probability) : undefined,
        expected_close_date: values.expected_close_date || null,
        company: values.company || null,
        contact: values.contact || null,
        assigned_to: values.assigned_to || null,
        notes: values.notes,
      };
      if (deal) {
        return dealsService.update(deal.id, payload);
      }
      return dealsService.create(payload);
    },
    onSuccess: () => {
      toast.success(
        isEditing ? "Deal updated successfully." : "Deal created successfully."
      );
      void queryClient.invalidateQueries({ queryKey: ["deals"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  const companies = companiesData?.results ?? [];
  const contacts = contactsData?.results ?? [];
  const team = teamData?.results ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Deal" : "Create New Deal"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update deal value, stage, or closing forecast."
              : "Add a revenue opportunity to your sales pipeline."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="deal-title">Deal Title *</Label>
            <Input
              id="deal-title"
              placeholder="Enterprise Annual License"
              {...register("title")}
            />
            {errors.title && (
              <p className="text-xs text-red-600">{errors.title.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="deal-value">Value (USD) *</Label>
              <Input
                id="deal-value"
                type="number"
                step="0.01"
                placeholder="45000"
                {...register("value")}
              />
              {errors.value && (
                <p className="text-xs text-red-600">{errors.value.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Stage</Label>
              <Controller
                control={control}
                name="stage"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Stage" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="qualified">Qualified</SelectItem>
                      <SelectItem value="proposal">Proposal</SelectItem>
                      <SelectItem value="negotiation">Negotiation</SelectItem>
                      <SelectItem value="won">Won</SelectItem>
                      <SelectItem value="lost">Lost</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deal-prob">Probability (%)</Label>
              <Input
                id="deal-prob"
                type="number"
                min={0}
                max={100}
                {...register("probability")}
              />
              {errors.probability && (
                <p className="text-xs text-red-600">
                  {errors.probability.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Company</Label>
              <Controller
                control={control}
                name="company"
                render={({ field }) => (
                  <Select
                    value={field.value || "none"}
                    onValueChange={(val) =>
                      field.onChange(val === "none" ? "" : val)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select company" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {companies.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Primary Contact</Label>
              <Controller
                control={control}
                name="contact"
                render={({ field }) => (
                  <Select
                    value={field.value || "none"}
                    onValueChange={(val) =>
                      field.onChange(val === "none" ? "" : val)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select contact" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {contacts.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.full_name || `${c.first_name} ${c.last_name}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Sales Representative</Label>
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
              <Label htmlFor="deal-close-date">Expected Close Date</Label>
              <Input
                id="deal-close-date"
                type="date"
                {...register("expected_close_date")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="deal-notes">Notes</Label>
            <Textarea
              id="deal-notes"
              placeholder="Stakeholders, next steps, pricing details..."
              {...register("notes")}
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
              {isEditing ? "Save Changes" : "Create Deal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

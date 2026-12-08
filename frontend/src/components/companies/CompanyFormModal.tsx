"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { companySchema, type CompanyFormValues } from "@/schemas";
import { companiesService } from "@/services/companies.service";
import { getApiErrorMessage } from "@/lib/api";
import type { Company } from "@/types";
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

interface CompanyFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  company?: Company | null;
}

export function CompanyFormModal({
  open,
  onOpenChange,
  company,
}: CompanyFormModalProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(company);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: "",
      industry: "",
      website: "",
      location: "",
      phone: "",
      email: "",
      employee_count: "",
      annual_revenue: "",
      description: "",
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        name: company?.name ?? "",
        industry: company?.industry ?? "",
        website: company?.website ?? "",
        location: company?.location ?? "",
        phone: company?.phone ?? "",
        email: company?.email ?? "",
        employee_count: company?.employee_count
          ? String(company.employee_count)
          : "",
        annual_revenue: company?.annual_revenue
          ? String(company.annual_revenue)
          : "",
        description: company?.description ?? "",
      });
    }
  }, [open, company, reset]);

  const mutation = useMutation({
    mutationFn: async (values: CompanyFormValues) => {
      const payload = {
        ...values,
        employee_count: values.employee_count
          ? Number(values.employee_count)
          : null,
        annual_revenue: values.annual_revenue
          ? Number(values.annual_revenue)
          : null,
      };
      if (company) {
        return companiesService.update(company.id, payload);
      }
      return companiesService.create(payload);
    },
    onSuccess: () => {
      toast.success(
        isEditing
          ? "Company updated successfully."
          : "Company created successfully."
      );
      void queryClient.invalidateQueries({ queryKey: ["companies"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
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
            {isEditing ? "Edit Company" : "Add New Company"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update company profile and business metadata."
              : "Add an organization account to link contacts and deals."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="company-name">Company Name *</Label>
              <Input
                id="company-name"
                placeholder="Northstar Logistics"
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-red-600">{errors.name.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="company-industry">Industry</Label>
              <Input
                id="company-industry"
                placeholder="Enterprise Software"
                {...register("industry")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="company-website">Website</Label>
              <Input
                id="company-website"
                placeholder="https://northstar.io"
                {...register("website")}
              />
              {errors.website && (
                <p className="text-xs text-red-600">{errors.website.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="company-location">Location</Label>
              <Input
                id="company-location"
                placeholder="New York, NY"
                {...register("location")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="company-email">Email</Label>
              <Input
                id="company-email"
                type="email"
                placeholder="hello@northstar.io"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="company-phone">Phone</Label>
              <Input
                id="company-phone"
                placeholder="+1 (555) 333-4444"
                {...register("phone")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="company-employees">Employees</Label>
              <Input
                id="company-employees"
                type="number"
                placeholder="250"
                {...register("employee_count")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="company-revenue">Annual Revenue (USD)</Label>
              <Input
                id="company-revenue"
                type="number"
                placeholder="12000000"
                {...register("annual_revenue")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="company-description">Description</Label>
            <Textarea
              id="company-description"
              placeholder="Account overview, strategic goals..."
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
              {isEditing ? "Save Changes" : "Create Company"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

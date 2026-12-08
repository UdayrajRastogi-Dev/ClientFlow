"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { contactSchema, type ContactFormValues } from "@/schemas";
import { contactsService } from "@/services/contacts.service";
import { companiesService } from "@/services/companies.service";
import { getApiErrorMessage } from "@/lib/api";
import type { Contact } from "@/types";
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

interface ContactFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact?: Contact | null;
  defaultCompanyId?: string;
}

export function ContactFormModal({
  open,
  onOpenChange,
  contact,
  defaultCompanyId,
}: ContactFormModalProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(contact);

  const { data: companiesData } = useQuery({
    queryKey: ["companies", "all"],
    queryFn: () => companiesService.list({ page_size: 100 }),
    enabled: open,
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      phone: "",
      job_title: "",
      company: defaultCompanyId ?? "",
      linkedin_url: "",
      address: "",
      notes: "",
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        first_name: contact?.first_name ?? "",
        last_name: contact?.last_name ?? "",
        email: contact?.email ?? "",
        phone: contact?.phone ?? "",
        job_title: contact?.job_title ?? "",
        company: contact?.company
          ? String(contact.company)
          : defaultCompanyId ?? "",
        linkedin_url: contact?.linkedin_url ?? "",
        address: contact?.address ?? "",
        notes: contact?.notes ?? "",
      });
    }
  }, [open, contact, defaultCompanyId, reset]);

  const mutation = useMutation({
    mutationFn: async (values: ContactFormValues) => {
      const payload = {
        ...values,
        company: values.company || null,
      };
      if (contact) {
        return contactsService.update(contact.id, payload);
      }
      return contactsService.create(payload);
    },
    onSuccess: () => {
      toast.success(
        isEditing
          ? "Contact updated successfully."
          : "Contact created successfully."
      );
      void queryClient.invalidateQueries({ queryKey: ["contacts"] });
      void queryClient.invalidateQueries({ queryKey: ["companies"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  const companies = companiesData?.results ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Contact" : "Add New Contact"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update contact information and company association."
              : "Create a new contact record in your directory."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="contact-first">First Name *</Label>
              <Input
                id="contact-first"
                placeholder="Elena"
                {...register("first_name")}
              />
              {errors.first_name && (
                <p className="text-xs text-red-600">
                  {errors.first_name.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contact-last">Last Name *</Label>
              <Input
                id="contact-last"
                placeholder="Rostova"
                {...register("last_name")}
              />
              {errors.last_name && (
                <p className="text-xs text-red-600">
                  {errors.last_name.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="contact-email">Email *</Label>
              <Input
                id="contact-email"
                type="email"
                placeholder="elena@company.com"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contact-phone">Phone</Label>
              <Input
                id="contact-phone"
                placeholder="+1 (555) 987-6543"
                {...register("phone")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="contact-title">Job Title</Label>
              <Input
                id="contact-title"
                placeholder="VP of Operations"
                {...register("job_title")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Associated Company</Label>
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
                      <SelectItem value="none">No company</SelectItem>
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
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="contact-linkedin">LinkedIn URL</Label>
              <Input
                id="contact-linkedin"
                placeholder="https://linkedin.com/in/..."
                {...register("linkedin_url")}
              />
              {errors.linkedin_url && (
                <p className="text-xs text-red-600">
                  {errors.linkedin_url.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contact-address">Location</Label>
              <Input
                id="contact-address"
                placeholder="San Francisco, CA"
                {...register("address")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-notes">Notes</Label>
            <Textarea
              id="contact-notes"
              placeholder="Relationship context, preferences..."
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
              {isEditing ? "Save Changes" : "Create Contact"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

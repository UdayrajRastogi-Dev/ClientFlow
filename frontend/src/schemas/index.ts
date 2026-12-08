import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid work email address."),
  password: z.string().min(1, "Password is required."),
});

export const registerSchema = z
  .object({
    first_name: z.string().min(2, "First name must be at least 2 characters."),
    last_name: z.string().min(2, "Last name must be at least 2 characters."),
    email: z.string().email("Please enter a valid work email address."),
    organization_name: z
      .string()
      .min(2, "Organization name must be at least 2 characters."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Include at least one uppercase letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirm_password: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter your registered email address."),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Reset token is required."),
    uid: z.string().optional(),
    new_password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Include at least one uppercase letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirm_password: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

export const leadSchema = z.object({
  name: z.string().min(2, "Lead name is required."),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().optional().or(z.literal("")),
  company: z.string().optional().or(z.literal("")),
  source: z.enum([
    "website",
    "referral",
    "linkedin",
    "cold_outreach",
    "advertisement",
    "event",
    "other",
  ]),
  status: z.enum([
    "new",
    "contacted",
    "qualified",
    "unqualified",
    "converted",
  ]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  assigned_to: z.string().optional().or(z.literal("")),
  follow_up_date: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
});

export const contactSchema = z.object({
  first_name: z.string().min(1, "First name is required."),
  last_name: z.string().min(1, "Last name is required."),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().optional().or(z.literal("")),
  job_title: z.string().optional().or(z.literal("")),
  company: z.string().optional().or(z.literal("")),
  linkedin_url: z
    .string()
    .url("Must be a valid URL (https://...)")
    .optional()
    .or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
});

export const companySchema = z.object({
  name: z.string().min(2, "Company name is required."),
  industry: z.string().optional().or(z.literal("")),
  website: z
    .string()
    .url("Must be a valid URL (https://...)")
    .optional()
    .or(z.literal("")),
  location: z.string().optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  email: z
    .string()
    .email("Please enter a valid email address.")
    .optional()
    .or(z.literal("")),
  employee_count: z.string().optional().or(z.literal("")),
  annual_revenue: z.string().optional().or(z.literal("")),
  description: z.string().optional().or(z.literal("")),
});

export const dealSchema = z.object({
  title: z.string().min(2, "Deal title is required."),
  value: z.string().refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0, {
    message: "Deal value must be a valid positive number.",
  }),
  stage: z.enum([
    "new",
    "qualified",
    "proposal",
    "negotiation",
    "won",
    "lost",
  ]),
  probability: z
    .string()
    .optional()
    .refine(
      (v) => !v || (!Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100),
      "Probability must be between 0 and 100."
    ),
  expected_close_date: z.string().optional().or(z.literal("")),
  company: z.string().optional().or(z.literal("")),
  contact: z.string().optional().or(z.literal("")),
  assigned_to: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
});

export const taskSchema = z.object({
  title: z.string().min(2, "Task title is required."),
  description: z.string().optional().or(z.literal("")),
  due_date: z.string().min(1, "Due date is required."),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  status: z.enum(["pending", "completed"]),
  assigned_to: z.string().optional().or(z.literal("")),
  related_lead: z.string().optional().or(z.literal("")),
  related_contact: z.string().optional().or(z.literal("")),
  related_deal: z.string().optional().or(z.literal("")),
});

export const activitySchema = z.object({
  type: z.enum(["call", "meeting", "email", "note", "follow_up"]),
  subject: z.string().min(2, "Subject is required."),
  description: z.string().optional().or(z.literal("")),
  occurred_at: z.string().min(1, "Date & time is required."),
  duration_minutes: z.string().optional().or(z.literal("")),
  outcome: z.string().optional().or(z.literal("")),
  lead: z.string().optional().or(z.literal("")),
  contact: z.string().optional().or(z.literal("")),
  company: z.string().optional().or(z.literal("")),
  deal: z.string().optional().or(z.literal("")),
});

export const teamInviteSchema = z.object({
  first_name: z.string().min(2, "First name is required."),
  last_name: z.string().min(2, "Last name is required."),
  email: z.string().email("Valid email address is required."),
  role: z.enum(["admin", "manager", "sales_rep", "viewer"]),
  job_title: z.string().optional().or(z.literal("")),
});

export const profileSettingsSchema = z.object({
  first_name: z.string().min(2, "First name is required."),
  last_name: z.string().min(2, "Last name is required."),
  email: z.string().email("Valid email is required."),
  job_title: z.string().optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
});

export const organizationSettingsSchema = z.object({
  name: z.string().min(2, "Organization name is required."),
  website: z
    .string()
    .url("Must be a valid URL")
    .optional()
    .or(z.literal("")),
  industry: z.string().optional().or(z.literal("")),
  timezone: z.string().min(1, "Timezone is required."),
  currency: z.string().min(1, "Currency is required."),
  address: z.string().optional().or(z.literal("")),
});

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required."),
    new_password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Include at least one uppercase letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirm_password: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
export type LeadFormValues = z.infer<typeof leadSchema>;
export type ContactFormValues = z.infer<typeof contactSchema>;
export type CompanyFormValues = z.infer<typeof companySchema>;
export type DealFormValues = z.infer<typeof dealSchema>;
export type TaskFormValues = z.infer<typeof taskSchema>;
export type ActivityFormValues = z.infer<typeof activitySchema>;
export type TeamInviteFormValues = z.infer<typeof teamInviteSchema>;
export type ProfileSettingsFormValues = z.infer<typeof profileSettingsSchema>;
export type OrganizationSettingsFormValues = z.infer<typeof organizationSettingsSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Building2,
  Loader2,
  Moon,
  Palette,
  Shield,
  Sun,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  changePasswordSchema,
  organizationSettingsSchema,
  profileSettingsSchema,
  type ChangePasswordFormValues,
  type OrganizationSettingsFormValues,
  type ProfileSettingsFormValues,
} from "@/schemas";
import { settingsService } from "@/services/settings.service";
import { useAuth } from "@/providers/AuthProvider";
import { canEditOrgSettings, ROLE_LABELS } from "@/lib/permissions";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { NotificationPreferences } from "@/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const isAdmin = canEditOrgSettings(user);

  // 1. User Profile Form
  const profileForm = useForm<ProfileSettingsFormValues>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: {
      first_name: user?.first_name ?? "",
      last_name: user?.last_name ?? "",
      email: user?.email ?? "",
      job_title: user?.job_title ?? "",
      phone: user?.phone ?? "",
    },
  });

  React.useEffect(() => {
    if (user) {
      profileForm.reset({
        first_name: user.first_name ?? "",
        last_name: user.last_name ?? "",
        email: user.email ?? "",
        job_title: user.job_title ?? "",
        phone: user.phone ?? "",
      });
    }
  }, [user, profileForm]);

  const profileMutation = useMutation({
    mutationFn: (values: ProfileSettingsFormValues) =>
      settingsService.updateProfile(values),
    onSuccess: (updated) => {
      setUser(updated);
      toast.success("Profile updated.");
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  // 2. Organization Settings
  const { data: orgData } = useQuery({
    queryKey: ["settings", "organization"],
    queryFn: () => settingsService.getOrganization(),
  });

  const orgForm = useForm<OrganizationSettingsFormValues>({
    resolver: zodResolver(organizationSettingsSchema),
    defaultValues: {
      name: "",
      website: "",
      industry: "",
      timezone: "UTC",
      currency: "USD",
      address: "",
    },
  });

  React.useEffect(() => {
    if (orgData) {
      orgForm.reset({
        name: orgData.name ?? "",
        website: orgData.website ?? "",
        industry: orgData.industry ?? "",
        timezone: orgData.timezone ?? "UTC",
        currency: orgData.currency ?? "USD",
        address: orgData.address ?? "",
      });
    }
  }, [orgData, orgForm]);

  const orgMutation = useMutation({
    mutationFn: (values: OrganizationSettingsFormValues) =>
      settingsService.updateOrganization(values),
    onSuccess: () => {
      toast.success("Organization settings saved.");
      void queryClient.invalidateQueries({
        queryKey: ["settings", "organization"],
      });
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  // 3. Notification Preferences
  const { data: notifPrefs } = useQuery({
    queryKey: ["settings", "notifications"],
    queryFn: () => settingsService.getNotificationPreferences(),
  });

  const notifMutation = useMutation({
    mutationFn: (patch: Partial<NotificationPreferences>) =>
      settingsService.updateNotificationPreferences(patch),
    onSuccess: () => {
      toast.success("Notification preferences updated.");
      void queryClient.invalidateQueries({
        queryKey: ["settings", "notifications"],
      });
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  // 4. Security / Password Form
  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  });

  const passwordMutation = useMutation({
    mutationFn: (values: ChangePasswordFormValues) =>
      settingsService.changePassword(values),
    onSuccess: () => {
      toast.success("Password updated successfully.");
      passwordForm.reset();
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const notificationItems: Array<{
    key: keyof NotificationPreferences;
    label: string;
    desc: string;
  }> = [
    {
      key: "email_new_lead",
      label: "New Lead Assignments",
      desc: "Receive an email whenever a new lead is assigned to you.",
    },
    {
      key: "email_deal_stage",
      label: "Deal Stage Updates",
      desc: "Get notified when owned deals move to Proposal, Negotiation, or Won.",
    },
    {
      key: "email_task_due",
      label: "Task Reminders",
      desc: "Daily email digest of upcoming and overdue tasks.",
    },
    {
      key: "email_weekly_digest",
      label: "Weekly Revenue Digest",
      desc: "Weekly summary of pipeline growth and conversion performance.",
    },
    {
      key: "in_app_assignments",
      label: "In-App Assignment Alerts",
      desc: "Show real-time notifications inside the ClientFlow top bar.",
    },
    {
      key: "in_app_mentions",
      label: "Activity & Note Mentions",
      desc: "Notify when teammates reference your deals or contacts.",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Settings
        </h2>
        <p className="text-xs text-muted-foreground">
          Manage your profile, workspace organization, notifications, security, and appearance
        </p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="flex h-auto flex-wrap gap-1 bg-muted p-1">
          <TabsTrigger value="profile" className="gap-1.5">
            <UserIcon className="h-3.5 w-3.5" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="organization" className="gap-1.5">
            <Building2 className="h-3.5 w-3.5" />
            Organization
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-1.5">
            <Bell className="h-3.5 w-3.5" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-1.5">
            <Shield className="h-3.5 w-3.5" />
            Security
          </TabsTrigger>
          <TabsTrigger value="theme" className="gap-1.5">
            <Palette className="h-3.5 w-3.5" />
            Theme
          </TabsTrigger>
        </TabsList>

        {/* User Profile */}
        <TabsContent value="profile">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>User Profile</CardTitle>
              <CardDescription>
                Personal details visible to your workspace team ({user?.role ? ROLE_LABELS[user.role] : "Member"})
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={profileForm.handleSubmit((v) =>
                  profileMutation.mutate(v)
                )}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-first">First Name</Label>
                    <Input
                      id="prof-first"
                      {...profileForm.register("first_name")}
                    />
                    {profileForm.formState.errors.first_name && (
                      <p className="text-xs text-red-600">
                        {profileForm.formState.errors.first_name.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-last">Last Name</Label>
                    <Input
                      id="prof-last"
                      {...profileForm.register("last_name")}
                    />
                    {profileForm.formState.errors.last_name && (
                      <p className="text-xs text-red-600">
                        {profileForm.formState.errors.last_name.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prof-email">Email Address</Label>
                  <Input
                    id="prof-email"
                    type="email"
                    {...profileForm.register("email")}
                  />
                  {profileForm.formState.errors.email && (
                    <p className="text-xs text-red-600">
                      {profileForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-title">Job Title</Label>
                    <Input
                      id="prof-title"
                      placeholder="Senior Account Executive"
                      {...profileForm.register("job_title")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-phone">Phone</Label>
                    <Input
                      id="prof-phone"
                      placeholder="+1 (555) 000-0000"
                      {...profileForm.register("phone")}
                    />
                  </div>
                </div>

                <Button type="submit" disabled={profileMutation.isPending}>
                  {profileMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Save Profile
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Organization Settings */}
        <TabsContent value="organization">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>Organization Settings</CardTitle>
              <CardDescription>
                {isAdmin
                  ? "Configure workspace identity, default currency, and timezone."
                  : "Only workspace Admins can edit organization-wide settings."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={orgForm.handleSubmit((v) => orgMutation.mutate(v))}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="org-name">Organization Name</Label>
                    <Input
                      id="org-name"
                      disabled={!isAdmin}
                      {...orgForm.register("name")}
                    />
                    {orgForm.formState.errors.name && (
                      <p className="text-xs text-red-600">
                        {orgForm.formState.errors.name.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="org-industry">Industry</Label>
                    <Input
                      id="org-industry"
                      disabled={!isAdmin}
                      {...orgForm.register("industry")}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="org-website">Website</Label>
                    <Input
                      id="org-website"
                      disabled={!isAdmin}
                      placeholder="https://company.com"
                      {...orgForm.register("website")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="org-address">Headquarters Address</Label>
                    <Input
                      id="org-address"
                      disabled={!isAdmin}
                      {...orgForm.register("address")}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Default Currency</Label>
                    <Controller
                      control={orgForm.control}
                      name="currency"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={!isAdmin}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="USD">USD ($)</SelectItem>
                            <SelectItem value="EUR">EUR (€)</SelectItem>
                            <SelectItem value="GBP">GBP (£)</SelectItem>
                            <SelectItem value="INR">INR (₹)</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Default Timezone</Label>
                    <Controller
                      control={orgForm.control}
                      name="timezone"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={!isAdmin}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="UTC">UTC</SelectItem>
                            <SelectItem value="America/New_York">
                              Eastern Time (US)
                            </SelectItem>
                            <SelectItem value="America/Los_Angeles">
                              Pacific Time (US)
                            </SelectItem>
                            <SelectItem value="Europe/London">London</SelectItem>
                            <SelectItem value="Asia/Kolkata">
                              India (IST)
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>

                {isAdmin && (
                  <Button type="submit" disabled={orgMutation.isPending}>
                    {orgMutation.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    Save Organization
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notification Preferences */}
        <TabsContent value="notifications">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Choose which CRM events trigger email or in-app alerts
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {notificationItems.map((item) => {
                const checked = notifPrefs ? notifPrefs[item.key] : true;
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        {item.label}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                    <Switch
                      checked={checked}
                      disabled={notifMutation.isPending}
                      onCheckedChange={(val) =>
                        notifMutation.mutate({ [item.key]: val })
                      }
                    />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Settings */}
        <TabsContent value="security">
          <div className="grid max-w-2xl gap-5">
            <Card>
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>
                  Update your ClientFlow login credentials
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={passwordForm.handleSubmit((v) =>
                    passwordMutation.mutate(v)
                  )}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="sec-curr">Current Password</Label>
                    <Input
                      id="sec-curr"
                      type="password"
                      {...passwordForm.register("current_password")}
                    />
                    {passwordForm.formState.errors.current_password && (
                      <p className="text-xs text-red-600">
                        {passwordForm.formState.errors.current_password.message}
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="sec-new">New Password</Label>
                      <Input
                        id="sec-new"
                        type="password"
                        {...passwordForm.register("new_password")}
                      />
                      {passwordForm.formState.errors.new_password && (
                        <p className="text-xs text-red-600">
                          {passwordForm.formState.errors.new_password.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="sec-conf">Confirm Password</Label>
                      <Input
                        id="sec-conf"
                        type="password"
                        {...passwordForm.register("confirm_password")}
                      />
                      {passwordForm.formState.errors.confirm_password && (
                        <p className="text-xs text-red-600">
                          {passwordForm.formState.errors.confirm_password.message}
                        </p>
                      )}
                    </div>
                  </div>
                  <Button type="submit" disabled={passwordMutation.isPending}>
                    {passwordMutation.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    Update Password
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Active Session</CardTitle>
                <CardDescription>
                  Signed in as {user?.email} with JWT token auto-refresh enabled
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" onClick={() => void logout()}>
                  Sign Out of Current Session
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Theme Preferences */}
        <TabsContent value="theme">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>Theme Preferences</CardTitle>
              <CardDescription>
                Choose your preferred workspace appearance (Light theme is default)
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer",
                  theme !== "dark"
                    ? "border-primary bg-accent/50 ring-1 ring-primary"
                    : "border-border hover:bg-muted/50"
                )}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-900">
                  <Sun className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Light Theme
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Crisp white & soft-gray SaaS surface
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer",
                  theme === "dark"
                    ? "border-primary bg-accent/50 ring-1 ring-primary"
                    : "border-border hover:bg-muted/50"
                )}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-100">
                  <Moon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Dark Theme
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Low-glare slate & indigo night workspace
                  </p>
                </div>
              </button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

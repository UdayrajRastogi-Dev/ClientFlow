import { api } from "@/lib/api";
import type {
  NotificationPreferences,
  OrganizationSettings,
  User,
} from "@/types";
import type {
  ChangePasswordFormValues,
  OrganizationSettingsFormValues,
  ProfileSettingsFormValues,
} from "@/schemas";

export const settingsService = {
  async updateProfile(payload: ProfileSettingsFormValues): Promise<User> {
    const { data } = await api.patch<User>("/auth/me/", payload);
    return data;
  },

  async getOrganization(): Promise<OrganizationSettings> {
    const { data } = await api.get<OrganizationSettings>("/settings/organization/");
    return data;
  },

  async updateOrganization(
    payload: OrganizationSettingsFormValues
  ): Promise<OrganizationSettings> {
    const { data } = await api.patch<OrganizationSettings>(
      "/settings/organization/",
      payload
    );
    return data;
  },

  async getNotificationPreferences(): Promise<NotificationPreferences> {
    const { data } = await api.get<NotificationPreferences>(
      "/settings/notifications/"
    );
    return data;
  },

  async updateNotificationPreferences(
    payload: Partial<NotificationPreferences>
  ): Promise<NotificationPreferences> {
    const { data } = await api.patch<NotificationPreferences>(
      "/settings/notifications/",
      payload
    );
    return data;
  },

  async changePassword(
    payload: ChangePasswordFormValues
  ): Promise<{ detail: string }> {
    const { data } = await api.post<{ detail: string }>(
      "/auth/change-password/",
      payload
    );
    return data;
  },
};

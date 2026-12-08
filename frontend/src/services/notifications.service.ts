import { api, normalizePaginated } from "@/lib/api";
import type { NotificationItem, PaginatedResponse } from "@/types";

export const notificationsService = {
  async list(): Promise<PaginatedResponse<NotificationItem>> {
    const { data } = await api.get<
      PaginatedResponse<NotificationItem> | NotificationItem[]
    >("/notifications/");
    return normalizePaginated(data);
  },

  async markRead(id: string | number): Promise<void> {
    await api.post(`/notifications/${id}/read/`);
  },

  async markAllRead(): Promise<void> {
    await api.post("/notifications/read-all/");
  },
};

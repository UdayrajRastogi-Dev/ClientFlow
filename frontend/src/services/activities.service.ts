import { api, normalizePaginated } from "@/lib/api";
import type { Activity, PaginatedResponse } from "@/types";

export interface ActivitiesQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  type?: string;
  lead?: string;
  contact?: string;
  company?: string;
  deal?: string;
  ordering?: string;
}

export const activitiesService = {
  async list(params?: ActivitiesQueryParams): Promise<PaginatedResponse<Activity>> {
    const { data } = await api.get<PaginatedResponse<Activity> | Activity[]>(
      "/activities/",
      { params }
    );
    return normalizePaginated(data);
  },

  async create(payload: Partial<Activity>): Promise<Activity> {
    const { data } = await api.post<Activity>("/activities/", payload);
    return data;
  },

  async update(id: string | number, payload: Partial<Activity>): Promise<Activity> {
    const { data } = await api.patch<Activity>(`/activities/${id}/`, payload);
    return data;
  },

  async remove(id: string | number): Promise<void> {
    await api.delete(`/activities/${id}/`);
  },
};

import { api, normalizePaginated } from "@/lib/api";
import type { Activity, Lead, PaginatedResponse } from "@/types";

export interface LeadsQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
  priority?: string;
  source?: string;
  assigned_to?: string;
  ordering?: string;
}

export const leadsService = {
  async list(params?: LeadsQueryParams): Promise<PaginatedResponse<Lead>> {
    const { data } = await api.get<PaginatedResponse<Lead> | Lead[]>("/leads/", {
      params,
    });
    return normalizePaginated(data);
  },

  async getById(id: string | number): Promise<Lead> {
    const { data } = await api.get<Lead>(`/leads/${id}/`);
    return data;
  },

  async create(payload: Partial<Lead>): Promise<Lead> {
    const { data } = await api.post<Lead>("/leads/", payload);
    return data;
  },

  async update(id: string | number, payload: Partial<Lead>): Promise<Lead> {
    const { data } = await api.patch<Lead>(`/leads/${id}/`, payload);
    return data;
  },

  async remove(id: string | number): Promise<void> {
    await api.delete(`/leads/${id}/`);
  },

  async convert(id: string | number): Promise<{ detail: string; contact_id?: string | number }> {
    const { data } = await api.post<{ detail: string; contact_id?: string | number }>(
      `/leads/${id}/convert/`
    );
    return data;
  },

  async getActivities(id: string | number): Promise<Activity[]> {
    const { data } = await api.get<PaginatedResponse<Activity> | Activity[]>(
      "/activities/",
      { params: { lead: id } }
    );
    return normalizePaginated(data).results;
  },
};

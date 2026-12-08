import { api, normalizePaginated } from "@/lib/api";
import type { Deal, DealStage, PaginatedResponse } from "@/types";

export interface DealsQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  stage?: DealStage | string;
  assigned_to?: string;
  company?: string;
  ordering?: string;
}

export const dealsService = {
  async list(params?: DealsQueryParams): Promise<PaginatedResponse<Deal>> {
    const { data } = await api.get<PaginatedResponse<Deal> | Deal[]>("/deals/", {
      params,
    });
    return normalizePaginated(data);
  },

  async getById(id: string | number): Promise<Deal> {
    const { data } = await api.get<Deal>(`/deals/${id}/`);
    return data;
  },

  async create(payload: Partial<Deal>): Promise<Deal> {
    const { data } = await api.post<Deal>("/deals/", payload);
    return data;
  },

  async update(id: string | number, payload: Partial<Deal>): Promise<Deal> {
    const { data } = await api.patch<Deal>(`/deals/${id}/`, payload);
    return data;
  },

  async updateStage(id: string | number, stage: DealStage): Promise<Deal> {
    const { data } = await api.patch<Deal>(`/deals/${id}/`, { stage });
    return data;
  },

  async remove(id: string | number): Promise<void> {
    await api.delete(`/deals/${id}/`);
  },
};
